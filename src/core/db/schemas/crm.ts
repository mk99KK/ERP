import mongoose, { Schema } from "mongoose";
import { baseFields } from "./orgs";

// ─── CRM: Customer ────────────────────────────────────────────────────────────
const customerSchema = new Schema(
  {
    ...baseFields,
    type: { type: String, enum: ["lead", "customer", "prospect", "partner"], default: "lead" },
    name: { type: String, required: true },
    company: { type: String, default: null },
    email: { type: String, default: null },
    phone: { type: String, default: null },
    mobile: { type: String, default: null },
    address: { type: String, default: null },
    city: { type: String, default: null },
    country: { type: String, default: null },
    taxNumber: { type: String, default: null },
    creditLimit: { type: Number, default: 0 },
    paymentTerms: { type: Number, default: 30 }, // days
    assignedTo: { type: String, default: null }, // userId
    tags: [String],
    notes: { type: String, default: null },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
  },
  { timestamps: true },
);

// ─── CRM: Contact ────────────────────────────────────────────────────────────
const contactSchema = new Schema(
  {
    ...baseFields,
    customerId: { type: String, required: true, index: true },
    firstName: { type: String, required: true },
    lastName: { type: String, default: null },
    email: { type: String, default: null },
    phone: { type: String, default: null },
    jobTitle: { type: String, default: null },
    isPrimary: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// ─── CRM: Opportunity / Pipeline ─────────────────────────────────────────────
const opportunitySchema = new Schema(
  {
    ...baseFields,
    customerId: { type: String, default: null, index: true },
    title: { type: String, required: true },
    value: { type: Number, default: 0 },
    currency: { type: String, default: "IQD" },
    stage: {
      type: String,
      enum: ["new", "qualified", "proposal", "negotiation", "won", "lost"],
      default: "new",
    },
    probability: { type: Number, default: 0 }, // 0-100
    expectedCloseDate: { type: Date, default: null },
    assignedTo: { type: String, default: null },
    notes: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── CRM: Activity ────────────────────────────────────────────────────────────
const activitySchema = new Schema(
  {
    ...baseFields,
    customerId: { type: String, default: null, index: true },
    opportunityId: { type: String, default: null, index: true },
    kind: {
      type: String,
      enum: ["note", "call", "meeting", "email", "task", "whatsapp"],
      required: true,
    },
    title: { type: String, required: true },
    body: { type: String, default: null },
    dueAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    outcome: { type: String, default: null },
    assignedTo: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── Exports ─────────────────────────────────────────────────────────────────
export const Customer = mongoose.models.Customer || mongoose.model("Customer", customerSchema);
export const Contact = mongoose.models.Contact || mongoose.model("Contact", contactSchema);
export const Opportunity =
  mongoose.models.Opportunity || mongoose.model("Opportunity", opportunitySchema);
export const Activity = mongoose.models.Activity || mongoose.model("Activity", activitySchema);
