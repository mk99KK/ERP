import mongoose, { Schema } from "mongoose";

// ─── Sequences (for generating formatted document numbers) ────────────────────
// e.g. INV-2026-00001, PO-2026-00042
const sequenceSchema = new Schema({
  organizationId: { type: String, required: true },
  type: { type: String, required: true }, // "invoice" | "order" | "quotation" | "po" | "bill" | "employee" | "journal"
  prefix: { type: String, default: null }, // e.g. "INV" — null means use type default
  yearInfix: { type: Boolean, default: true }, // include year? INV-2026-00001
  lastNumber: { type: Number, default: 0 },
  padding: { type: Number, default: 5 }, // how many digits: 00001
  updatedAt: { type: Date, default: Date.now },
});
sequenceSchema.index({ organizationId: 1, type: 1 }, { unique: true });

export const Sequence = mongoose.models.Sequence || mongoose.model("Sequence", sequenceSchema);

// ─── Default prefixes per document type ──────────────────────────────────────
export const DEFAULT_PREFIXES: Record<string, string> = {
  invoice: "INV",
  quotation: "QUO",
  order: "SO",
  purchase_order: "PO",
  bill: "BILL",
  payment: "PAY",
  journal: "JE",
  employee: "EMP",
  payroll: "PAY",
  rfq: "RFQ",
};
