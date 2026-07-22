import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import { defaultRange, fetchHrSummary, downloadCsv } from "@/lib/reports";
import { RangePicker } from "@/components/reports/RangePicker";
import { Kpi } from "@/components/reports/Kpi";
import { useI18n } from "@/lib/i18n";
import { UserSquare2, CalendarDays, Wallet, Clock } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

export const Route = createFileRoute("/_authenticated/reports/hr")({
  component: HrReport,
});

function HrReport() {
  const { t } = useI18n();
  const [range, setRange] = useState(defaultRange(3));
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data } = useQuery({
    enabled: !!org,
    queryKey: ["r-hr", org?.id, range],
    queryFn: () => fetchHrSummary(org!.id, range),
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

  const attendanceRows = useMemo(
    () =>
      Object.entries(data?.attendanceByStatus ?? {}).map(([status, count]) => ({ status, count })),
    [data],
  );
  const empRows = useMemo(
    () => Object.entries(data?.byStatus ?? {}).map(([status, count]) => ({ status, count })),
    [data],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {t("Headcount, attendance, leave, and payroll.")}
        </p>
        <RangePicker
          range={range}
          onChange={setRange}
          onExport={() =>
            downloadCsv(
              `hr_${range.from}_${range.to}`,
              [
                { metric: t("Employees"), value: data?.total ?? 0 },
                { metric: t("Leave days"), value: data?.leaveDays ?? 0 },
                { metric: t("Payroll total"), value: data?.payrollTotal ?? 0 },
                { metric: t("Payslips"), value: data?.payrollCount ?? 0 },
              ],
              ["metric", "value"],
            )
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label={t("Employees")} value={data?.total ?? 0} icon={UserSquare2} />
        <Kpi
          label={t("Leave days")}
          value={data?.leaveDays ?? 0}
          icon={CalendarDays}
          hint={`${data?.leaves?.length ?? 0} ${t("requests")}`}
        />
        <Kpi label={t("Attendance logs")} value={data?.attendance?.length ?? 0} icon={Clock} />
        <Kpi
          label={t("Payroll total")}
          value={fmt(data?.payrollTotal ?? 0)}
          icon={Wallet}
          hint={`${data?.payrollCount ?? 0} ${t("payslips")}`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="soft-card p-4">
          <h3 className="mb-3 text-sm font-semibold">{t("Employees by status")}</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={empRows}>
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
        <div className="soft-card p-4">
          <h3 className="mb-3 text-sm font-semibold">{t("Attendance by status")}</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceRows}>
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
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
