import { createServerFn } from "@tanstack/react-start";
import { connectDB } from "../db";
import { Customer } from "../db-schema";
import { auth } from "../auth.server";
import { getRequest } from "@tanstack/react-start/server";

export const getCustomersFn = createServerFn({ method: "GET" })
  .validator((orgId: string) => orgId)
  .handler(async ({ data: orgId }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request?.headers });
    if (!session) throw new Error("Unauthorized");

    await connectDB();
    const customers = await Customer.find({ organizationId: orgId }).sort({ createdAt: -1 }).lean();
    return customers.map((c) => ({
      ...c,
      id: c._id.toString(),
      _id: undefined,
      createdAt: c.createdAt.toISOString(),
    }));
  });

export const createCustomerFn = createServerFn({ method: "POST" })
  .validator((data: any) => data)
  .handler(async ({ data }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request?.headers });
    if (!session) throw new Error("Unauthorized");

    await connectDB();
    const newCust = new Customer({ ...data, createdBy: session.user.id });
    await newCust.save();
    return { ...newCust.toObject(), id: newCust._id.toString() };
  });

export const deleteCustomerFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .handler(async ({ data: id }) => {
    const request = getRequest();
    const session = await auth.api.getSession({ headers: request?.headers });
    if (!session) throw new Error("Unauthorized");

    await connectDB();
    await Customer.findByIdAndDelete(id);
    return true;
  });
