import { createServerFn } from "@tanstack/react-start";
import { connectDB } from "../db";
import { Organization, OrganizationMember, UserRole } from "../db-schema";
import { auth } from "../auth.server";
import { getRequest } from "@tanstack/react-start/server";

export const getMyOrgFn = createServerFn({ method: "GET" }).handler(async () => {
  const request = getRequest();
  const session = await auth.api.getSession({ headers: request?.headers });
  if (!session) return null;

  await connectDB();
  const member = await OrganizationMember.findOne({ userId: session.user.id })
    .populate("organizationId")
    .lean();

  if (!member || !member.organizationId) return null;
  const org = member.organizationId as any;
  return {
    id: org._id.toString(),
    name: org.name,
    slug: org.slug,
    owner_id: org.ownerId,
  };
});

export const getMyRolesFn = createServerFn({ method: "GET" }).handler(async () => {
  const request = getRequest();
  const session = await auth.api.getSession({ headers: request?.headers });
  if (!session) return [];

  await connectDB();
  const roles = await UserRole.find({ userId: session.user.id }).lean();
  return roles.map((r) => r.role);
});
