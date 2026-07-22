import mongoose, { Schema, Document, Model } from "mongoose";

// ─── Base fields injected into every schema ───────────────────────────────────
export const baseFields = {
  organizationId: { type: String, required: true, index: true },
  branchId: { type: String, default: null },
  createdBy: { type: String, default: null },
  updatedBy: { type: String, default: null },
  deletedAt: { type: Date, default: null }, // soft delete
  version: { type: Number, default: 0 }, // optimistic locking
} as const;

const baseSchema = {
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
};

// ─── Organization ─────────────────────────────────────────────────────────────
const organizationSchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  ownerId: { type: String, required: true, index: true },
  logo: { type: String, default: null },
  website: { type: String, default: null },
  phone: { type: String, default: null },
  email: { type: String, default: null },
  address: { type: String, default: null },
  country: { type: String, default: "IQ" },
  currency: { type: String, default: "IQD" },
  language: { type: String, default: "ar" },
  timezone: { type: String, default: "Asia/Baghdad" },
  fiscalYearStart: { type: String, default: "01-01" },
  isActive: { type: Boolean, default: true },
  settings: { type: Schema.Types.Mixed, default: {} },
  ...baseSchema,
});

// ─── Branch ───────────────────────────────────────────────────────────────────
const branchSchema = new Schema({
  organizationId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  code: { type: String, default: null },
  address: { type: String, default: null },
  phone: { type: String, default: null },
  isDefault: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true },
  ...baseSchema,
});

// ─── Organization Member (User ↔ Org) ─────────────────────────────────────────
const orgMemberSchema = new Schema({
  organizationId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  role: { type: String, required: true, default: "employee" },
  branchId: { type: String, default: null },
  isActive: { type: Boolean, default: true },
  invitedBy: { type: String, default: null },
  joinedAt: { type: Date, default: Date.now },
  ...baseSchema,
});
orgMemberSchema.index({ organizationId: 1, userId: 1 }, { unique: true });

// ─── User Profile (extends Better Auth user) ─────────────────────────────────
const userProfileSchema = new Schema({
  userId: { type: String, required: true, unique: true },
  organizationId: { type: String, default: null, index: true },
  firstName: { type: String, default: null },
  lastName: { type: String, default: null },
  phone: { type: String, default: null },
  avatar: { type: String, default: null },
  jobTitle: { type: String, default: null },
  ...baseSchema,
});

// ─── User Permission Override ─────────────────────────────────────────────────
const userPermissionSchema = new Schema({
  organizationId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  resource: { type: String, required: true }, // e.g. "invoice"
  action: { type: String, required: true }, // e.g. "delete"
  granted: { type: Boolean, default: true }, // true=allow, false=deny (override)
  ...baseSchema,
});

// ─── Exports ─────────────────────────────────────────────────────────────────
export const Organization =
  mongoose.models.Organization || mongoose.model("Organization", organizationSchema);

export const Branch = mongoose.models.Branch || mongoose.model("Branch", branchSchema);

export const OrgMember = mongoose.models.OrgMember || mongoose.model("OrgMember", orgMemberSchema);

export const UserProfile =
  mongoose.models.UserProfile || mongoose.model("UserProfile", userProfileSchema);

export const UserPermission =
  mongoose.models.UserPermission || mongoose.model("UserPermission", userPermissionSchema);
