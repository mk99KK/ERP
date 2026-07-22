import mongoose, { Schema } from "mongoose";
import { baseFields } from "./orgs";

// ─── Chart of Accounts ────────────────────────────────────────────────────────
const accountSchema = new Schema(
  {
    ...baseFields,
    parentId: { type: String, default: null },
    code: { type: String, required: true },
    name: { type: String, required: true },
    type: {
      type: String,
      enum: ["asset", "liability", "equity", "revenue", "expense", "cost_of_goods"],
      required: true,
    },
    subType: { type: String, default: null }, // e.g. "current_asset", "fixed_asset"
    normalBalance: { type: String, enum: ["debit", "credit"], required: true },
    isBankAccount: { type: Boolean, default: false },
    bankName: { type: String, default: null },
    bankAccountNo: { type: String, default: null },
    currency: { type: String, default: "IQD" },
    description: { type: String, default: null },
    isActive: { type: Boolean, default: true },
    isSystem: { type: Boolean, default: false }, // system accounts cannot be deleted
  },
  { timestamps: true },
);
accountSchema.index(
  { organizationId: 1, code: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
);

// ─── Cost Center ─────────────────────────────────────────────────────────────
const costCenterSchema = new Schema(
  {
    ...baseFields,
    parentId: { type: String, default: null },
    name: { type: String, required: true },
    code: { type: String, default: null },
    description: { type: String, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// ─── Journal Entry (Header) ───────────────────────────────────────────────────
const journalEntrySchema = new Schema(
  {
    ...baseFields,
    entryNumber: { type: String, required: true },
    entryDate: { type: Date, required: true },
    memo: { type: String, default: null },
    reference: { type: String, default: null },
    status: { type: String, enum: ["draft", "posted", "void"], default: "draft" },
    postedAt: { type: Date, default: null },
    postedBy: { type: String, default: null },
    currency: { type: String, default: "IQD" },
    totalDebit: { type: Number, default: 0 },
    totalCredit: { type: Number, default: 0 },
    // Source document linking (for auto-generated entries)
    sourceType: { type: String, default: null }, // "invoice" | "payment" | "payroll" | "bill"
    sourceId: { type: String, default: null },
    isAutomatic: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// ─── Journal Line (Detail) ────────────────────────────────────────────────────
const journalLineSchema = new Schema({
  organizationId: { type: String, required: true, index: true },
  entryId: { type: String, required: true, index: true },
  accountId: { type: String, required: true, index: true },
  costCenterId: { type: String, default: null },
  description: { type: String, default: null },
  debit: { type: Number, default: 0 },
  credit: { type: Number, default: 0 },
  currency: { type: String, default: "IQD" },
  lineOrder: { type: Number, default: 0 },
});

// ─── Budget ───────────────────────────────────────────────────────────────────
const budgetSchema = new Schema(
  {
    ...baseFields,
    accountId: { type: String, required: true, index: true },
    costCenterId: { type: String, default: null },
    period: { type: String, required: true }, // "2026-01" (YYYY-MM)
    amount: { type: Number, required: true },
    notes: { type: String, default: null },
  },
  { timestamps: true },
);
budgetSchema.index({ organizationId: 1, accountId: 1, period: 1 }, { unique: true });

// ─── Bank Account ─────────────────────────────────────────────────────────────
const bankAccountSchema = new Schema(
  {
    ...baseFields,
    accountId: { type: String, required: true }, // linked to Chart of Accounts
    name: { type: String, required: true },
    bankName: { type: String, default: null },
    accountNumber: { type: String, default: null },
    iban: { type: String, default: null },
    currency: { type: String, default: "IQD" },
    openingBalance: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// ─── Exports ─────────────────────────────────────────────────────────────────
export const Account = mongoose.models.Account || mongoose.model("Account", accountSchema);
export const CostCenter =
  mongoose.models.CostCenter || mongoose.model("CostCenter", costCenterSchema);
export const JournalEntry =
  mongoose.models.JournalEntry || mongoose.model("JournalEntry", journalEntrySchema);
export const JournalLine =
  mongoose.models.JournalLine || mongoose.model("JournalLine", journalLineSchema);
export const Budget = mongoose.models.Budget || mongoose.model("Budget", budgetSchema);
export const BankAccount =
  mongoose.models.BankAccount || mongoose.model("BankAccount", bankAccountSchema);

// ─── Account type normal balance helper ──────────────────────────────────────
export const NORMAL_BALANCE: Record<string, "debit" | "credit"> = {
  asset: "debit",
  expense: "debit",
  cost_of_goods: "debit",
  liability: "credit",
  equity: "credit",
  revenue: "credit",
};
