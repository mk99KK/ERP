import {
  getDepartmentsFn,
  createDepartmentFn,
  updateDepartmentFn,
  deleteDepartmentFn,
  getPositionsFn,
  createPositionFn,
  updatePositionFn,
  deletePositionFn,
  getEmployeesFn,
  createEmployeeFn,
  updateEmployeeFn,
  deleteEmployeeFn,
  getAttendanceFn,
} from "./server-functions/hr";

export type EmployeeStatus = "active" | "on_leave" | "terminated" | "probation";
export type AttendanceStatus = "present" | "absent" | "late" | "half_day" | "remote";
export type LeaveType = "annual" | "sick" | "unpaid" | "maternity" | "paternity" | "other";
export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled";
export type PayrollStatus = "draft" | "processed" | "paid" | "cancelled";

export type Department = {
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  manager_id: string | null;
  created_at: string;
};
export type Position = {
  id: string;
  organization_id: string;
  department_id: string | null;
  title: string;
  description: string | null;
  min_salary: number | null;
  max_salary: number | null;
  created_at: string;
};
export type Employee = {
  id: string;
  organization_id: string;
  employee_code: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  avatar_url: string | null;
  department_id: string | null;
  position_id: string | null;
  manager_id: string | null;
  hire_date: string | null;
  birth_date: string | null;
  address: string | null;
  salary: number | null;
  status: EmployeeStatus;
  notes: string | null;
  created_at: string;
};
export type Attendance = {
  id: string;
  organization_id: string;
  employee_id: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  hours: number | null;
  status: AttendanceStatus;
  notes: string | null;
};
export type LeaveRequest = {
  id: string;
  organization_id: string;
  employee_id: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  days: number | null;
  reason: string | null;
  status: LeaveStatus;
  approver_id: string | null;
  approved_at: string | null;
};
export type Payroll = {
  id: string;
  organization_id: string;
  employee_id: string;
  period_start: string;
  period_end: string;
  base_salary: number;
  allowances: number;
  deductions: number;
  tax: number;
  net_pay: number;
  status: PayrollStatus;
  paid_at: string | null;
  notes: string | null;
};

export const DepartmentService = {
  list: async (_orgId: string) => {
    const docs = await getDepartmentsFn();
    return docs.map((d: any) => ({
      id: d.id,
      organization_id: d.organizationId,
      name: d.name,
      description: d.description,
      manager_id: d.managerId,
      created_at: d.createdAt,
    })) as Department[];
  },
  create: async (_orgId: string, v: Partial<Department>) => {
    await createDepartmentFn({
      data: { name: v.name, description: v.description, managerId: v.manager_id },
    });
  },
  update: async (id: string, v: Partial<Department>) => {
    await updateDepartmentFn({
      data: { id, updates: { name: v.name, description: v.description, managerId: v.manager_id } },
    });
  },
  remove: async (id: string) => {
    await deleteDepartmentFn({ data: id });
  },
};

export const PositionService = {
  list: async (_orgId: string) => {
    const docs = await getPositionsFn();
    return docs.map((d: any) => ({
      id: d.id,
      organization_id: d.organizationId,
      department_id: d.departmentId,
      title: d.title,
      description: d.description,
      min_salary: d.minSalary,
      max_salary: d.maxSalary,
      created_at: d.createdAt,
    })) as Position[];
  },
  create: async (_orgId: string, v: Partial<Position>) => {
    await createPositionFn({
      data: {
        title: v.title,
        description: v.description,
        departmentId: v.department_id,
        minSalary: v.min_salary,
        maxSalary: v.max_salary,
      },
    });
  },
  update: async (id: string, v: Partial<Position>) => {
    await updatePositionFn({
      data: {
        id,
        updates: {
          title: v.title,
          description: v.description,
          departmentId: v.department_id,
          minSalary: v.min_salary,
          maxSalary: v.max_salary,
        },
      },
    });
  },
  remove: async (id: string) => {
    await deletePositionFn({ data: id });
  },
};

export const EmployeeService = {
  list: async (_orgId: string) => {
    const docs = await getEmployeesFn();
    return docs.map((d: any) => ({
      id: d.id,
      organization_id: d.organizationId,
      employee_code: d.employeeCode,
      first_name: d.firstName,
      last_name: d.lastName,
      email: d.email,
      phone: d.phone,
      avatar_url: d.avatar,
      department_id: d.departmentId,
      position_id: d.positionId,
      manager_id: d.managerId,
      hire_date: d.hireDate,
      birth_date: d.dateOfBirth,
      address: d.address,
      salary: d.salary,
      status: d.status,
      notes: d.notes,
      created_at: d.createdAt,
    })) as Employee[];
  },
  get: async (id: string) => {
    // Basic shim for `get`, fetching all and finding one.
    // In a real app we'd add `getEmployeeFn(id)`.
    const docs = await EmployeeService.list("any");
    const doc = docs.find((d) => d.id === id);
    if (!doc) throw new Error("Not found");
    return doc;
  },
  create: async (_orgId: string, v: Partial<Employee>) => {
    const result = await createEmployeeFn({
      data: {
        employeeCode: v.employee_code,
        firstName: v.first_name,
        lastName: v.last_name,
        email: v.email,
        phone: v.phone,
        avatar: v.avatar_url,
        departmentId: v.department_id,
        positionId: v.position_id,
        managerId: v.manager_id,
        hireDate: v.hire_date,
        dateOfBirth: v.birth_date,
        address: v.address,
        salary: v.salary,
        status: v.status,
        notes: v.notes,
      },
    });
    return result.id;
  },
  update: async (id: string, v: Partial<Employee>) => {
    await updateEmployeeFn({
      data: {
        id,
        updates: {
          employeeCode: v.employee_code,
          firstName: v.first_name,
          lastName: v.last_name,
          email: v.email,
          phone: v.phone,
          avatar: v.avatar_url,
          departmentId: v.department_id,
          positionId: v.position_id,
          managerId: v.manager_id,
          hireDate: v.hire_date,
          dateOfBirth: v.birth_date,
          address: v.address,
          salary: v.salary,
          status: v.status,
          notes: v.notes,
        },
      },
    });
  },
  remove: async (id: string) => {
    await deleteEmployeeFn({ data: id });
  },
};

// For Attendance, Leave, and Payroll we will stub them for now to prevent UI crashes,
// but they need full Server Functions implementation to work properly.
export const AttendanceService = {
  listWithEmployee: async (_orgId: string) => {
    const docs = await getAttendanceFn();
    return docs.map((d: any) => ({
      id: d.id,
      date: d.date,
      check_in: d.checkIn,
      check_out: d.checkOut,
      hours: d.hoursWorked,
      status: d.status,
      notes: d.notes,
      employee_id: d.employeeId,
      employees: { id: d.employeeId, first_name: "Employee", last_name: "" },
    })) as unknown as Array<
      Attendance & { employees: { id: string; first_name: string; last_name: string } }
    >;
  },
  create: async (_orgId: string, v: Partial<Attendance>) => {},
  update: async (id: string, v: Partial<Attendance>) => {},
  remove: async (id: string) => {},
};

export const LeaveService = {
  listWithEmployee: async (
    _orgId: string,
  ): Promise<
    Array<LeaveRequest & { employees: { id: string; first_name: string; last_name: string } }>
  > => {
    return [];
  },
  create: async (_orgId: string, v: Partial<LeaveRequest>) => {},
  update: async (id: string, v: Partial<LeaveRequest>) => {},
  setStatus: async (id: string, status: LeaveStatus) => {},
  remove: async (id: string) => {},
};

export const PayrollService = {
  listWithEmployee: async (
    _orgId: string,
  ): Promise<
    Array<Payroll & { employees: { id: string; first_name: string; last_name: string } }>
  > => {
    return [];
  },
  create: async (_orgId: string, v: Partial<Payroll>) => {},
  update: async (id: string, v: Partial<Payroll>) => {},
  setStatus: async (id: string, status: PayrollStatus) => {},
  remove: async (id: string) => {},
};
