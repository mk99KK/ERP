import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import {
  defaultRange,
  fetchSalesTrend,
  fetchTopCustomers,
  fetchInvoiceStatusBreakdown,
  downloadCsv,
} from "@/lib/reports";
import { RangePicker } from "@/components/reports/RangePicker";
import { useI18n } from "@/lib/i18n";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";

export const Route = createFileRoute("/_authenticated/reports/sales")({
  component: SalesReport,
});

function SalesReport() {
  const { t } = useI18n();
  const [range, setRange] = useState(defaultRange(6));
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });

  const { data: trend } = useQuery({
    enabled: !!org,
    queryKey: ["r-sales-trend", org?.id, range],
    queryFn: () => fetchSalesTrend(org!.id, range),
  });
  const { data: top } = useQuery({
    enabled: !!org,
    queryKey: ["r-top-customers", org?.id, range],
    queryFn: () => fetchTopCustomers(org!.id, range, 10),
  });
  const { data: breakdown } = useQuery({
    enabled: !!org,
    queryKey: ["r-inv-status", org?.id, range],
    queryFn: () => fetchInvoiceStatusBreakdown(org!.id, range),
  });

  const fmt = useMemo(
    () => (n: number) =>
      new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(n),
    [],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-muted-foreground">{t("Revenue trends and top customers.")}</p>
        <RangePicker
          range={range}
          onChange={setRange}
          onExport={() => downloadCsv(`sales_${range.from}_${range.to}`, trend ?? [])}
        />
      </div>

      <div className="soft-card p-4">
        <h3 className="mb-3 text-sm font-semibold">{t("Monthly revenue")}</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend ?? []}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11 }}
                stroke="hsl(var(--muted-foreground))"
              />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--background))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="invoiced"
                name={t("Invoiced")}
                stroke="hsl(var(--foreground))"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="collected"
                name={t("Collected")}
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="soft-card overflow-hidden">
          <div className="border-b border-border p-4">
            <h3 className="text-sm font-semibold">{t("Top customers")}</h3>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-3 text-start">{t("Customer")}</th>
                <th className="p-3 text-end">{t("Total")}</th>
              </tr>
            </thead>
            <tbody>
              {(top ?? []).length === 0 ? (
                <tr>
                  <td className="p-6 text-center text-muted-foreground" colSpan={2}>
                    {t("No results")}
                  </td>
                </tr>
              ) : (
                (top ?? []).map((r, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="p-3">{r.name}</td>
                    <td className="p-3 text-end tabular-nums">{fmt(r.total)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="soft-card overflow-hidden">
          <div className="border-b border-border p-4">
            <h3 className="text-sm font-semibold">{t("Invoices by status")}</h3>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-3 text-start">{t("Status")}</th>
                <th className="p-3 text-end">{t("Count")}</th>
                <th className="p-3 text-end">{t("Total")}</th>
              </tr>
            </thead>
            <tbody>
              {(breakdown ?? []).length === 0 ? (
                <tr>
                  <td className="p-6 text-center text-muted-foreground" colSpan={3}>
                    {t("No results")}
                  </td>
                </tr>
              ) : (
                (breakdown ?? []).map((r) => (
                  <tr key={r.status} className="border-t border-border">
                    <td className="p-3 capitalize">{r.status}</td>
                    <td className="p-3 text-end tabular-nums">{r.count}</td>
                    <td className="p-3 text-end tabular-nums">{fmt(r.total)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
