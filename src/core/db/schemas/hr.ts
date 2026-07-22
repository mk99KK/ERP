import mongoose, { Schema } from "mongoose";
import { baseFields } from "./orgs";

// ─── Department ───────────────────────────────────────────────────────────────
const departmentSchema = new Schema(
  {
    ...baseFields,
    parentId: { type: String, default: null },
    name: { type: String, required: true },
    code: { type: String, default: null },
    managerId: { type: String, default: null },
    description: { type: String, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// ─── Position ─────────────────────────────────────────────────────────────────
const positionSchema = new Schema(
  {
    ...baseFields,
    departmentId: { type: String, default: null, index: true },
    title: { type: String, required: true },
    code: { type: String, default: null },
    description: { type: String, default: null },
    minSalary: { type: Number, default: null },
    maxSalary: { type: Number, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// ─── Employee ─────────────────────────────────────────────────────────────────
const employeeSchema = new Schema(
  {
    ...baseFields,
    userId: { type: String, default: null }, // linked to Better Auth user (if app user)
    employeeCode: { type: String, default: null },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, default: null },
    phone: { type: String, default: null },
    mobile: { type: String, default: null },
    nationalId: { type: String, default: null },
    dateOfBirth: { type: Date, default: null },
    gender: { type: String, enum: ["male", "female", "other", null], default: null },
    address: { type: String, default: null },
    avatar: { type: String, default: null },
    departmentId: { type: String, default: null, index: true },
    positionId: { type: String, default: null },
    managerId: { type: String, default: null }, // another employee's _id
    hireDate: { type: Date, default: null },
    terminationDate: { type: Date, default: null },
    contractType: {
      type: String,
      enum: ["permanent", "temporary", "contract", "part_time", "intern"],
      default: "permanent",
    },
    salary: { type: Number, default: 0 },
    salaryType: { type: String, enum: ["monthly", "daily", "hourly"], default: "monthly" },
    bankAccount: { type: String, default: null },
    bankName: { type: String, default: null },
    status: {
      type: String,
      enum: ["active", "probation", "on_leave", "terminated", "suspended"],
      default: "active",
    },
    notes: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── Attendance ───────────────────────────────────────────────────────────────
const attendanceSchema = new Schema(
  {
    ...baseFields,
    employeeId: { type: String, required: true, index: true },
    date: { type: String, required: true }, // YYYY-MM-DD (stored as string for easy querying)
    checkIn: { type: String, default: null }, // HH:mm
    checkOut: { type: String, default: null }, // HH:mm
    hoursWorked: { type: Number, default: null },
    overtimeHours: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["present", "absent", "late", "half_day", "remote", "holiday"],
      default: "present",
    },
    notes: { type: String, default: null },
  },
  { timestamps: true },
);
attendanceSchema.index({ organizationId: 1, employeeId: 1, date: 1 }, { unique: true });

// ─── Leave Request ────────────────────────────────────────────────────────────
const leaveRequestSchema = new Schema(
  {
    ...baseFields,
    employeeId: { type: String, required: true, index: true },
    leaveType: {
      type: String,
      enum: ["annual", "sick", "unpaid", "maternity", "paternity", "emergency", "study", "other"],
      required: true,
    },
    startDate: { type: String, required: true }, // YYYY-MM-DD
    endDate: { type: String, required: true }, // YYYY-MM-DD
    days: { type: Number, default: null },
    reason: { type: String, default: null },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "cancelled"],
      default: "pending",
    },
    approverId: { type: String, default: null },
    approvedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── Contract ─────────────────────────────────────────────────────────────────
const contractSchema = new Schema(
  {
    ...baseFields,
    employeeId: { type: String, required: true, index: true },
    contractNumber: { type: String, default: null },
    type: {
      type: String,
      enum: ["permanent", "temporary", "freelance", "internship"],
      default: "permanent",
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, default: null },
    salary: { type: Number, required: true },
    currency: { type: String, default: "IQD" },
    fileUrl: { type: String, default: null },
    isActive: { type: Boolean, default: true },
    notes: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── Payroll ──────────────────────────────────────────────────────────────────
const payrollSchema = new Schema(
  {
    ...baseFields,
    employeeId: { type: String, required: true, index: true },
    payrollNumber: { type: String, default: null },
    periodStart: { type: String, required: true }, // YYYY-MM-DD
    periodEnd: { type: String, required: true }, // YYYY-MM-DD
    baseSalary: { type: Number, default: 0 },
    allowances: { type: Number, default: 0 },
    overtime: { type: Number, default: 0 },
    deductions: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    socialSecurity: { type: Number, default: 0 },
    netPay: { type: Number, default: 0 },
    currency: { type: String, default: "IQD" },
    status: {
      type: String,
      enum: ["draft", "approved", "paid", "cancelled"],
      default: "draft",
    },
    paidAt: { type: Date, default: null },
    paymentMethod: { type: String, default: "bank_transfer" },
    journalEntryId: { type: String, default: null },
    notes: { type: String, default: null },
  },
  { timestamps: true },
);

// ─── Exports ─────────────────────────────────────────────────────────────────
export const Department =
  mongoose.models.Department || mongoose.model("Department", departmentSchema);
export const Position = mongoose.models.Position || mongoose.model("Position", positionSchema);
export const Employee = mongoose.models.Employee || mongoose.model("Employee", employeeSchema);
export const Attendance =
  mongoose.models.Attendance || mongoose.model("Attendance", attendanceSchema);
export const LeaveRequest =
  mongoose.models.LeaveRequest || mongoose.model("LeaveRequest", leaveRequestSchema);
export const Contract = mongoose.models.Contract || mongoose.model("Contract", contractSchema);
export const Payroll = mongoose.models.Payroll || mongoose.model("Payroll", payrollSchema);
