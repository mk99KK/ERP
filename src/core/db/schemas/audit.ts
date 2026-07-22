import mongoose, { Schema } from "mongoose";

// ─── Audit Log ────────────────────────────────────────────────────────────────
const auditLogSchema = new Schema({
  organizationId: { type: String, required: true, index: true },
  userId: { type: String, required: true, index: true },
  userEmail: { type: String, default: null },
  resource: { type: String, required: true, index: true }, // e.g. "invoice"
  resourceId: { type: String, required: true, index: true },
  action: { type: String, required: true }, // "create" | "update" | "delete" | "approve" etc.
  oldValue: { type: Schema.Types.Mixed, default: null },
  newValue: { type: Schema.Types.Mixed, default: null },
  diff: { type: Schema.Types.Mixed, default: null }, // only changed fields
  ip: { type: String, default: null },
  userAgent: { type: String, default: null },
  metadata: { type: Schema.Types.Mixed, default: {} },
  timestamp: { type: Date, default: Date.now, index: true },
});

export const AuditLog = mongoose.models.AuditLog || mongoose.model("AuditLog", auditLogSchema);
