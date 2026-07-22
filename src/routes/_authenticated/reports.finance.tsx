import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import { fetchTrialBalance, downloadCsv } from "@/lib/reports";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/reports/finance")({
  component: FinanceReport,
});

function FinanceReport() {
  const { t } = useI18n();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: rows } = useQuery({
    enabled: !!org,
    queryKey: ["r-tb", org?.id],
    queryFn: () => fetchTrialBalance(org!.id),
  });

  const fmt = useMemo(
    () => (n: number) =>
      new Intl.NumberFormat(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(n),
    [],
  );

  const totals = useMemo(() => {
    const d = (rows ?? []).reduce((s, r) => s + r.debit, 0);
    const c = (rows ?? []).reduce((s, r) => s + r.credit, 0);
    return { d, c };
  }, [rows]);

  const byType = useMemo(() => {
    const m: Record<string, number> = {};
    for (const r of rows ?? []) m[r.type] = (m[r.type] ?? 0) + r.balance;
    return m;
  }, [rows]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {t("Trial balance and account totals from posted journal entries.")}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            downloadCsv("trial_balance", rows ?? [], [
              "code",
              "name",
              "type",
              "debit",
              "credit",
              "balance",
            ])
          }
          className="h-9"
        >
          <Download className="me-1.5 size-4" /> {t("Export CSV")}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {(["asset", "liability", "equity", "revenue", "expense"] as const).map((k) => (
          <div key={k} className="soft-card p-4">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">
              {t((k.charAt(0).toUpperCase() + k.slice(1)) as "Asset")}
            </div>
            <div className="mt-2 font-display text-xl font-semibold tabular-nums">
              {fmt(byType[k] ?? 0)}
            </div>
          </div>
        ))}
      </div>

      <div className="soft-card overflow-hidden">
        <div className="border-b border-border p-4">
          <h3 className="text-sm font-semibold">{t("Trial balance")}</h3>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-3 text-start">{t("Code")}</th>
              <th className="p-3 text-start">{t("Account")}</th>
              <th className="p-3 text-start">{t("Type")}</th>
              <th className="p-3 text-end">{t("Debit")}</th>
              <th className="p-3 text-end">{t("Credit")}</th>
              <th className="p-3 text-end">{t("Balance")}</th>
            </tr>
          </thead>
          <tbody>
            {(rows ?? []).length === 0 ? (
              <tr>
                <td className="p-6 text-center text-muted-foreground" colSpan={6}>
                  {t("Post a journal entry to see the trial balance.")}
                </td>
              </tr>
            ) : (
              (rows ?? []).map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="p-3 tabular-nums">{r.code}</td>
                  <td className="p-3">{r.name}</td>
                  <td className="p-3 capitalize text-muted-foreground">{r.type}</td>
                  <td className="p-3 text-end tabular-nums">{fmt(r.debit)}</td>
                  <td className="p-3 text-end tabular-nums">{fmt(r.credit)}</td>
                  <td className="p-3 text-end tabular-nums font-medium">{fmt(r.balance)}</td>
                </tr>
              ))
            )}
          </tbody>
          {(rows ?? []).length > 0 && (
            <tfoot>
              <tr className="border-t border-border bg-surface font-medium">
                <td className="p-3" colSpan={3}>
                  {t("Totals")}
                </td>
                <td className="p-3 text-end tabular-nums">{fmt(totals.d)}</td>
                <td className="p-3 text-end tabular-nums">{fmt(totals.c)}</td>
                <td className="p-3 text-end tabular-nums">
                  {Math.abs(totals.d - totals.c) < 0.005
                    ? t("Balanced")
                    : `${t("Off by")} ${fmt(totals.d - totals.c)}`}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
