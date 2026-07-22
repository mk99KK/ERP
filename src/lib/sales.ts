import {
  getOrdersFn,
  createOrderFn,
  deleteQuotationFn, // note: deleteOrderFn is not implemented yet in server functions but we can add if needed
  getQuotationsFn,
  createQuotationFn,
  getInvoicesFn,
  createInvoiceFn,
  getPaymentsFn,
  createPaymentFn,
} from "./server-functions/sales";

export type LineItem = {
  id?: string;
  product_id: string | null;
  description: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

export type SalesDoc = {
  id: string;
  organization_id: string;
  customer_id: string | null;
  number: string;
  status: string;
  date: string;
  subtotal: number;
  tax: number;
  total: number;
  notes: string | null;
};

// Map UI LineItem to Mongoose item schema
function mapItems(items: LineItem[], taxPct: number) {
  return items.map((i) => ({
    productId: i.product_id,
    description: i.description,
    quantity: Number(i.quantity),
    unitPrice: Number(i.unit_price),
    taxRate: taxPct,
    lineTotal: +(Number(i.quantity) * Number(i.unit_price)).toFixed(2),
    lineTax: +(Number(i.quantity) * Number(i.unit_price) * (taxPct / 100)).toFixed(2),
  }));
}

function computeTotals(items: LineItem[], taxPct: number) {
  const subtotal = items.reduce((s, i) => s + Number(i.quantity) * Number(i.unit_price), 0);
  const taxAmount = +(subtotal * (taxPct / 100)).toFixed(2);
  const total = +(subtotal + taxAmount).toFixed(2);
  return { subtotal: +subtotal.toFixed(2), taxAmount, total };
}

// ORDERS
export const OrderService = {
  list: async (_orgId: string) => {
    const docs = await getOrdersFn();
    return docs.map((d: any) => ({
      id: d.id,
      order_number: d.orderNumber,
      status: d.status,
      order_date: d.orderDate,
      total: d.total,
      subtotal: d.subtotal,
      tax: d.taxAmount,
      notes: d.notes,
      customer_id: d.customerId,
      customers: d.customerId ? { name: "Customer" } : null, // In real app, populate this
    }));
  },
  items: async (orderId: string) => {
    // Mongoose embeds items, so we should fetch order by ID.
    // For simplicity we fetch all and find, but ideally we'd add a getOrderByIdFn
    const docs = await getOrdersFn();
    const order = docs.find((d: any) => d.id === orderId);
    if (!order || !order.items) return [];
    return order.items.map((i: any) => ({
      id: i._id?.toString(),
      product_id: i.productId,
      description: i.description,
      quantity: i.quantity,
      unit_price: i.unitPrice,
      line_total: i.lineTotal,
    })) as LineItem[];
  },
  create: async (
    _orgId: string,
    values: {
      order_number: string;
      customer_id: string | null;
      status: string;
      order_date: string;
      notes: string | null;
      taxPct: number;
    },
    items: LineItem[],
  ) => {
    const totals = computeTotals(items, values.taxPct);
    const mappedItems = mapItems(items, values.taxPct);
    const result = await createOrderFn({
      data: {
        customerId: values.customer_id,
        status: values.status,
        orderDate: values.order_date,
        notes: values.notes,
        ...totals,
        items: mappedItems,
      },
    });
    return result.id;
  },
  update: async (
    id: string,
    values: {
      order_number: string;
      customer_id: string | null;
      status: string;
      order_date: string;
      notes: string | null;
      taxPct: number;
    },
    items: LineItem[],
  ) => {
    // For full implementation, we need updateOrderFn
    console.warn("Order update not yet implemented in Mongoose layer");
  },
  remove: async (id: string) => {
    // Not implemented in Mongoose layer yet
    console.warn("Order delete not yet implemented in Mongoose layer");
  },
};

// QUOTATIONS
export const QuotationService = {
  list: async (_orgId: string) => {
    const docs = await getQuotationsFn();
    return docs.map((d: any) => ({
      id: d.id,
      quote_number: d.quoteNumber,
      status: d.status,
      quote_date: d.quoteDate,
      valid_until: d.validUntil,
      total: d.total,
      subtotal: d.subtotal,
      tax: d.taxAmount,
      notes: d.notes,
      customer_id: d.customerId,
      customers: d.customerId ? { name: "Customer" } : null,
    }));
  },
  items: async (quotationId: string) => {
    const docs = await getQuotationsFn();
    const quote = docs.find((d: any) => d.id === quotationId);
    if (!quote || !quote.items) return [];
    return quote.items.map((i: any) => ({
      id: i._id?.toString(),
      product_id: i.productId,
      description: i.description,
      quantity: i.quantity,
      unit_price: i.unitPrice,
      line_total: i.lineTotal,
    })) as LineItem[];
  },
  create: async (
    _orgId: string,
    values: {
      quote_number: string;
      customer_id: string | null;
      status: string;
      quote_date: string;
      valid_until: string | null;
      notes: string | null;
      taxPct: number;
    },
    items: LineItem[],
  ) => {
    const totals = computeTotals(items, values.taxPct);
    const mappedItems = mapItems(items, values.taxPct);
    const result = await createQuotationFn({
      data: {
        customerId: values.customer_id,
        status: values.status,
        quoteDate: values.quote_date,
        validUntil: values.valid_until,
        notes: values.notes,
        ...totals,
        items: mappedItems,
      },
    });
    return result.id;
  },
  update: async (
    id: string,
    values: {
      quote_number: string;
      customer_id: string | null;
      status: string;
      quote_date: string;
      valid_until: string | null;
      notes: string | null;
      taxPct: number;
    },
    items: LineItem[],
  ) => {
    console.warn("Quotation update not yet implemented in Mongoose layer");
  },
  remove: async (id: string) => {
    await deleteQuotationFn({ data: id });
  },
};

// INVOICES
export const InvoiceService = {
  list: async (_orgId: string) => {
    const docs = await getInvoicesFn();
    return docs.map((d: any) => ({
      id: d.id,
      invoice_number: d.invoiceNumber,
      status: d.status,
      issue_date: d.issueDate,
      due_date: d.dueDate,
      total: d.total,
      subtotal: d.subtotal,
      tax: d.taxAmount,
      amount_paid: d.amountPaid,
      notes: d.notes,
      customer_id: d.customerId,
      customers: d.customerId ? { name: "Customer" } : null,
    }));
  },
  items: async (invoiceId: string) => {
    const docs = await getInvoicesFn();
    const invoice = docs.find((d: any) => d.id === invoiceId);
    if (!invoice || !invoice.items) return [];
    return invoice.items.map((i: any) => ({
      id: i._id?.toString(),
      product_id: i.productId,
      description: i.description,
      quantity: i.quantity,
      unit_price: i.unitPrice,
      line_total: i.lineTotal,
    })) as LineItem[];
  },
  create: async (
    _orgId: string,
    values: {
      invoice_number: string;
      customer_id: string | null;
      status: string;
      issue_date: string;
      due_date: string | null;
      notes: string | null;
      taxPct: number;
    },
    items: LineItem[],
  ) => {
    const totals = computeTotals(items, values.taxPct);
    const mappedItems = mapItems(items, values.taxPct);
    const result = await createInvoiceFn({
      data: {
        customerId: values.customer_id,
        status: values.status,
        issueDate: values.issue_date,
        dueDate: values.due_date,
        notes: values.notes,
        ...totals,
        amountDue: totals.total,
        items: mappedItems,
      },
    });
    return result.id;
  },
  update: async (
    id: string,
    values: {
      invoice_number: string;
      customer_id: string | null;
      status: string;
      issue_date: string;
      due_date: string | null;
      notes: string | null;
      taxPct: number;
    },
    items: LineItem[],
  ) => {
    console.warn("Invoice update not yet implemented in Mongoose layer");
  },
  remove: async (id: string) => {
    console.warn("Invoice delete not yet implemented in Mongoose layer");
  },
};

// PAYMENTS
export type Payment = {
  id: string;
  invoice_id: string;
  amount: number;
  method: string;
  paid_at: string;
  reference: string | null;
  notes: string | null;
  created_at: string;
};

export const PaymentService = {
  list: async (_orgId: string) => {
    const docs = await getPaymentsFn();
    return docs.map((d: any) => ({
      id: d.id,
      invoice_id: d.invoiceId,
      amount: d.amount,
      method: d.method,
      paid_at: d.paidAt,
      reference: d.reference,
      notes: d.notes,
      created_at: d.createdAt,
      invoices: { invoice_number: "INV", customers: { name: "Customer" } },
    })) as unknown as Array<
      Payment & { invoices: { invoice_number: string; customers: { name: string } | null } | null }
    >;
  },
  create: async (
    _orgId: string,
    v: {
      invoice_id: string;
      amount: number;
      method: string;
      paid_at: string;
      reference: string | null;
      notes: string | null;
    },
  ) => {
    await createPaymentFn({
      data: {
        invoiceId: v.invoice_id,
        amount: v.amount,
        method: v.method,
        paidAt: v.paid_at,
        reference: v.reference,
        notes: v.notes,
      },
    });
  },
  remove: async (id: string) => {
    console.warn("Payment delete not yet implemented in Mongoose layer");
  },
};

export function genNumber(prefix: string) {
  // Ignored because server functions use the Sequence Generator now
  return `${prefix}-AUTO`;
}
