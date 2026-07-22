import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import {
  defaultRange,
  fetchOverview,
  fetchSalesTrend,
  fetchInvoiceStatusBreakdown,
  downloadCsv,
} from "@/lib/reports";
import { RangePicker } from "@/components/reports/RangePicker";
import { Kpi } from "@/components/reports/Kpi";
import { useI18n } from "@/lib/i18n";
import { Users, Receipt, Boxes, UserSquare2, Wallet, TrendingUp, AlertCircle } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Legend,
} from "recharts";

export const Route = createFileRoute("/_authenticated/reports/")({
  component: OverviewReport,
});

function OverviewReport() {
  const { t } = useI18n();
  const [range, setRange] = useState(defaultRange(6));
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });

  const { data: kpis } = useQuery({
    enabled: !!org,
    queryKey: ["report-overview", org?.id, range],
    queryFn: () => fetchOverview(org!.id, range),
  });
  const { data: trend } = useQuery({
    enabled: !!org,
    queryKey: ["report-sales-trend", org?.id, range],
    queryFn: () => fetchSalesTrend(org!.id, range),
  });
  const { data: statusBreakdown } = useQuery({
    enabled: !!org,
    queryKey: ["report-invoice-status", org?.id, range],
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

  function onExport() {
    const rows = [
      { metric: t("Customers"), value: kpis?.customers ?? 0 },
      { metric: t("Orders"), value: kpis?.orders ?? 0 },
      { metric: t("Employees"), value: kpis?.employees ?? 0 },
      { metric: t("Products"), value: kpis?.products ?? 0 },
      { metric: t("Invoiced"), value: kpis?.invoiced ?? 0 },
      { metric: t("Collected"), value: kpis?.collected ?? 0 },
      { metric: t("Outstanding"), value: kpis?.outstanding ?? 0 },
    ];
    downloadCsv(`overview_${range.from}_${range.to}`, rows, ["metric", "value"]);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {t("Cross-module KPIs and trends for the selected period.")}
        </p>
        <RangePicker range={range} onChange={setRange} onExport={onExport} />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label={t("Customers")} value={kpis?.customers ?? 0} icon={Users} />
        <Kpi label={t("Orders")} value={kpis?.orders ?? 0} icon={Receipt} hint={t("in period")} />
        <Kpi label={t("Employees")} value={kpis?.employees ?? 0} icon={UserSquare2} />
        <Kpi label={t("Products")} value={kpis?.products ?? 0} icon={Boxes} />
        <Kpi
          label={t("Invoiced")}
          value={fmt(kpis?.invoiced ?? 0)}
          icon={TrendingUp}
          hint={`${kpis?.invoiceCount ?? 0} ${t("invoices")}`}
        />
        <Kpi
          label={t("Collected")}
          value={fmt(kpis?.collected ?? 0)}
          icon={Wallet}
          hint={`${kpis?.paymentCount ?? 0} ${t("payments")}`}
        />
        <Kpi label={t("Outstanding")} value={fmt(kpis?.outstanding ?? 0)} icon={AlertCircle} />
        <Kpi
          label={t("Collection rate")}
          value={
            kpis && kpis.invoiced > 0
              ? `${Math.round((kpis.collected / kpis.invoiced) * 100)}%`
              : "—"
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="soft-card p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">{t("Invoiced vs collected")}</h3>
            <span className="text-xs text-muted-foreground">{t("Monthly")}</span>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend ?? []}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--foreground))" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="hsl(var(--foreground))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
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
                <Area
                  type="monotone"
                  name={t("Invoiced")}
                  dataKey="invoiced"
                  stroke="hsl(var(--foreground))"
                  fill="url(#g1)"
                />
                <Area
                  type="monotone"
                  name={t("Collected")}
                  dataKey="collected"
                  stroke="hsl(var(--primary))"
                  fill="url(#g2)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="soft-card p-4">
          <h3 className="mb-3 text-sm font-semibold">{t("Invoices by status")}</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusBreakdown ?? []}>
                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="status"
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
                <Bar dataKey="count" fill="hsl(var(--foreground))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
