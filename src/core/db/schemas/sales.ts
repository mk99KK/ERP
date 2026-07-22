import mongoose, { Schema } from "mongoose";
import { baseFields } from "./orgs";

// ─── Shared line item sub-schema ──────────────────────────────────────────────
const lineItemSchema = {
  productId: { type: String, default: null },
  description: { type: String, required: true },
  quantity: { type: Number, required: true, min: 0 },
  unitPrice: { type: Number, required: true, min: 0 },
  discount: { type: Number, default: 0 }, // percentage
  taxRate: { type: Number, default: 0 }, // percentage
  lineTotal: { type: Number, required: true }, // qty * unitPrice * (1 - discount/100)
  lineTax: { type: Number, default: 0 }, // lineTotal * taxRate/100
  warehouseId: { type: String, default: null },
};

// ─── Quotation ────────────────────────────────────────────────────────────────
const quotationSchema = new Schema(
  {
    ...baseFields,
    customerId: { type: String, default: null, index: true },
    quoteNumber: { type: String, required: true },
    status: {
      type: String,
      enum: ["draft", "sent", "accepted", "rejected", "expired", "converted"],
      default: "draft",
    },
    quoteDate: { type: Date, required: true },
    validUntil: { type: Date, default: null },
    currency: { type: String, default: "IQD" },
    subtotal: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    items: [lineItemSchema],
    termsAndConditions: { type: String, default: null },
    notes: { type: String, default: null },
    convertedToOrderId: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── Sales Order ──────────────────────────────────────────────────────────────
const orderSchema = new Schema(
  {
    ...baseFields,
    customerId: { type: String, default: null, index: true },
    quotationId: { type: String, default: null },
    orderNumber: { type: String, required: true },
    status: {
      type: String,
      enum: ["draft", "confirmed", "processing", "shipped", "delivered", "cancelled"],
      default: "draft",
    },
    orderDate: { type: Date, required: true },
    deliveryDate: { type: Date, default: null },
    currency: { type: String, default: "IQD" },
    subtotal: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    items: [lineItemSchema],
    warehouseId: { type: String, default: null },
    shippingAddress: { type: String, default: null },
    notes: { type: String, default: null },
    convertedToInvoiceId: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── Invoice ──────────────────────────────────────────────────────────────────
const invoiceSchema = new Schema(
  {
    ...baseFields,
    customerId: { type: String, default: null, index: true },
    orderId: { type: String, default: null },
    invoiceNumber: { type: String, required: true },
    status: {
      type: String,
      enum: ["draft", "sent", "partial", "paid", "overdue", "cancelled", "refunded"],
      default: "draft",
    },
    issueDate: { type: Date, required: true },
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
    // Accounting
    journalEntryId: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── Payment ──────────────────────────────────────────────────────────────────
const paymentSchema = new Schema(
  {
    ...baseFields,
    invoiceId: { type: String, required: true, index: true },
    customerId: { type: String, default: null, index: true },
    paymentNumber: { type: String, required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: "IQD" },
    method: {
      type: String,
      enum: ["cash", "bank_transfer", "cheque", "card", "online", "other"],
      default: "cash",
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
export const Quotation = mongoose.models.Quotation || mongoose.model("Quotation", quotationSchema);
export const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
export const Invoice = mongoose.models.Invoice || mongoose.model("Invoice", invoiceSchema);
export const Payment = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);
