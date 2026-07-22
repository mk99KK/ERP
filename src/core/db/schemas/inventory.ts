import mongoose, { Schema } from "mongoose";
import { baseFields } from "./orgs";

// ─── Category ────────────────────────────────────────────────────────────────
const categorySchema = new Schema(
  {
    ...baseFields,
    parentId: { type: String, default: null },
    name: { type: String, required: true },
    code: { type: String, default: null },
    description: { type: String, default: null },
    imageUrl: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── Supplier ────────────────────────────────────────────────────────────────
const supplierSchema = new Schema(
  {
    ...baseFields,
    name: { type: String, required: true },
    email: { type: String, default: null },
    phone: { type: String, default: null },
    address: { type: String, default: null },
    taxNumber: { type: String, default: null },
    paymentTerms: { type: Number, default: 30 },
    creditLimit: { type: Number, default: 0 },
    notes: { type: String, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// ─── Warehouse ───────────────────────────────────────────────────────────────
const warehouseSchema = new Schema(
  {
    ...baseFields,
    name: { type: String, required: true },
    code: { type: String, default: null },
    address: { type: String, default: null },
    isDefault: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// ─── Bin Location (Warehouse → Rack → Shelf → Bin) ───────────────────────────
const binLocationSchema = new Schema(
  {
    ...baseFields,
    warehouseId: { type: String, required: true, index: true },
    rack: { type: String, default: null },
    shelf: { type: String, default: null },
    bin: { type: String, required: true },
    code: { type: String, required: true }, // e.g. "A-1-B-5"
    description: { type: String, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);
binLocationSchema.index({ organizationId: 1, warehouseId: 1, code: 1 }, { unique: true, partialFilterExpression: { deletedAt: null } });

// ─── Product ─────────────────────────────────────────────────────────────────
const productSchema = new Schema(
  {
    ...baseFields,
    categoryId: { type: String, default: null, index: true },
    supplierId: { type: String, default: null, index: true },
    sku: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String, default: null },
    unit: { type: String, default: "unit" },
    barcode: { type: String, default: null },
    qrCode: { type: String, default: null },
    costPrice: { type: Number, default: 0 },
    salePrice: { type: Number, default: 0 },
    taxRate: { type: Number, default: 0 },
    lowStockThreshold: { type: Number, default: 0 },
    maxStockLevel: { type: Number, default: 0 },
    reorderQuantity: { type: Number, default: 0 },
    imageUrl: { type: String, default: null },
    isActive: { type: Boolean, default: true },
    isSellable: { type: Boolean, default: true },
    isPurchasable: { type: Boolean, default: true },
    trackStock: { type: Boolean, default: true },
    trackSerials: { type: Boolean, default: false },
    trackBatches: { type: Boolean, default: false },
    accountId: { type: String, default: null },
    // Valuation method per product (overrides org default)
    valuationMethod: {
      type: String,
      enum: ["fifo", "lifo", "weighted_average", "standard"],
      default: "weighted_average",
    },
  },
  { timestamps: true },
);
productSchema.index(
  { organizationId: 1, sku: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
);

// ─── Batch / Lot ─────────────────────────────────────────────────────────────
const batchLotSchema = new Schema(
  {
    ...baseFields,
    productId: { type: String, required: true, index: true },
    lotNumber: { type: String, required: true },
    manufacturingDate: { type: Date, default: null },
    expiryDate: { type: Date, default: null },
    supplierId: { type: String, default: null },
    initialQuantity: { type: Number, default: 0 },
    currentQuantity: { type: Number, default: 0 },
    unitCost: { type: Number, default: 0 },
    notes: { type: String, default: null },
    status: {
      type: String,
      enum: ["active", "expired", "quarantine", "exhausted"],
      default: "active",
    },
  },
  { timestamps: true },
);
batchLotSchema.index({ organizationId: 1, productId: 1, lotNumber: 1 }, { unique: true, partialFilterExpression: { deletedAt: null } });

// ─── Stock (cached quantity per product per warehouse) ────────────────────────
const stockSchema = new Schema({
  organizationId: { type: String, required: true, index: true },
  branchId: { type: String, default: null },
  productId: { type: String, required: true, index: true },
  warehouseId: { type: String, required: true, index: true },
  quantity: { type: Number, default: 0 },          // total on hand
  reservedQty: { type: Number, default: 0 },        // reserved (soft allocation)
  damagedQty: { type: Number, default: 0 },         // damaged / quarantine
  inTransitQty: { type: Number, default: 0 },       // in-transit (transfer shipped)
  updatedAt: { type: Date, default: Date.now },
});
stockSchema.index({ organizationId: 1, productId: 1, warehouseId: 1 }, { unique: true });

// ─── Stock Movement (immutable ledger — NEVER delete) ─────────────────────────
const stockMovementSchema = new Schema({
  organizationId: { type: String, required: true, index: true },
  branchId: { type: String, default: null },
  productId: { type: String, required: true, index: true },
  warehouseId: { type: String, required: true, index: true },
  binId: { type: String, default: null },
  batchId: { type: String, default: null, index: true },
  serialNumbers: { type: [String], default: [] },
  type: {
    type: String,
    enum: [
      "in",            // goods received (purchase)
      "out",           // goods dispatched (sale/shipment)
      "transfer_in",   // received from another warehouse
      "transfer_out",  // sent to another warehouse
      "adjustment",    // manual count correction
      "return_in",     // customer return
      "return_out",    // return to supplier
      "consume",       // production consumption
      "produce",       // production output
      "damaged",       // damage write-off
      "expired",       // expiry write-off
      "count_in",      // stock count surplus
      "count_out",     // stock count deficit
    ],
    required: true,
  },
  quantity: { type: Number, required: true },    // always positive
  unitCost: { type: Number, default: 0 },
  totalCost: { type: Number, default: 0 },
  // Audit trail
  quantityBefore: { type: Number, required: true },
  quantityAfter: { type: Number, required: true },
  // Source document
  referenceType: { type: String, default: null }, // "invoice"|"purchase_order"|"stock_transfer"|"stock_count"|"manual"
  referenceId: { type: String, default: null, index: true },
  notes: { type: String, default: null },
  reason: { type: String, default: null },
  createdBy: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, index: true },
});

// ─── Cost Layer (for FIFO / LIFO / Weighted Average valuation) ───────────────
const costLayerSchema = new Schema({
  organizationId: { type: String, required: true, index: true },
  productId: { type: String, required: true, index: true },
  warehouseId: { type: String, required: true, index: true },
  movementId: { type: String, required: true },
  batchId: { type: String, default: null },
  quantityIn: { type: Number, required: true },
  quantityRemaining: { type: Number, required: true },
  unitCost: { type: Number, required: true },
  totalCost: { type: Number, required: true },
  referenceType: { type: String, default: null },
  referenceId: { type: String, default: null },
  isExhausted: { type: Boolean, default: false, index: true },
  createdAt: { type: Date, default: Date.now, index: true },
});

// ─── Stock Reservation ───────────────────────────────────────────────────────
const stockReservationSchema = new Schema({
  organizationId: { type: String, required: true, index: true },
  productId: { type: String, required: true, index: true },
  warehouseId: { type: String, required: true, index: true },
  quantity: { type: Number, required: true },
  referenceType: { type: String, required: true }, // "sales_order" | "invoice" | "transfer"
  referenceId: { type: String, required: true, index: true },
  expiresAt: { type: Date, default: null },
  status: {
    type: String,
    enum: ["active", "fulfilled", "cancelled", "expired"],
    default: "active",
  },
  createdBy: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  fulfilledAt: { type: Date, default: null },
  cancelledAt: { type: Date, default: null },
});

// ─── Stock Transfer (Warehouse ↔ Warehouse workflow) ─────────────────────────
const stockTransferSchema = new Schema(
  {
    ...baseFields,
    transferNumber: { type: String, required: true },
    fromWarehouseId: { type: String, required: true, index: true },
    toWarehouseId: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ["draft", "requested", "approved", "shipped", "received", "completed", "cancelled"],
      default: "draft",
    },
    notes: { type: String, default: null },
    requestedBy: { type: String, default: null },
    approvedBy: { type: String, default: null },
    approvedAt: { type: Date, default: null },
    shippedBy: { type: String, default: null },
    shippedAt: { type: Date, default: null },
    receivedBy: { type: String, default: null },
    receivedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledBy: { type: String, default: null },
    cancelledAt: { type: Date, default: null },
    cancelReason: { type: String, default: null },
  },
  { timestamps: true },
);

const stockTransferLineSchema = new Schema({
  organizationId: { type: String, required: true, index: true },
  transferId: { type: String, required: true, index: true },
  productId: { type: String, required: true, index: true },
  quantity: { type: Number, required: true },
  quantityReceived: { type: Number, default: 0 },
  unitCost: { type: Number, default: 0 },
  batchId: { type: String, default: null },
  notes: { type: String, default: null },
});

// ─── Stock Count ─────────────────────────────────────────────────────────────
const stockCountSchema = new Schema(
  {
    ...baseFields,
    countNumber: { type: String, required: true },
    warehouseId: { type: String, required: true, index: true },
    type: { type: String, enum: ["full", "cycle"], default: "full" },
    status: {
      type: String,
      enum: ["draft", "in_progress", "completed", "cancelled"],
      default: "draft",
    },
    countedBy: { type: String, default: null },
    completedAt: { type: Date, default: null },
    notes: { type: String, default: null },
  },
  { timestamps: true },
);

const stockCountLineSchema = new Schema({
  organizationId: { type: String, required: true, index: true },
  countId: { type: String, required: true, index: true },
  productId: { type: String, required: true },
  expectedQuantity: { type: Number, default: 0 },
  countedQuantity: { type: Number, default: null },
  variance: { type: Number, default: null }, // counted - expected
  notes: { type: String, default: null },
  status: { type: String, enum: ["pending", "counted", "variance", "ok"], default: "pending" },
});

// ─── Reorder Rule ────────────────────────────────────────────────────────────
const reorderRuleSchema = new Schema(
  {
    ...baseFields,
    productId: { type: String, required: true, index: true },
    warehouseId: { type: String, default: null }, // null = all warehouses
    minQuantity: { type: Number, required: true },
    maxQuantity: { type: Number, default: 0 },
    reorderQuantity: { type: Number, required: true },
    leadTimeDays: { type: Number, default: 7 },
    preferredSupplierId: { type: String, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// ─── Exports ─────────────────────────────────────────────────────────────────
export const Category =
  mongoose.models.Category || mongoose.model("Category", categorySchema);
export const Supplier =
  mongoose.models.Supplier || mongoose.model("Supplier", supplierSchema);
export const Warehouse =
  mongoose.models.Warehouse || mongoose.model("Warehouse", warehouseSchema);
export const BinLocation =
  mongoose.models.BinLocation || mongoose.model("BinLocation", binLocationSchema);
export const Product =
  mongoose.models.Product || mongoose.model("Product", productSchema);
export const BatchLot =
  mongoose.models.BatchLot || mongoose.model("BatchLot", batchLotSchema);
export const Stock =
  mongoose.models.Stock || mongoose.model("Stock", stockSchema);
export const StockMovement =
  mongoose.models.StockMovement || mongoose.model("StockMovement", stockMovementSchema);
export const CostLayer =
  mongoose.models.CostLayer || mongoose.model("CostLayer", costLayerSchema);
export const StockReservation =
  mongoose.models.StockReservation || mongoose.model("StockReservation", stockReservationSchema);
export const StockTransfer =
  mongoose.models.StockTransfer || mongoose.model("StockTransfer", stockTransferSchema);
export const StockTransferLine =
  mongoose.models.StockTransferLine || mongoose.model("StockTransferLine", stockTransferLineSchema);
export const StockCount =
  mongoose.models.StockCount || mongoose.model("StockCount", stockCountSchema);
export const StockCountLine =
  mongoose.models.StockCountLine || mongoose.model("StockCountLine", stockCountLineSchema);
export const ReorderRule =
  mongoose.models.ReorderRule || mongoose.model("ReorderRule", reorderRuleSchema);
