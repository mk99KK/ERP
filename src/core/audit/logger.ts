import { connectDB } from "../../lib/db";
import { AuditLog } from "../db/schemas/audit";
import { eventBus } from "../events/bus";
import type { Resource } from "../permissions/definitions";
import type { PermissionAction } from "../permissions/definitions";

export interface AuditEvent {
  organizationId: string;
  userId: string;
  userEmail?: string;
  resource: Resource;
  resourceId: string;
  action: PermissionAction | string;
  oldValue?: unknown;
  newValue?: unknown;
  ip?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Write an audit log entry to MongoDB.
 * Call this after any significant create/update/delete/approve action.
 */
export async function auditLog(event: AuditEvent): Promise<void> {
  try {
    await connectDB();

    // Compute diff (only changed keys)
    let diff: Record<string, { from: unknown; to: unknown }> | null = null;
    if (
      event.oldValue &&
      event.newValue &&
      typeof event.oldValue === "object" &&
      typeof event.newValue === "object"
    ) {
      diff = {};
      const oldObj = event.oldValue as Record<string, unknown>;
      const newObj = event.newValue as Record<string, unknown>;
      const keys = new Set([...Object.keys(oldObj), ...Object.keys(newObj)]);
      for (const key of keys) {
        if (JSON.stringify(oldObj[key]) !== JSON.stringify(newObj[key])) {
          diff[key] = { from: oldObj[key], to: newObj[key] };
        }
      }
      if (Object.keys(diff).length === 0) diff = null;
    }

    await AuditLog.create({
      organizationId: event.organizationId,
      userId: event.userId,
      userEmail: event.userEmail ?? null,
      resource: event.resource,
      resourceId: event.resourceId,
      action: event.action,
      oldValue: event.oldValue ?? null,
      newValue: event.newValue ?? null,
      diff,
      ip: event.ip ?? null,
      userAgent: event.userAgent ?? null,
      metadata: event.metadata ?? {},
    });
  } catch (err) {
    // Audit log failures should never crash the application
    console.error("[AuditLog] Failed to write audit log:", err);
  }
}

/**
 * Register Event Bus listeners that auto-write audit logs for common events.
 * Call this once at server startup.
 */
export function registerAuditListeners(): void {
  // Invoice
  eventBus.on("invoice.created", (p) =>
    auditLog({
      organizationId: p.orgId,
      userId: p.createdBy,
      resource: "invoice",
      resourceId: p.invoiceId,
      action: "create",
    }),
  );
  eventBus.on("invoice.paid", (p) =>
    auditLog({
      organizationId: p.orgId,
      userId: "system",
      resource: "invoice",
      resourceId: p.invoiceId,
      action: "pay",
      metadata: { amount: p.amount },
    }),
  );
  eventBus.on("payroll.processed", (p) =>
    auditLog({
      organizationId: p.orgId,
      userId: "system",
      resource: "payroll",
      resourceId: p.payrollIds.join(","),
      action: "approve",
      metadata: { totalNet: p.totalNet },
    }),
  );
  eventBus.on("journal.posted", (p) =>
    auditLog({
      organizationId: p.orgId,
      userId: p.postedBy,
      resource: "journal_entry",
      resourceId: p.entryId,
      action: "post",
    }),
  );
}
