// ─── Full Permission Matrix for Nexus ERP ────────────────────────────────────
// Defines which roles have which permissions per resource

export type AppRole =
  | "owner"
  | "super_admin"
  | "admin"
  | "manager"
  | "hr"
  | "sales"
  | "accountant"
  | "inventory"
  | "employee";

export type PermissionAction =
  | "create"
  | "read"
  | "update"
  | "delete"
  | "approve"
  | "reject"
  | "export"
  | "print"
  | "cancel"
  | "refund"
  | "post" // for journal entries
  | "void" // for journal entries
  | "pay" // mark as paid
  | "invite"; // invite users

export type Resource =
  | "organization"
  | "branch"
  | "user"
  | "role"
  | "customer"
  | "contact"
  | "opportunity"
  | "activity"
  | "product"
  | "category"
  | "supplier"
  | "warehouse"
  | "stock"
  | "quotation"
  | "order"
  | "invoice"
  | "payment"
  | "vendor"
  | "purchase_order"
  | "bill"
  | "employee"
  | "department"
  | "position"
  | "attendance"
  | "leave_request"
  | "payroll"
  | "contract"
  | "account"
  | "journal_entry"
  | "budget"
  | "report"
  | "settings"
  | "audit_log";

// ─── Role → Resource → Actions ───────────────────────────────────────────────
// Using a permissions map: role -> resource -> allowed actions
// Special: "owner" and "super_admin" get everything

const ALL: PermissionAction[] = [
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
const READ_ONLY: PermissionAction[] = ["read"];
const CRUD: PermissionAction[] = ["create", "read", "update", "delete"];
const CRUD_EXPORT: PermissionAction[] = ["create", "read", "update", "delete", "export", "print"];

export type PermissionMatrix = Partial<Record<Resource, PermissionAction[]>>;

export const ROLE_PERMISSIONS: Record<AppRole, PermissionMatrix | "ALL"> = {
  owner: "ALL",
  super_admin: "ALL",

  admin: {
    organization: ["read", "update"],
    branch: CRUD,
    user: ["read", "update", "invite"],
    role: ["read", "update"],
    customer: ALL,
    contact: ALL,
    opportunity: ALL,
    activity: ALL,
    product: ALL,
    category: ALL,
    supplier: ALL,
    warehouse: ALL,
    stock: ALL,
    quotation: ALL,
    order: ALL,
    invoice: ALL,
    payment: ALL,
    vendor: ALL,
    purchase_order: ALL,
    bill: ALL,
    employee: ALL,
    department: ALL,
    position: ALL,
    attendance: ALL,
    leave_request: ALL,
    payroll: ALL,
    contract: ALL,
    account: ALL,
    journal_entry: ALL,
    budget: ALL,
    report: ALL,
    settings: ALL,
    audit_log: ["read", "export"],
  },

  manager: {
    customer: CRUD_EXPORT,
    contact: CRUD,
    opportunity: CRUD_EXPORT,
    activity: CRUD,
    product: ["read", "export"],
    warehouse: READ_ONLY,
    stock: ["read", "export"],
    quotation: [...CRUD_EXPORT, "approve", "print"],
    order: [...CRUD_EXPORT, "approve", "cancel"],
    invoice: [...CRUD_EXPORT, "approve", "cancel", "print"],
    payment: ["read", "export"],
    vendor: READ_ONLY,
    purchase_order: ["read", "approve", "export"],
    bill: ["read", "approve", "export"],
    employee: ["read", "export"],
    department: ["read"],
    attendance: ["read", "update", "export"],
    leave_request: ["read", "approve", "reject"],
    payroll: ["read", "approve", "export"],
    report: ["read", "export"],
    audit_log: ["read"],
    account: READ_ONLY,
    journal_entry: READ_ONLY,
  },

  sales: {
    customer: CRUD_EXPORT,
    contact: CRUD,
    opportunity: CRUD_EXPORT,
    activity: CRUD,
    product: ["read"],
    stock: ["read"],
    quotation: [...CRUD_EXPORT, "print"],
    order: [...CRUD, "print"],
    invoice: ["create", "read", "update", "print", "export"],
    payment: ["read", "create"],
    report: ["read"],
  },

  inventory: {
    product: CRUD_EXPORT,
    category: CRUD,
    supplier: CRUD,
    warehouse: CRUD,
    stock: CRUD_EXPORT,
    purchase_order: ["read", "update", "export"],
    vendor: ["read", "export"],
    report: ["read"],
  },

  accountant: {
    account: ALL,
    journal_entry: [...ALL],
    budget: CRUD,
    invoice: ["read", "update", "export", "print"],
    payment: CRUD_EXPORT,
    bill: ["read", "update", "pay", "export"],
    report: ["read", "export"],
    audit_log: ["read"],
    customer: ["read"],
    vendor: ["read"],
    employee: ["read"],
    payroll: ["read", "post", "export"],
  },

  hr: {
    employee: CRUD_EXPORT,
    department: CRUD,
    position: CRUD,
    attendance: CRUD_EXPORT,
    leave_request: [...CRUD, "approve", "reject"],
    payroll: [...CRUD, "approve", "pay", "export", "print"],
    contract: CRUD,
    report: ["read"],
  },

  employee: {
    customer: READ_ONLY,
    product: READ_ONLY,
    activity: ["create", "read"],
    leave_request: ["create", "read"],
    attendance: ["read"],
    payroll: ["read"],
  },
};

export const ALL_ROLES: AppRole[] = [
  "owner",
  "super_admin",
  "admin",
  "manager",
  "hr",
  "sales",
  "accountant",
  "inventory",
  "employee",
];

export const ROLE_LABELS: Record<AppRole, string> = {
  owner: "Owner",
  super_admin: "Super Admin",
  admin: "Administrator",
  manager: "Manager",
  hr: "HR",
  sales: "Sales",
  accountant: "Accountant",
  inventory: "Inventory",
  employee: "Employee",
};
