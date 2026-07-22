import { connectDB } from "../../lib/db";
import { OrgMember, UserPermission } from "../db/schemas/orgs";
import {
  ROLE_PERMISSIONS,
  type AppRole,
  type PermissionAction,
  type Resource,
} from "./definitions";

export interface PermissionContext {
  userId: string;
  orgId: string;
}

/**
 * Main permission check function.
 * Checks role-based permissions + per-user overrides.
 *
 * Usage:
 *   const allowed = await checkPermission(ctx, "invoice", "delete");
 *   if (!allowed) throw new Error("Forbidden");
 */
export async function checkPermission(
  ctx: PermissionContext,
  resource: Resource,
  action: PermissionAction,
): Promise<boolean> {
  await connectDB();

  // 1. Get the user's role in this org
  const member = await OrgMember.findOne({
    organizationId: ctx.orgId,
    userId: ctx.userId,
    isActive: true,
  }).lean();

  if (!member) return false;

  const role = member.role as AppRole;

  // 2. Owner & Super Admin → always allowed
  if (role === "owner" || role === "super_admin") return true;

  // 3. Check role-based permissions from definitions
  const matrix = ROLE_PERMISSIONS[role];
  let roleAllowed = false;

  if (matrix === "ALL") {
    roleAllowed = true;
  } else {
    const actions = matrix?.[resource] ?? [];
    roleAllowed = actions.includes(action);
  }

  // 4. Check per-user permission overrides (can grant or deny)
  const override = await UserPermission.findOne({
    organizationId: ctx.orgId,
    userId: ctx.userId,
    resource,
    action,
  }).lean();

  if (override) {
    return override.granted; // explicit grant or deny overrides role
  }

  return roleAllowed;
}

/**
 * Throws a 403-like error if the user doesn't have permission.
 * Use this at the top of server functions.
 */
export async function requirePermission(
  ctx: PermissionContext,
  resource: Resource,
  action: PermissionAction,
): Promise<void> {
  const allowed = await checkPermission(ctx, resource, action);
  if (!allowed) {
    throw new Error(
      `FORBIDDEN: You don't have permission to perform '${action}' on '${resource}'.`,
    );
  }
}

/**
 * Get all permissions for a user in an org (for frontend use).
 */
export async function getUserPermissions(
  ctx: PermissionContext,
): Promise<Record<Resource, PermissionAction[]>> {
  await connectDB();

  const member = await OrgMember.findOne({
    organizationId: ctx.orgId,
    userId: ctx.userId,
    isActive: true,
  }).lean();

  if (!member) return {} as Record<Resource, PermissionAction[]>;

  const role = member.role as AppRole;
  const matrix = ROLE_PERMISSIONS[role];

  if (role === "owner" || role === "super_admin" || matrix === "ALL") {
    // Return all permissions for all resources
    const all: PermissionAction[] = [
      "create",
      "read",
      "update",
      "delete",
      "approve",
      "reject",
      "export",
      "print",
      "cancel",
      "refund",
      "post",
      "void",
      "pay",
      "invite",
    ];
    const resources: Resource[] = [
      "organization",
      "branch",
      "user",
      "role",
      "customer",
      "contact",
      "opportunity",
      "activity",
      "product",
      "category",
      "supplier",
      "warehouse",
      "stock",
      "quotation",
      "order",
      "invoice",
      "payment",
      "vendor",
      "purchase_order",
      "bill",
      "employee",
      "department",
      "position",
      "attendance",
      "leave_request",
      "payroll",
      "contract",
      "account",
      "journal_entry",
      "budget",
      "report",
      "settings",
      "audit_log",
    ];
    return Object.fromEntries(resources.map((r) => [r, all])) as Record<
      Resource,
      PermissionAction[]
    >;
  }

  return (matrix ?? {}) as Record<Resource, PermissionAction[]>;
}

/**
 * Get the user's role in the current org.
 */
export async function getUserRole(ctx: PermissionContext): Promise<AppRole | null> {
  await connectDB();
  const member = await OrgMember.findOne({
    organizationId: ctx.orgId,
    userId: ctx.userId,
    isActive: true,
  }).lean();
  return (member?.role as AppRole) ?? null;
}
