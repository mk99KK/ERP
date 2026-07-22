import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import {
  AccountService,
  JournalService,
  ACCOUNT_TYPE_NORMAL,
  ACCOUNT_TYPE_LABEL,
  type AccountType,
} from "@/lib/accounting";
import { Input } from "@/components/ui/input";
import { Scale } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/accounting/trial-balance")({
  component: TrialBalancePage,
});

const TYPE_ORDER: AccountType[] = [
  "asset",
  "liability",
  "equity",
  "revenue",
  "expense",
  "cost_of_goods",
];

const typeGroupStyle: Record<AccountType, string> = {
  asset: "text-emerald-700",
  liability: "text-rose-700",
  equity: "text-violet-700",
  revenue: "text-sky-700",
  expense: "text-amber-700",
  cost_of_goods: "text-orange-700",
};

function fmt(n: number) {
  return n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function TrialBalancePage() {
  const { t } = useI18n();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });

  const [asOf, setAsOf] = useState<string>("");

  const { data: accounts = [] } = useQuery({
    enabled: !!org,
    queryKey: ["accounts", org?.id],
    queryFn: () => AccountService.list(org!.id),
  });
  const { data: lines = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["ledger-lines", org?.id, "", asOf],
    queryFn: () =>
      JournalService.allPostedLines(org!.id, { to: asOf || undefined }),
  });

  const rows = useMemo(() => {
    const byAcc = new Map<string, { debit: number; credit: number }>();
    for (const l of lines) {
      const cur = byAcc.get(l.account_id) ?? { debit: 0, credit: 0 };
      cur.debit += Number(l.debit) || 0;
      cur.credit += Number(l.credit) || 0;
      byAcc.set(l.account_id, cur);
    }
    return accounts
      .map((a) => {
        const totals = byAcc.get(a.id) ?? { debit: 0, credit: 0 };
        const normal = ACCOUNT_TYPE_NORMAL[a.type];
        const net = normal === "debit" ? totals.debit - totals.credit : totals.credit - totals.debit;
        return {
          id: a.id,
          code: a.code,
          name: a.name,
          type: a.type,
          debit: net > 0 && normal === "debit" ? net : 0,
          credit: net > 0 && normal === "credit" ? net : 0,
          contra: net < 0 ? Math.abs(net) : 0,
          normal,
        };
      })
      .filter((r) => r.debit || r.credit || r.contra)
      .sort((a, b) => {
        const ai = TYPE_ORDER.indexOf(a.type as AccountType);
        const bi = TYPE_ORDER.indexOf(b.type as AccountType);
        return ai !== bi ? ai - bi : a.code.localeCompare(b.code);
      });
  }, [accounts, lines]);

  // Group by type for display
  const grouped = useMemo(() => {
    const map = new Map<AccountType, typeof rows>();
    for (const row of rows) {
      const key = row.type as AccountType;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(row);
    }
    return map;
  }, [rows]);

  const totals = rows.reduce(
    (s, r) => {
      const d = r.debit + (r.normal === "credit" ? r.contra : 0);
      const c = r.credit + (r.normal === "debit" ? r.contra : 0);
      return { debit: s.debit + d, credit: s.credit + c };
    },
    { debit: 0, credit: 0 },
  );

  const isBalanced = Math.abs(totals.debit - totals.credit) < 0.005;

  return (
    <div className="space-y-4">
      {/* Header toolbar */}
      <div className="soft-card flex flex-wrap items-center gap-3 p-3">
        <div className="grid size-9 place-items-center rounded-xl bg-surface-2">
          <Scale className="size-4" />
        </div>
        <div className="text-sm text-muted-foreground flex-1">
          {t("Trial balance from all posted entries.")}
          {asOf && (
            <span className="ml-1 font-medium text-foreground">
              {t("As of")} {asOf}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">{t("As of")}</span>
          <Input
            type="date"
            value={asOf}
            onChange={(e) => setAsOf(e.target.value)}
            className="h-9 w-40 rounded-xl"
          />
        </div>

        <span
          className={`text-sm font-semibold ${isBalanced ? "text-emerald-600" : "text-rose-600"}`}
        >
          {isBalanced
            ? t("✓ Balanced")
            : `${t("Off by")} ${fmt(Math.abs(totals.debit - totals.credit))}`}
        </span>
      </div>

      {/* Trial balance table */}
      <div className="soft-card overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">{t("Loading")}</div>
        ) : rows.length === 0 ? (
          <div className="p-14 text-center text-sm text-muted-foreground">
            {t("Post a journal entry to see the trial balance.")}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground bg-surface">
                <th className="px-5 py-3 text-left font-medium">{t("Code")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Account")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Debit")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Credit")}</th>
              </tr>
            </thead>
            <tbody>
              {TYPE_ORDER.filter((type) => grouped.has(type)).map((type) => {
                const typeRows = grouped.get(type)!;
                const groupTotals = typeRows.reduce(
                  (s, r) => {
                    const d = r.debit + (r.normal === "credit" ? r.contra : 0);
                    const c = r.credit + (r.normal === "debit" ? r.contra : 0);
                    return { debit: s.debit + d, credit: s.credit + c };
                  },
                  { debit: 0, credit: 0 },
                );
                return (
                  <>
                    {/* Group header */}
                    <tr key={`group-${type}`} className="border-t border-border bg-surface/60">
                      <td
                        colSpan={4}
                        className={`px-5 py-2 text-xs font-semibold uppercase tracking-wide ${typeGroupStyle[type]}`}
                      >
                        {t(ACCOUNT_TYPE_LABEL[type])}
                      </td>
                    </tr>
                    {/* Account rows */}
                    {typeRows.map((r) => {
                      const debit = r.debit + (r.normal === "credit" ? r.contra : 0);
                      const credit = r.credit + (r.normal === "debit" ? r.contra : 0);
                      return (
                        <tr key={r.id} className="border-t border-border/40 hover:bg-surface">
                          <td className="px-5 py-2.5 font-mono text-xs pl-8">{r.code}</td>
                          <td className="px-5 py-2.5">{r.name}</td>
                          <td className="px-5 py-2.5 text-right tabular-nums">
                            {debit ? fmt(debit) : "—"}
                          </td>
                          <td className="px-5 py-2.5 text-right tabular-nums">
                            {credit ? fmt(credit) : "—"}
                          </td>
                        </tr>
                      );
                    })}
                    {/* Group subtotal */}
                    <tr key={`subtotal-${type}`} className="border-t border-border/60">
                      <td colSpan={2} className="px-5 py-2 text-right text-xs text-muted-foreground pl-8">
                        {t("Subtotal")} — {t(ACCOUNT_TYPE_LABEL[type])}
                      </td>
                      <td className="px-5 py-2 text-right tabular-nums text-sm font-medium">
                        {groupTotals.debit ? fmt(groupTotals.debit) : "—"}
                      </td>
                      <td className="px-5 py-2 text-right tabular-nums text-sm font-medium">
                        {groupTotals.credit ? fmt(groupTotals.credit) : "—"}
                      </td>
                    </tr>
                  </>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-border bg-surface font-bold">
                <td colSpan={2} className="px-5 py-3 text-right">
                  {t("Grand Total")}
                </td>
                <td className="px-5 py-3 text-right tabular-nums">{fmt(totals.debit)}</td>
                <td className="px-5 py-3 text-right tabular-nums">{fmt(totals.credit)}</td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </div>
  );
}
