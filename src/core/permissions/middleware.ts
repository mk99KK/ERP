import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { auth } from "../../lib/auth.server";
import { requirePermission, type PermissionContext } from "./engine";
import type { Resource, PermissionAction } from "./definitions";
import { OrgMember } from "../db/schemas/orgs";
import { connectDB } from "../../lib/db";

export interface AuthContext {
  userId: string;
  orgId: string;
}

/**
 * Middleware: Requires the user to be authenticated and part of an active Organization.
 */
export const requireAuthMiddleware = createMiddleware().server(async ({ next }) => {
  const request = getRequest();

  if (!request) throw new Error("UNAUTHORIZED: No web request found");

  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) throw new Error("UNAUTHORIZED: Not logged in");

  await connectDB();

  // Find the user's active organization member record
  // Usually we would pass orgId in a header or cookie for multi-org users.
  // For now, we take the first active org they belong to.
  const member = await OrgMember.findOne({
    userId: session.user.id,
    isActive: true,
  }).lean();

  if (!member) {
    throw new Error("UNAUTHORIZED: User does not belong to any active organization");
  }

  const authContext: AuthContext = {
    userId: session.user.id,
    orgId: member.organizationId as string,
  };

  return next({ context: authContext });
});

/**
 * Middleware: Requires the user to have a specific permission on a resource.
 * Example usage:
 * export const deleteInvoiceFn = createServerFn({ method: "POST" })
 *   .middleware([requirePerm("invoice", "delete")])
 *   ...
 */
export function requirePerm(resource: Resource, action: PermissionAction) {
  return createMiddleware()
    .middleware([requireAuthMiddleware])
    .server(async ({ next, context }) => {
      const ctx = context as unknown as AuthContext;

      const permCtx: PermissionContext = {
        userId: ctx.userId,
        orgId: ctx.orgId,
      };

      await requirePermission(permCtx, resource, action);

      return next({ context: ctx });
    });
}
