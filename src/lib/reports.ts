import { supabase } from "@/integrations/supabase/client";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = supabase as any;

export type Range = { from: string; to: string };

export function defaultRange(months = 6): Range {
  const to = new Date();
  const from = new Date();
  from.setMonth(from.getMonth() - (months - 1));
  from.setDate(1);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

export function monthKey(d: string | Date) {
  const dt = typeof d === "string" ? new Date(d) : d;
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleString(undefined, { month: "short", year: "2-digit" });
}

export function monthsBetween(range: Range): string[] {
  const out: string[] = [];
  const from = new Date(range.from);
  const to = new Date(range.to);
  const cur = new Date(from.getFullYear(), from.getMonth(), 1);
  const end = new Date(to.getFullYear(), to.getMonth(), 1);
  while (cur <= end) {
    out.push(monthKey(cur));
    cur.setMonth(cur.getMonth() + 1);
  }
  return out;
}

export async function fetchOverview(orgId: string, range: Range) {
  const [
    { count: customers },
    { count: orders },
    { data: invoices },
    { data: payments },
    { count: employees },
    { count: products },
  ] = await Promise.all([
    sb.from("customers").select("*", { count: "exact", head: true }).eq("organization_id", orgId),
    sb
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("organization_id", orgId)
      .gte("order_date", range.from)
      .lte("order_date", range.to),
    sb
      .from("invoices")
      .select("id,total,amount_paid,status,issue_date")
      .eq("organization_id", orgId)
      .gte("issue_date", range.from)
      .lte("issue_date", range.to),
    sb
      .from("payments")
      .select("id,amount,paid_at")
      .eq("organization_id", orgId)
      .gte("paid_at", range.from)
      .lte("paid_at", range.to),
    sb.from("employees").select("*", { count: "exact", head: true }).eq("organization_id", orgId),
    sb.from("products").select("*", { count: "exact", head: true }).eq("organization_id", orgId),
  ]);

  const invoiced = (invoices ?? []).reduce(
    (s: number, r: { total: number | null }) => s + Number(r.total ?? 0),
    0,
  );
  const collected = (payments ?? []).reduce(
    (s: number, r: { amount: number | null }) => s + Number(r.amount ?? 0),
    0,
  );
  const outstanding = (invoices ?? []).reduce(
    (s: number, r: { total: number | null; amount_paid: number | null }) =>
      s + Math.max(0, Number(r.total ?? 0) - Number(r.amount_paid ?? 0)),
    0,
  );

  return {
    customers: customers ?? 0,
    orders: orders ?? 0,
    employees: employees ?? 0,
    products: products ?? 0,
    invoiced,
    collected,
    outstanding,
    invoiceCount: (invoices ?? []).length,
    paymentCount: (payments ?? []).length,
  };
}

export async function fetchSalesTrend(orgId: string, range: Range) {
  const [{ data: invoices }, { data: payments }] = await Promise.all([
    sb
      .from("invoices")
      .select("total,issue_date")
      .eq("organization_id", orgId)
      .gte("issue_date", range.from)
      .lte("issue_date", range.to),
    sb
      .from("payments")
      .select("amount,paid_at")
      .eq("organization_id", orgId)
      .gte("paid_at", range.from)
      .lte("paid_at", range.to),
  ]);
  const months = monthsBetween(range);
  const map = new Map(months.map((m) => [m, { month: m, invoiced: 0, collected: 0 }]));
  for (const r of invoices ?? []) {
    const k = monthKey(r.issue_date);
    const row = map.get(k);
    if (row) row.invoiced += Number(r.total ?? 0);
  }
  for (const r of payments ?? []) {
    const k = monthKey(r.paid_at);
    const row = map.get(k);
    if (row) row.collected += Number(r.amount ?? 0);
  }
  return Array.from(map.values()).map((r) => ({ ...r, label: monthLabel(r.month) }));
}

export async function fetchInvoiceStatusBreakdown(orgId: string, range: Range) {
  const { data } = await sb
    .from("invoices")
    .select("status,total,amount_paid")
    .eq("organization_id", orgId)
    .gte("issue_date", range.from)
    .lte("issue_date", range.to);
  const buckets: Record<string, { status: string; count: number; total: number }> = {};
  for (const r of data ?? []) {
    const key = r.status || "draft";
    buckets[key] ??= { status: key, count: 0, total: 0 };
    buckets[key].count += 1;
    buckets[key].total += Number(r.total ?? 0);
  }
  return Object.values(buckets);
}

export async function fetchTopCustomers(orgId: string, range: Range, limit = 5) {
  const { data } = await sb
    .from("invoices")
    .select("total, customer_id, customers(name, company)")
    .eq("organization_id", orgId)
    .gte("issue_date", range.from)
    .lte("issue_date", range.to);
  const agg = new Map<string, { name: string; total: number }>();
  for (const r of data ?? []) {
    if (!r.customer_id) continue;
    const name = r.customers?.name || r.customers?.company || "—";
    const cur = agg.get(r.customer_id) ?? { name, total: 0 };
    cur.total += Number(r.total ?? 0);
    agg.set(r.customer_id, cur);
  }
  return Array.from(agg.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

export async function fetchLowStock(orgId: string, threshold = 10) {
  const { data } = await sb
    .from("stock")
    .select("quantity, products!inner(id, name, sku, organization_id), warehouses(name)")
    .eq("products.organization_id", orgId)
    .lte("quantity", threshold)
    .order("quantity", { ascending: true })
    .limit(20);
  return (data ?? []) as Array<{
    quantity: number;
    products: { id: string; name: string; sku: string | null };
    warehouses: { name: string } | null;
  }>;
}

export async function fetchHrSummary(orgId: string, range: Range) {
  const [{ data: employees }, { data: leaves }, { data: attendance }, { data: payroll }] =
    await Promise.all([
      sb.from("employees").select("id,status").eq("organization_id", orgId),
      sb
        .from("leave_requests")
        .select("id,status,days,start_date")
        .eq("organization_id", orgId)
        .gte("start_date", range.from)
        .lte("start_date", range.to),
      sb
        .from("attendance")
        .select("id,status,work_date")
        .eq("organization_id", orgId)
        .gte("work_date", range.from)
        .lte("work_date", range.to),
      sb
        .from("payroll")
        .select("id,net_pay,status,period_start")
        .eq("organization_id", orgId)
        .gte("period_start", range.from)
        .lte("period_start", range.to),
    ]);
  const byStatus = (rows: Array<{ status: string | null }>) => {
    const m: Record<string, number> = {};
    for (const r of rows ?? []) m[r.status ?? "—"] = (m[r.status ?? "—"] ?? 0) + 1;
    return m;
  };
  const payrollTotal = (payroll ?? []).reduce(
    (s: number, r: { net_pay: number | null }) => s + Number(r.net_pay ?? 0),
    0,
  );
  return {
    total: (employees ?? []).length,
    byStatus: byStatus(employees ?? []),
    leaves: leaves ?? [],
    leaveDays: (leaves ?? []).reduce(
      (s: number, r: { days: number | null }) => s + Number(r.days ?? 0),
      0,
    ),
    attendance: attendance ?? [],
    attendanceByStatus: byStatus(attendance ?? []),
    payrollTotal,
    payrollCount: (payroll ?? []).length,
  };
}

export type TrialRow = {
  id: string;
  code: string;
  name: string;
  type: string;
  debit: number;
  credit: number;
  balance: number;
};

export async function fetchTrialBalance(orgId: string): Promise<TrialRow[]> {
  const [{ data: accounts }, { data: lines }] = await Promise.all([
    sb.from("accounts").select("id,code,name,type").eq("organization_id", orgId).order("code"),
    sb
      .from("journal_lines")
      .select("account_id, debit, credit, journal_entries!inner(status, organization_id)")
      .eq("journal_entries.organization_id", orgId)
      .eq("journal_entries.status", "posted"),
  ]);
  const agg = new Map<string, { debit: number; credit: number }>();
  for (const l of (lines ?? []) as Array<{
    account_id: string;
    debit: number | null;
    credit: number | null;
  }>) {
    const cur = agg.get(l.account_id) ?? { debit: 0, credit: 0 };
    cur.debit += Number(l.debit ?? 0);
    cur.credit += Number(l.credit ?? 0);
    agg.set(l.account_id, cur);
  }
  return ((accounts ?? []) as Array<{ id: string; code: string; name: string; type: string }>).map(
    (a) => {
      const v = agg.get(a.id) ?? { debit: 0, credit: 0 };
      return { ...a, debit: v.debit, credit: v.credit, balance: v.debit - v.credit };
    },
  );
}

// CSV export
export function toCsv(rows: Array<Record<string, unknown>>, headers?: string[]): string {
  if (!rows.length) return "";
  const cols = headers ?? Object.keys(rows[0]);
  const esc = (v: unknown) => {
    if (v === null || v === undefined) return "";
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = cols.join(",");
  const body = rows.map((r) => cols.map((c) => esc(r[c])).join(",")).join("\n");
  return `${head}\n${body}`;
}

export function downloadCsv(
  filename: string,
  rows: Array<Record<string, unknown>>,
  headers?: string[],
) {
  const csv = toCsv(rows, headers);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
