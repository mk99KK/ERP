import mongoose, { Schema } from "mongoose";
import { baseFields } from "./orgs";

const lineItemSchema = {
  productId: { type: String, default: null },
  description: { type: String, required: true },
  quantity: { type: Number, required: true, min: 0 },
  unitPrice: { type: Number, required: true, min: 0 },
  discount: { type: Number, default: 0 },
  taxRate: { type: Number, default: 0 },
  lineTotal: { type: Number, required: true },
  lineTax: { type: Number, default: 0 },
  warehouseId: { type: String, default: null },
  received: { type: Number, default: 0 }, // qty received (for partial receiving)
};

// ─── Vendor ───────────────────────────────────────────────────────────────────
const vendorSchema = new Schema(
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
    accountId: { type: String, default: null }, // payable GL account
  },
  { timestamps: true },
);

// ─── RFQ (Request for Quotation) ─────────────────────────────────────────────
const rfqSchema = new Schema(
  {
    ...baseFields,
    vendorId: { type: String, default: null, index: true },
    rfqNumber: { type: String, required: true },
    status: {
      type: String,
      enum: ["draft", "sent", "received", "cancelled", "converted"],
      default: "draft",
    },
    rfqDate: { type: Date, required: true },
    validUntil: { type: Date, default: null },
    currency: { type: String, default: "IQD" },
    items: [lineItemSchema],
    notes: { type: String, default: null },
    convertedToPOId: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── Purchase Order ───────────────────────────────────────────────────────────
const purchaseOrderSchema = new Schema(
  {
    ...baseFields,
    vendorId: { type: String, default: null, index: true },
    rfqId: { type: String, default: null },
    poNumber: { type: String, required: true },
    status: {
      type: String,
      enum: ["draft", "confirmed", "partial", "received", "cancelled"],
      default: "draft",
    },
    orderDate: { type: Date, required: true },
    expectedDelivery: { type: Date, default: null },
    warehouseId: { type: String, default: null },
    currency: { type: String, default: "IQD" },
    subtotal: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    items: [lineItemSchema],
    notes: { type: String, default: null },
    convertedToBillId: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── Bill (Vendor Invoice) ────────────────────────────────────────────────────
const billSchema = new Schema(
  {
    ...baseFields,
    vendorId: { type: String, default: null, index: true },
    purchaseOrderId: { type: String, default: null },
    billNumber: { type: String, required: true },
    vendorReference: { type: String, default: null }, // vendor's invoice number
    status: {
      type: String,
      enum: ["draft", "open", "partial", "paid", "overdue", "cancelled"],
      default: "draft",
    },
    billDate: { type: Date, required: true },
    dueDate: { type: Date, default: null },
    currency: { type: String, default: "IQD" },
    subtotal: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    amountPaid: { type: Number, default: 0 },
    amountDue: { type: Number, default: 0 },
    items: [lineItemSchema],
    notes: { type: String, default: null },
    journalEntryId: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── Vendor Payment ───────────────────────────────────────────────────────────
const vendorPaymentSchema = new Schema(
  {
    ...baseFields,
    billId: { type: String, required: true, index: true },
    vendorId: { type: String, default: null, index: true },
    paymentNumber: { type: String, required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: "IQD" },
    method: {
      type: String,
      enum: ["cash", "bank_transfer", "cheque", "card", "other"],
      default: "bank_transfer",
    },
    reference: { type: String, default: null },
    paidAt: { type: Date, required: true },
    bankAccountId: { type: String, default: null },
    notes: { type: String, default: null },
    journalEntryId: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── Exports ─────────────────────────────────────────────────────────────────
export const Vendor = mongoose.models.Vendor || mongoose.model("Vendor", vendorSchema);
export const RFQ = mongoose.models.RFQ || mongoose.model("RFQ", rfqSchema);
export const PurchaseOrder =
  mongoose.models.PurchaseOrder || mongoose.model("PurchaseOrder", purchaseOrderSchema);
export const Bill = mongoose.models.Bill || mongoose.model("Bill", billSchema);
export const VendorPayment =
  mongoose.models.VendorPayment || mongoose.model("VendorPayment", vendorPaymentSchema);
