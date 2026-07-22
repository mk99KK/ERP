import { createServerFn } from "@tanstack/react-start";
import { connectDB } from "../db";
import { Customer, Activity } from "../db-schema";
import { auth } from "../auth.server";
import { getRequest } from "@tanstack/react-start/server";

export const getCustomerStatsFn = createServerFn({ method: "GET" })
  .validator((orgId: string) => orgId)
  .handler(async ({ data: orgId }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request?.headers });
    if (!session) throw new Error("Unauthorized");

    await connectDB();
    const total = await Customer.countDocuments({ organizationId: orgId });
    const leads = await Customer.countDocuments({ organizationId: orgId, status: "lead" });
    const active = await Customer.countDocuments({ organizationId: orgId, status: "active" });

    return { total, leads, active };
  });

export const getRecentCustomersFn = createServerFn({ method: "GET" })
  .validator((orgId: string) => orgId)
  .handler(async ({ data: orgId }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request?.headers });
    if (!session) throw new Error("Unauthorized");

    await connectDB();
    const customers = await Customer.find({ organizationId: orgId })
      .select("name company status createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    return customers.map((c) => ({
      ...c,
      id: c._id.toString(),
      _id: undefined,
      createdAt: c.createdAt.toISOString(),
    }));
  });

export const getRecentActivitiesFn = createServerFn({ method: "GET" })
  .validator((orgId: string) => orgId)
  .handler(async ({ data: orgId }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request?.headers });
    if (!session) throw new Error("Unauthorized");

    await connectDB();
    const activities = await Activity.find({ organizationId: orgId })
      .select("title kind occurredAt customerId")
      .sort({ occurredAt: -1 })
      .limit(6)
      .lean();

    return activities.map((a) => ({
      ...a,
      id: a._id.toString(),
      _id: undefined,
      occurredAt: a.occurredAt.toISOString(),
    }));
  });
