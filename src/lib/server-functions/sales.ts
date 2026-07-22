import { createServerFn } from "@tanstack/react-start";
import { connectDB } from "../../core/db";
import { Quotation, Order, Invoice, Payment } from "../../core/db/schemas/sales";
import { requirePerm } from "../../core/permissions/middleware";
import { eventBus } from "../../core/events/bus";
import { nextNumber } from "../../core/sequences/generator";

// ─── Quotations ──────────────────────────────────────────────────────────────
export const getQuotationsFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("quotation", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Quotation.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ quoteDate: -1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createQuotationFn = createServerFn({ method: "POST" })
  .validator((data: any) => data)
  .middleware([requirePerm("quotation", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();

    // Generate quotation number
    const quoteNumber = await nextNumber(context.orgId, "quotation");

    const doc = await Quotation.create({
      ...data,
      quoteNumber,
      organizationId: context.orgId,
      createdBy: context.userId,
    });
    return { ...doc.toObject(), id: doc._id.toString() };
  });

export const deleteQuotationFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("quotation", "delete")])
  .handler(async ({ data: id, context }) => {
    await connectDB();
    await Quotation.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { deletedAt: new Date(), updatedBy: context.userId } },
    );
    return true;
  });

// ─── Orders ──────────────────────────────────────────────────────────────────
export const getOrdersFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("order", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Order.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ orderDate: -1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createOrderFn = createServerFn({ method: "POST" })
  .validator((data: any) => data)
  .middleware([requirePerm("order", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();

    const orderNumber = await nextNumber(context.orgId, "order");

    const doc = await Order.create({
      ...data,
      orderNumber,
      organizationId: context.orgId,
      createdBy: context.userId,
    });

    eventBus.safeEmit("order.confirmed", {
      orgId: context.orgId,
      orderId: doc._id.toString(),
      total: doc.total,
    });

    return { ...doc.toObject(), id: doc._id.toString() };
  });

// ─── Invoices ────────────────────────────────────────────────────────────────
export const getInvoicesFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("invoice", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Invoice.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ issueDate: -1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createInvoiceFn = createServerFn({ method: "POST" })
  .validator((data: any) => data)
  .middleware([requirePerm("invoice", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();

    const invoiceNumber = await nextNumber(context.orgId, "invoice");

    const doc = await Invoice.create({
      ...data,
      invoiceNumber,
      organizationId: context.orgId,
      createdBy: context.userId,
    });

    // Auto-emits audit log via listener
    eventBus.safeEmit("invoice.created", {
      orgId: context.orgId,
      invoiceId: doc._id.toString(),
      customerId: doc.customerId,
      total: doc.total,
      createdBy: context.userId,
    });

    return { ...doc.toObject(), id: doc._id.toString() };
  });

// ─── Payments ────────────────────────────────────────────────────────────────
export const getPaymentsFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("payment", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Payment.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ paidAt: -1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createPaymentFn = createServerFn({ method: "POST" })
  .validator((data: any) => data)
  .middleware([requirePerm("payment", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();

    const paymentNumber = await nextNumber(context.orgId, "payment");

    const doc = await Payment.create({
      ...data,
      paymentNumber,
      organizationId: context.orgId,
      createdBy: context.userId,
    });

    // Update invoice status & amountDue
    const invoice = await Invoice.findById(doc.invoiceId);
    if (invoice) {
      invoice.amountPaid += doc.amount;
      invoice.amountDue = invoice.total - invoice.amountPaid;
      if (invoice.amountDue <= 0) {
        invoice.status = "paid";
        invoice.amountDue = 0;
      } else {
        invoice.status = "partial";
      }
      await invoice.save();

      eventBus.safeEmit("invoice.paid", {
        orgId: context.orgId,
        invoiceId: doc.invoiceId,
        paymentId: doc._id.toString(),
        amount: doc.amount,
        customerId: doc.customerId,
      });
    }

    return { ...doc.toObject(), id: doc._id.toString() };
  });
