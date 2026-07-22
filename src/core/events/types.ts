// ─── Nexus ERP Event Types ────────────────────────────────────────────────────
// All events that flow through the Event Bus

export type NexusEventMap = {
  // ── Authentication & Users
  "user.registered": { userId: string; email: string; orgId?: string };
  "user.login": { userId: string; orgId: string; ip?: string };

  // ── Organizations
  "org.created": { orgId: string; ownerId: string; name: string };
  "org.updated": { orgId: string; changes: Record<string, unknown> };

  // ── CRM
  "customer.created": { orgId: string; customerId: string; createdBy: string };
  "customer.updated": { orgId: string; customerId: string; changes: Record<string, unknown> };
  "opportunity.won": { orgId: string; opportunityId: string; value: number; customerId: string };
  "opportunity.lost": { orgId: string; opportunityId: string; customerId: string };

  // ── Sales
  "quotation.sent": { orgId: string; quotationId: string; customerId?: string };
  "quotation.accepted": { orgId: string; quotationId: string; customerId?: string };
  "order.confirmed": { orgId: string; orderId: string; total: number };
  "invoice.created": {
    orgId: string;
    invoiceId: string;
    customerId?: string;
    total: number;
    createdBy: string;
  };
  "invoice.sent": { orgId: string; invoiceId: string; customerId?: string };
  "invoice.paid": {
    orgId: string;
    invoiceId: string;
    paymentId: string;
    amount: number;
    customerId?: string;
  };
  "invoice.overdue": { orgId: string; invoiceId: string; daysOverdue: number };
  "payment.received": {
    orgId: string;
    paymentId: string;
    invoiceId: string;
    amount: number;
    method: string;
  };

  // ── Purchasing
  "po.created": { orgId: string; poId: string; vendorId?: string; total: number };
  "po.received": { orgId: string; poId: string; warehouseId?: string };
  "bill.created": { orgId: string; billId: string; vendorId?: string; total: number };
  "bill.paid": { orgId: string; billId: string; vendorPaymentId: string; amount: number };

  // ── Inventory
  "stock.adjusted": {
    orgId: string;
    productId: string;
    warehouseId: string;
    delta: number;
    reason: string;
  };
  "stock.moved": {
    orgId: string;
    movementId: string;
    productId: string;
    warehouseId: string;
    type: string;
    quantity: number;
    delta: number;
    quantityBefore: number;
    quantityAfter: number;
    referenceType: string | null;
    referenceId: string | null;
  };
  "stock.low": {
    orgId: string;
    productId: string;
    warehouseId: string;
    quantity: number;
    threshold: number;
  };
  "stock.transferred": {
    orgId: string;
    productId: string;
    fromWarehouse: string;
    toWarehouse: string;
    qty: number;
  };
  "stock.reserved": {
    orgId: string;
    productId: string;
    warehouseId: string;
    quantity: number;
    referenceType: string;
    referenceId: string;
  };
  "stock.reservation_released": {
    orgId: string;
    reservationId: string;
    productId: string;
    warehouseId: string;
    quantity: number;
  };
  "stock.reservation_fulfilled": {
    orgId: string;
    reservationId: string;
    productId: string;
    warehouseId: string;
    quantity: number;
  };
  "stock.reorder_triggered": {
    orgId: string;
    productId: string;
    warehouseId: string;
    currentQty: number;
    minQty: number;
    reorderQty: number;
    preferredSupplierId: string | null;
  };
  "transfer.requested": { orgId: string; transferId: string };
  "transfer.approved": { orgId: string; transferId: string };
  "transfer.shipped": { orgId: string; transferId: string };
  "transfer.received": { orgId: string; transferId: string };
  "transfer.cancelled": { orgId: string; transferId: string };

  // ── HR
  "employee.hired": { orgId: string; employeeId: string; departmentId?: string };
  "employee.terminated": { orgId: string; employeeId: string };
  "leave.requested": { orgId: string; leaveId: string; employeeId: string };
  "leave.approved": { orgId: string; leaveId: string; employeeId: string; approverId: string };
  "leave.rejected": { orgId: string; leaveId: string; employeeId: string; reason?: string };
  "payroll.processed": { orgId: string; payrollIds: string[]; period: string; totalNet: number };
  "payroll.paid": { orgId: string; payrollId: string; employeeId: string; netPay: number };

  // ── Accounting
  "journal.posted": { orgId: string; entryId: string; totalDebit: number; postedBy: string };
  "journal.voided": { orgId: string; entryId: string; voidedBy: string };

  // ── Notifications
  "notification.send": {
    orgId: string;
    userId: string;
    channel: "in_app" | "email" | "sms" | "whatsapp";
    title: string;
    body: string;
    data?: Record<string, unknown>;
  };
};

export type NexusEventName = keyof NexusEventMap;
export type NexusEventPayload<T extends NexusEventName> = NexusEventMap[T];
