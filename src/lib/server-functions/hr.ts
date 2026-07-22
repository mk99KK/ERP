import { createServerFn } from "@tanstack/react-start";
import { connectDB } from "../../core/db";
import {
  Department,
  Position,
  Employee,
  Attendance,
  LeaveRequest,
  Payroll,
  Contract,
} from "../../core/db/schemas/hr";
import { requirePerm } from "../../core/permissions/middleware";
import { eventBus } from "../../core/events/bus";

// ─── Employees ───────────────────────────────────────────────────────────────
export const getEmployeesFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("employee", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    // In a real app we might populate departmentId and positionId
    const docs = await Employee.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ firstName: 1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createEmployeeFn = createServerFn({ method: "POST" })
  .validator((data: any) => data)
  .middleware([requirePerm("employee", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();
    const doc = await Employee.create({
      ...data,
      organizationId: context.orgId,
      createdBy: context.userId,
    });

    eventBus.safeEmit("employee.hired", {
      orgId: context.orgId,
      employeeId: doc._id.toString(),
      departmentId: doc.departmentId,
    });

    return { ...doc.toObject(), id: doc._id.toString() };
  });

export const updateEmployeeFn = createServerFn({ method: "POST" })
  .validator((data: { id: string; updates: any }) => data)
  .middleware([requirePerm("employee", "update")])
  .handler(async ({ data: { id, updates }, context }) => {
    await connectDB();
    const doc = await Employee.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { ...updates, updatedBy: context.userId } },
      { new: true },
    ).lean();
    return doc ? { ...doc, id: doc._id.toString() } : null;
  });

export const deleteEmployeeFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("employee", "delete")])
  .handler(async ({ data: id, context }) => {
    await connectDB();
    await Employee.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { deletedAt: new Date(), updatedBy: context.userId } },
    );
    eventBus.safeEmit("employee.terminated", { orgId: context.orgId, employeeId: id });
    return true;
  });

// ─── Departments ─────────────────────────────────────────────────────────────
export const getDepartmentsFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("department", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Department.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ name: 1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createDepartmentFn = createServerFn({ method: "POST" })
  .validator((data: any) => data)
  .middleware([requirePerm("department", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();
    const doc = await Department.create({
      ...data,
      organizationId: context.orgId,
      createdBy: context.userId,
    });
    return { ...doc.toObject(), id: doc._id.toString() };
  });

export const updateDepartmentFn = createServerFn({ method: "POST" })
  .validator((data: { id: string; updates: any }) => data)
  .middleware([requirePerm("department", "update")])
  .handler(async ({ data: { id, updates }, context }) => {
    await connectDB();
    const doc = await Department.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { ...updates, updatedBy: context.userId } },
      { new: true },
    ).lean();
    return doc ? { ...doc, id: doc._id.toString() } : null;
  });

export const deleteDepartmentFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("department", "delete")])
  .handler(async ({ data: id, context }) => {
    await connectDB();
    await Department.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { deletedAt: new Date(), updatedBy: context.userId } },
    );
    return true;
  });

// ─── Positions ───────────────────────────────────────────────────────────────
export const getPositionsFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("position", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Position.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ title: 1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createPositionFn = createServerFn({ method: "POST" })
  .validator((data: any) => data)
  .middleware([requirePerm("position", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();
    const doc = await Position.create({
      ...data,
      organizationId: context.orgId,
      createdBy: context.userId,
    });
    return { ...doc.toObject(), id: doc._id.toString() };
  });

export const updatePositionFn = createServerFn({ method: "POST" })
  .validator((data: { id: string; updates: any }) => data)
  .middleware([requirePerm("position", "update")])
  .handler(async ({ data: { id, updates }, context }) => {
    await connectDB();
    const doc = await Position.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { ...updates, updatedBy: context.userId } },
      { new: true },
    ).lean();
    return doc ? { ...doc, id: doc._id.toString() } : null;
  });

export const deletePositionFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("position", "delete")])
  .handler(async ({ data: id, context }) => {
    await connectDB();
    await Position.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { deletedAt: new Date(), updatedBy: context.userId } },
    );
    return true;
  });

// ─── Attendance ──────────────────────────────────────────────────────────────
export const getAttendanceFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("attendance", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Attendance.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ date: -1 })
      .limit(500)
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

// ... Similar functions for Leave Requests and Payroll would follow ...
