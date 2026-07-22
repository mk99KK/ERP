import { createServerFn } from "@tanstack/react-start";
import { connectDB } from "../../core/db";
import { Vendor, RFQ, PurchaseOrder, Bill, VendorPayment } from "../../core/db/schemas/purchasing";
import { requirePerm } from "../../core/permissions/middleware";
import { eventBus } from "../../core/events/bus";
import { nextNumber } from "../../core/sequences/generator";

// ─── Vendors ─────────────────────────────────────────────────────────────────
export const getVendorsFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("vendor", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Vendor.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ name: 1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createVendorFn = createServerFn({ method: "POST" })
  .validator((data: any) => data)
  .middleware([requirePerm("vendor", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();
    const doc = await Vendor.create({
      ...data,
      organizationId: context.orgId,
      createdBy: context.userId,
    });
    return { ...doc.toObject(), id: doc._id.toString() };
  });

export const updateVendorFn = createServerFn({ method: "POST" })
  .validator((data: { id: string; updates: any }) => data)
  .middleware([requirePerm("vendor", "update")])
  .handler(async ({ data: { id, updates }, context }) => {
    await connectDB();
    const doc = await Vendor.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { ...updates, updatedBy: context.userId } },
      { new: true },
    ).lean();
    return doc ? { ...doc, id: doc._id.toString() } : null;
  });

export const deleteVendorFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("vendor", "delete")])
  .handler(async ({ data: id, context }) => {
    await connectDB();
    await Vendor.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { deletedAt: new Date(), updatedBy: context.userId } },
    );
    return true;
  });

// ─── Purchase Orders ─────────────────────────────────────────────────────────
export const getPurchaseOrdersFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("purchase_order", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await PurchaseOrder.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ orderDate: -1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createPurchaseOrderFn = createServerFn({ method: "POST" })
  .validator((data: any) => data)
  .middleware([requirePerm("purchase_order", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();

    const poNumber = await nextNumber(context.orgId, "purchase_order");

    const doc = await PurchaseOrder.create({
      ...data,
      poNumber,
      organizationId: context.orgId,
      createdBy: context.userId,
    });

    eventBus.safeEmit("po.created", {
      orgId: context.orgId,
      poId: doc._id.toString(),
      vendorId: doc.vendorId,
      total: doc.total,
    });

    return { ...doc.toObject(), id: doc._id.toString() };
  });

// ─── Bills ───────────────────────────────────────────────────────────────────
export const getBillsFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("bill", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Bill.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ billDate: -1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createBillFn = createServerFn({ method: "POST" })
  .validator((data: any) => data)
  .middleware([requirePerm("bill", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();

    const billNumber = await nextNumber(context.orgId, "bill");

    const doc = await Bill.create({
      ...data,
      billNumber,
      organizationId: context.orgId,
      createdBy: context.userId,
    });

    eventBus.safeEmit("bill.created", {
      orgId: context.orgId,
      billId: doc._id.toString(),
      vendorId: doc.vendorId,
      total: doc.total,
    });

    return { ...doc.toObject(), id: doc._id.toString() };
  });

// ─── Vendor Payments ─────────────────────────────────────────────────────────
export const getVendorPaymentsFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("bill", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await VendorPayment.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ paidAt: -1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createVendorPaymentFn = createServerFn({ method: "POST" })
  .validator((data: any) => data)
  .middleware([requirePerm("bill", "pay")])
  .handler(async ({ data, context }) => {
    await connectDB();

    const paymentNumber = await nextNumber(context.orgId, "payment");

    const doc = await VendorPayment.create({
      ...data,
      paymentNumber,
      organizationId: context.orgId,
      createdBy: context.userId,
    });

    // Update bill status
    const bill = await Bill.findById(doc.billId);
    if (bill) {
      bill.amountPaid += doc.amount;
      bill.amountDue = bill.total - bill.amountPaid;
      if (bill.amountDue <= 0) {
        bill.status = "paid";
        bill.amountDue = 0;
      } else {
        bill.status = "partial";
      }
      await bill.save();

      eventBus.safeEmit("bill.paid", {
        orgId: context.orgId,
        billId: doc.billId,
        vendorPaymentId: doc._id.toString(),
        amount: doc.amount,
      });
    }

    return { ...doc.toObject(), id: doc._id.toString() };
  });
