import { createServerFn } from "@tanstack/react-start";
import { connectDB } from "../../core/db";
import {
  Category,
  Supplier,
  Warehouse,
  BinLocation,
  Product,
  Stock,
  StockMovement,
  StockTransfer,
  StockTransferLine,
  StockCount,
  StockCountLine,
  ReorderRule,
} from "../../core/db/schemas/inventory";
import { requirePerm } from "../../core/permissions/middleware";
import { nextNumber } from "../../core/sequences/generator";
import {
  MovementEngine,
  TransferEngine,
  ValuationEngine,
} from "../../core/inventory";

// ─── Categories ──────────────────────────────────────────────────────────────
export const getCategoriesFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("category", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Category.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ name: 1 }).lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createCategoryFn = createServerFn({ method: "POST" })
  .validator((data: Record<string, unknown>) => data)
  .middleware([requirePerm("category", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();
    const doc = await Category.create({ ...data, organizationId: context.orgId, createdBy: context.userId });
    return { ...doc.toObject(), id: doc._id.toString() };
  });

export const updateCategoryFn = createServerFn({ method: "POST" })
  .validator((data: { id: string; updates: Record<string, unknown> }) => data)
  .middleware([requirePerm("category", "update")])
  .handler(async ({ data: { id, updates }, context }) => {
    await connectDB();
    const doc = await Category.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { ...updates, updatedBy: context.userId } },
      { new: true },
    ).lean();
    return doc ? { ...doc, id: doc._id.toString() } : null;
  });

export const deleteCategoryFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("category", "delete")])
  .handler(async ({ data: id, context }) => {
    await connectDB();
    await Category.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { deletedAt: new Date(), updatedBy: context.userId } },
    );
    return true;
  });

// ─── Suppliers ───────────────────────────────────────────────────────────────
export const getSuppliersFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("supplier", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Supplier.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ name: 1 }).lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createSupplierFn = createServerFn({ method: "POST" })
  .validator((data: Record<string, unknown>) => data)
  .middleware([requirePerm("supplier", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();
    const doc = await Supplier.create({ ...data, organizationId: context.orgId, createdBy: context.userId });
    return { ...doc.toObject(), id: doc._id.toString() };
  });

export const updateSupplierFn = createServerFn({ method: "POST" })
  .validator((data: { id: string; updates: Record<string, unknown> }) => data)
  .middleware([requirePerm("supplier", "update")])
  .handler(async ({ data: { id, updates }, context }) => {
    await connectDB();
    const doc = await Supplier.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { ...updates, updatedBy: context.userId } },
      { new: true },
    ).lean();
    return doc ? { ...doc, id: doc._id.toString() } : null;
  });

export const deleteSupplierFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("supplier", "delete")])
  .handler(async ({ data: id, context }) => {
    await connectDB();
    await Supplier.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { deletedAt: new Date(), updatedBy: context.userId } },
    );
    return true;
  });

// ─── Warehouses ──────────────────────────────────────────────────────────────
export const getWarehousesFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("warehouse", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Warehouse.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ name: 1 }).lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createWarehouseFn = createServerFn({ method: "POST" })
  .validator((data: Record<string, unknown>) => data)
  .middleware([requirePerm("warehouse", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();
    const doc = await Warehouse.create({ ...data, organizationId: context.orgId, createdBy: context.userId });
    return { ...doc.toObject(), id: doc._id.toString() };
  });

export const updateWarehouseFn = createServerFn({ method: "POST" })
  .validator((data: { id: string; updates: Record<string, unknown> }) => data)
  .middleware([requirePerm("warehouse", "update")])
  .handler(async ({ data: { id, updates }, context }) => {
    await connectDB();
    const doc = await Warehouse.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { ...updates, updatedBy: context.userId } },
      { new: true },
    ).lean();
    return doc ? { ...doc, id: doc._id.toString() } : null;
  });

export const deleteWarehouseFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("warehouse", "delete")])
  .handler(async ({ data: id, context }) => {
    await connectDB();
    await Warehouse.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { deletedAt: new Date(), updatedBy: context.userId } },
    );
    return true;
  });

// ─── Products ────────────────────────────────────────────────────────────────
export const getProductsFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("product", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Product.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ createdAt: -1 }).lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createProductFn = createServerFn({ method: "POST" })
  .validator((data: Record<string, unknown>) => data)
  .middleware([requirePerm("product", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();
    const doc = await Product.create({ ...data, organizationId: context.orgId, createdBy: context.userId });
    return { ...doc.toObject(), id: doc._id.toString() };
  });

export const updateProductFn = createServerFn({ method: "POST" })
  .validator((data: { id: string; updates: Record<string, unknown> }) => data)
  .middleware([requirePerm("product", "update")])
  .handler(async ({ data: { id, updates }, context }) => {
    await connectDB();
    const doc = await Product.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { ...updates, updatedBy: context.userId } },
      { new: true },
    ).lean();
    return doc ? { ...doc, id: doc._id.toString() } : null;
  });

export const deleteProductFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("product", "delete")])
  .handler(async ({ data: id, context }) => {
    await connectDB();
    await Product.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { deletedAt: new Date(), updatedBy: context.userId } },
    );
    return true;
  });

// ─── Stock (read-only via engine) ────────────────────────────────────────────
export const getStockWithJoinsFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("stock", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Stock.aggregate([
      { $match: { organizationId: context.orgId } },
      { $addFields: { productObjId: { $toObjectId: "$productId" }, warehouseObjId: { $toObjectId: "$warehouseId" } } },
      { $lookup: { from: "products", localField: "productObjId", foreignField: "_id", as: "productDoc" } },
      { $lookup: { from: "warehouses", localField: "warehouseObjId", foreignField: "_id", as: "warehouseDoc" } },
      { $unwind: { path: "$productDoc", preserveNullAndEmptyArrays: true } },
      { $unwind: { path: "$warehouseDoc", preserveNullAndEmptyArrays: true } },
      { $match: { "productDoc.deletedAt": null } },
      { $sort: { "productDoc.name": 1 } },
    ]);
    return docs.map((d: Record<string, unknown>) => ({
      id: String((d._id as { toString(): string }).toString()),
      product_id: String(d.productId ?? ""),
      warehouse_id: String(d.warehouseId ?? ""),
      quantity: Number(d.quantity ?? 0),
      reserved_qty: Number(d.reservedQty ?? 0),
      available_qty: Number(d.quantity ?? 0) - Number(d.reservedQty ?? 0),
      in_transit_qty: Number(d.inTransitQty ?? 0),
      products: d.productDoc
        ? {
            id: String((d.productDoc as Record<string, unknown>)._id),
            name: String((d.productDoc as Record<string, unknown>).name ?? ""),
            sku: String((d.productDoc as Record<string, unknown>).sku ?? ""),
            cost_price: Number((d.productDoc as Record<string, unknown>).costPrice ?? 0),
            low_stock_threshold: Number((d.productDoc as Record<string, unknown>).lowStockThreshold ?? 0),
          }
        : null,
      warehouses: d.warehouseDoc
        ? {
            id: String((d.warehouseDoc as Record<string, unknown>)._id),
            name: String((d.warehouseDoc as Record<string, unknown>).name ?? ""),
          }
        : null,
    }));
  });

// ─── Movement Engine — Stock Adjustment (delta-based) ─────────────────────────
export const adjustStockFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      productId: string;
      warehouseId: string;
      /** Signed quantity: positive = add, negative = remove */
      quantity: number;
      reason: string;
      unitCost?: number;
    }) => data,
  )
  .middleware([requirePerm("stock", "update")])
  .handler(async ({ data, context }) => {
    // Adjustment: quantity can be signed
    const absQty = Math.abs(data.quantity);
    const type = data.quantity >= 0 ? ("adjustment" as const) : ("adjustment" as const);
    const result = await MovementEngine.create({
      orgId: context.orgId,
      productId: data.productId,
      warehouseId: data.warehouseId,
      type,
      quantity: data.quantity, // signed — engine handles
      unitCost: data.unitCost ?? 0,
      referenceType: "manual",
      referenceId: null,
      notes: data.reason,
      reason: data.reason,
      createdBy: context.userId,
      allowNegative: false,
    });
    return result;
  });

// ─── Stock Movements (ledger) ─────────────────────────────────────────────────
export const getStockMovementsFn = createServerFn({ method: "GET" })
  .validator(
    (data: {
      productId?: string;
      warehouseId?: string;
      type?: string;
      from?: string;
      to?: string;
      limit?: number;
    }) => data,
  )
  .middleware([requirePerm("stock", "read")])
  .handler(async ({ data, context }) => {
    await connectDB();

    const match: Record<string, unknown> = { organizationId: context.orgId };
    if (data?.productId) match.productId = data.productId;
    if (data?.warehouseId) match.warehouseId = data.warehouseId;
    if (data?.type) match.type = data.type;
    if (data?.from || data?.to) {
      const dateFilter: Record<string, unknown> = {};
      if (data.from) dateFilter.$gte = new Date(data.from);
      if (data.to) {
        const to = new Date(data.to);
        to.setHours(23, 59, 59, 999);
        dateFilter.$lte = to;
      }
      match.createdAt = dateFilter;
    }

    const docs = await StockMovement.aggregate([
      { $match: match },
      { $addFields: { productObjId: { $toObjectId: "$productId" }, warehouseObjId: { $toObjectId: "$warehouseId" } } },
      { $lookup: { from: "products", localField: "productObjId", foreignField: "_id", as: "productDoc" } },
      { $lookup: { from: "warehouses", localField: "warehouseObjId", foreignField: "_id", as: "warehouseDoc" } },
      { $unwind: { path: "$productDoc", preserveNullAndEmptyArrays: true } },
      { $unwind: { path: "$warehouseDoc", preserveNullAndEmptyArrays: true } },
      { $sort: { createdAt: -1 } },
      { $limit: data?.limit ?? 500 },
    ]);

    return docs.map((d: Record<string, unknown>) => ({
      id: String((d._id as { toString(): string }).toString()),
      product_id: String(d.productId ?? ""),
      warehouse_id: String(d.warehouseId ?? ""),
      type: String(d.type ?? ""),
      quantity: Number(d.quantity ?? 0),
      unit_cost: Number(d.unitCost ?? 0),
      total_cost: Number(d.totalCost ?? 0),
      quantity_before: Number(d.quantityBefore ?? 0),
      quantity_after: Number(d.quantityAfter ?? 0),
      reference_type: d.referenceType ? String(d.referenceType) : null,
      reference_id: d.referenceId ? String(d.referenceId) : null,
      notes: d.notes ? String(d.notes) : null,
      reason: d.reason ? String(d.reason) : null,
      created_by: String(d.createdBy ?? ""),
      created_at: d.createdAt as Date,
      products: d.productDoc
        ? { name: String((d.productDoc as Record<string, unknown>).name ?? ""), sku: String((d.productDoc as Record<string, unknown>).sku ?? "") }
        : null,
      warehouses: d.warehouseDoc
        ? { name: String((d.warehouseDoc as Record<string, unknown>).name ?? "") }
        : null,
    }));
  });

// ─── Valuation ────────────────────────────────────────────────────────────────
export const getInventoryValuationFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("stock", "read")])
  .handler(async ({ context }) => {
    return ValuationEngine.getOrgValuation(context.orgId);
  });

// ─── Transfers ────────────────────────────────────────────────────────────────
export const getTransfersFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("stock", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await StockTransfer.find({
      organizationId: context.orgId,
      deletedAt: null,
    })
      .sort({ createdAt: -1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const getTransferLinesFn = createServerFn({ method: "GET" })
  .validator((transferId: string) => transferId)
  .middleware([requirePerm("stock", "read")])
  .handler(async ({ data: transferId, context }) => {
    await connectDB();
    const docs = await StockTransferLine.aggregate([
      { $match: { organizationId: context.orgId, transferId } },
      { $addFields: { productObjId: { $toObjectId: "$productId" } } },
      { $lookup: { from: "products", localField: "productObjId", foreignField: "_id", as: "productDoc" } },
      { $unwind: { path: "$productDoc", preserveNullAndEmptyArrays: true } },
    ]);
    return docs.map((d: Record<string, unknown>) => ({
      id: String((d._id as { toString(): string }).toString()),
      transfer_id: String(d.transferId ?? ""),
      product_id: String(d.productId ?? ""),
      quantity: Number(d.quantity ?? 0),
      quantity_received: Number(d.quantityReceived ?? 0),
      unit_cost: Number(d.unitCost ?? 0),
      batch_id: d.batchId ? String(d.batchId) : null,
      notes: d.notes ? String(d.notes) : null,
      products: d.productDoc
        ? { name: String((d.productDoc as Record<string, unknown>).name ?? ""), sku: String((d.productDoc as Record<string, unknown>).sku ?? "") }
        : null,
    }));
  });

export const createTransferFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      fromWarehouseId: string;
      toWarehouseId: string;
      lines: Array<{ productId: string; quantity: number; unitCost?: number; notes?: string | null }>;
      notes?: string | null;
    }) => data,
  )
  .middleware([requirePerm("stock", "update")])
  .handler(async ({ data, context }) => {
    const id = await TransferEngine.create({
      orgId: context.orgId,
      fromWarehouseId: data.fromWarehouseId,
      toWarehouseId: data.toWarehouseId,
      lines: data.lines,
      notes: data.notes ?? null,
      createdBy: context.userId,
    });
    return { id };
  });

export const advanceTransferFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      transferId: string;
      action: "request" | "approve" | "ship" | "cancel";
      reason?: string;
    }) => data,
  )
  .middleware([requirePerm("stock", "update")])
  .handler(async ({ data: { transferId, action, reason }, context }) => {
    switch (action) {
      case "request":
        await TransferEngine.request(transferId, context.orgId, context.userId);
        break;
      case "approve":
        await TransferEngine.approve(transferId, context.orgId, context.userId);
        break;
      case "ship":
        await TransferEngine.ship(transferId, context.orgId, context.userId);
        break;
      case "cancel":
        await TransferEngine.cancel(transferId, context.orgId, context.userId, reason);
        break;
    }
    return true;
  });

export const receiveTransferFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      transferId: string;
      lines: Array<{ lineId: string; quantityReceived: number }>;
    }) => data,
  )
  .middleware([requirePerm("stock", "update")])
  .handler(async ({ data: { transferId, lines }, context }) => {
    await TransferEngine.receive(transferId, context.orgId, context.userId, lines);
    return true;
  });

// ─── Stock Counts ─────────────────────────────────────────────────────────────
export const getStockCountsFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("stock", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await StockCount.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ createdAt: -1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createStockCountFn = createServerFn({ method: "POST" })
  .validator(
    (data: { warehouseId: string; type?: "full" | "cycle"; notes?: string | null }) => data,
  )
  .middleware([requirePerm("stock", "update")])
  .handler(async ({ data, context }) => {
    await connectDB();
    const countNumber = await nextNumber(context.orgId, "count");

    // Get all stock in this warehouse as expected quantities
    const stockItems = await Stock.find({
      organizationId: context.orgId,
      warehouseId: data.warehouseId,
    }).lean();

    const doc = await StockCount.create({
      organizationId: context.orgId,
      countNumber,
      warehouseId: data.warehouseId,
      type: data.type ?? "full",
      status: "draft",
      notes: data.notes ?? null,
      createdBy: context.userId,
    });

    if (stockItems.length > 0) {
      await StockCountLine.insertMany(
        stockItems.map((s) => ({
          organizationId: context.orgId,
          countId: doc._id.toString(),
          productId: s.productId,
          expectedQuantity: s.quantity,
          countedQuantity: null,
          variance: null,
          status: "pending",
        })),
      );
    }

    return { id: doc._id.toString(), countNumber };
  });

// ─── Reorder Rules ────────────────────────────────────────────────────────────
export const getReorderRulesFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("stock", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await ReorderRule.find({ organizationId: context.orgId, deletedAt: null }).lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const upsertReorderRuleFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      productId: string;
      warehouseId?: string | null;
      minQuantity: number;
      maxQuantity?: number;
      reorderQuantity: number;
      leadTimeDays?: number;
      isActive?: boolean;
    }) => data,
  )
  .middleware([requirePerm("stock", "update")])
  .handler(async ({ data, context }) => {
    await connectDB();
    const doc = await ReorderRule.findOneAndUpdate(
      {
        organizationId: context.orgId,
        productId: data.productId,
        warehouseId: data.warehouseId ?? null,
        deletedAt: null,
      },
      {
        $set: {
          ...data,
          organizationId: context.orgId,
          updatedBy: context.userId,
        },
      },
      { upsert: true, new: true },
    );
    return { id: doc._id.toString() };
  });

// Keep old deleteStockFn for backward compat (now operates on stock record directly)
export const deleteStockFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("stock", "delete")])
  .handler(async ({ data: id, context }) => {
    await connectDB();
    await Stock.findOneAndDelete({ _id: id, organizationId: context.orgId });
    return true;
  });
