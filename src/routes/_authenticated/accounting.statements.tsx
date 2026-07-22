import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import {
  AccountService,
  JournalService,
  ACCOUNT_TYPE_NORMAL,
} from "@/lib/accounting";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Printer, TrendingUp, Scale } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/accounting/statements")({
  component: StatementsPage,
});

function fmt(n: number) {
  return n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

type StatementRow = { name: string; code: string; amount: number };

function StatementsPage() {
  const { t } = useI18n();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const printRef = useRef<HTMLDivElement>(null);

  const today = new Date().toISOString().slice(0, 10);
  const firstOfYear = `${new Date().getFullYear()}-01-01`;

  const [fromIS, setFromIS] = useState<string>(firstOfYear);
  const [toIS, setToIS] = useState<string>(today);

  const { data: accounts = [] } = useQuery({
    enabled: !!org,
    queryKey: ["accounts", org?.id],
    queryFn: () => AccountService.list(org!.id),
  });

  // Income statement — date-ranged posted lines
  const { data: isLines = [], isLoading: isLoadingIS } = useQuery({
    enabled: !!org,
    queryKey: ["ledger-lines", org?.id, fromIS, toIS],
    queryFn: () => JournalService.allPostedLines(org!.id, { from: fromIS, to: toIS }),
  });

  // Balance Sheet — all time up to end of period
  const { data: bsLines = [], isLoading: isLoadingBS } = useQuery({
    enabled: !!org,
    queryKey: ["ledger-lines", org?.id, "", toIS],
    queryFn: () => JournalService.allPostedLines(org!.id, { to: toIS }),
  });

  // ── Income Statement Computation ────────────────────────────────────────────
  const incomeStatement = useMemo(() => {
    const byAcc = new Map<string, { debit: number; credit: number }>();
    for (const l of isLines) {
      const cur = byAcc.get(l.account_id) ?? { debit: 0, credit: 0 };
      cur.debit += Number(l.debit) || 0;
      cur.credit += Number(l.credit) || 0;
      byAcc.set(l.account_id, cur);
    }

    const revenue: StatementRow[] = [];
    const cogs: StatementRow[] = [];
    const expenses: StatementRow[] = [];

    for (const a of accounts) {
      if (!["revenue", "expense", "cost_of_goods"].includes(a.type)) continue;
      const t2 = byAcc.get(a.id) ?? { debit: 0, credit: 0 };
      const normal = ACCOUNT_TYPE_NORMAL[a.type];
      const net = normal === "debit" ? t2.debit - t2.credit : t2.credit - t2.debit;
      if (Math.abs(net) < 0.005) continue;
      const row: StatementRow = { name: a.name, code: a.code, amount: net };
      if (a.type === "revenue") revenue.push(row);
      else if (a.type === "cost_of_goods") cogs.push(row);
      else expenses.push(row);
    }

    const totalRevenue = revenue.reduce((s, r) => s + r.amount, 0);
    const totalCOGS = cogs.reduce((s, r) => s + r.amount, 0);
    const grossProfit = totalRevenue - totalCOGS;
    const totalExpenses = expenses.reduce((s, r) => s + r.amount, 0);
    const netIncome = grossProfit - totalExpenses;

    return { revenue, cogs, expenses, totalRevenue, totalCOGS, grossProfit, totalExpenses, netIncome };
  }, [accounts, isLines]);

  // ── Balance Sheet Computation ───────────────────────────────────────────────
  const balanceSheet = useMemo(() => {
    const byAcc = new Map<string, { debit: number; credit: number }>();
    for (const l of bsLines) {
      const cur = byAcc.get(l.account_id) ?? { debit: 0, credit: 0 };
      cur.debit += Number(l.debit) || 0;
      cur.credit += Number(l.credit) || 0;
      byAcc.set(l.account_id, cur);
    }

    const assets: StatementRow[] = [];
    const liabilities: StatementRow[] = [];
    const equity: StatementRow[] = [];

    for (const a of accounts) {
      if (!["asset", "liability", "equity"].includes(a.type)) continue;
      const t2 = byAcc.get(a.id) ?? { debit: 0, credit: 0 };
      const normal = ACCOUNT_TYPE_NORMAL[a.type];
      const net = normal === "debit" ? t2.debit - t2.credit : t2.credit - t2.debit;
      if (Math.abs(net) < 0.005) continue;
      const row: StatementRow = { name: a.name, code: a.code, amount: net };
      if (a.type === "asset") assets.push(row);
      else if (a.type === "liability") liabilities.push(row);
      else equity.push(row);
    }

    const netIncomeEquity = incomeStatement.netIncome;
    const totalAssets = assets.reduce((s, r) => s + r.amount, 0);
    const totalLiabilities = liabilities.reduce((s, r) => s + r.amount, 0);
    const totalEquity = equity.reduce((s, r) => s + r.amount, 0) + netIncomeEquity;

    return { assets, liabilities, equity, totalAssets, totalLiabilities, totalEquity, netIncomeEquity };
  }, [accounts, bsLines, incomeStatement.netIncome]);

  const isLoading = isLoadingIS || isLoadingBS;

  const handlePrint = () => window.print();

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="soft-card flex flex-wrap items-center gap-3 p-3 print:hidden">
        <div className="text-sm font-medium">{t("Period")}</div>
        <Input
          type="date"
          value={fromIS}
          onChange={(e) => setFromIS(e.target.value)}
          className="h-9 w-40 rounded-xl"
        />
        <span className="text-sm text-muted-foreground">→</span>
        <Input
          type="date"
          value={toIS}
          onChange={(e) => setToIS(e.target.value)}
          className="h-9 w-40 rounded-xl"
        />
        <div className="ms-auto">
          <Button variant="outline" size="sm" onClick={handlePrint} className="rounded-full gap-1.5">
            <Printer className="size-3.5" />
            {t("Print / PDF")}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="p-20 text-center text-sm text-muted-foreground">{t("Loading")}</div>
      ) : (
        <div ref={printRef} className="grid grid-cols-1 gap-6 xl:grid-cols-2 print:grid-cols-2">
          {/* ── Income Statement ─────────────────────── */}
          <div className="soft-card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-border px-5 py-4">
              <div className="grid size-9 place-items-center rounded-xl bg-emerald-50">
                <TrendingUp className="size-4 text-emerald-600" />
              </div>
              <div>
                <div className="font-semibold">{t("Income Statement")}</div>
                <div className="text-xs text-muted-foreground">
                  {fromIS} → {toIS}
                </div>
              </div>
            </div>

            <table className="w-full text-sm">
              <tbody>
                {/* Revenue */}
                <tr className="bg-surface/60">
                  <td colSpan={2} className="px-5 py-2 text-xs font-semibold uppercase tracking-wide text-sky-700">
                    {t("Revenue")}
                  </td>
                </tr>
                {incomeStatement.revenue.map((r) => (
                  <tr key={r.code} className="border-t border-border/40">
                    <td className="px-5 py-2.5 pl-8 text-muted-foreground">{r.name}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{fmt(r.amount)}</td>
                  </tr>
                ))}
                <tr className="border-t border-border/60 font-medium">
                  <td className="px-5 py-2.5 pl-8">{t("Total Revenue")}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums text-sky-700">
                    {fmt(incomeStatement.totalRevenue)}
                  </td>
                </tr>

                {/* COGS */}
                {incomeStatement.cogs.length > 0 && (
                  <>
                    <tr className="bg-surface/60 border-t border-border">
                      <td colSpan={2} className="px-5 py-2 text-xs font-semibold uppercase tracking-wide text-orange-700">
                        {t("Cost of Goods Sold")}
                      </td>
                    </tr>
                    {incomeStatement.cogs.map((r) => (
                      <tr key={r.code} className="border-t border-border/40">
                        <td className="px-5 py-2.5 pl-8 text-muted-foreground">{r.name}</td>
                        <td className="px-5 py-2.5 text-right tabular-nums">{fmt(r.amount)}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-border/60 font-medium">
                      <td className="px-5 py-2.5 pl-8">{t("Total COGS")}</td>
                      <td className="px-5 py-2.5 text-right tabular-nums text-orange-700">
                        ({fmt(incomeStatement.totalCOGS)})
                      </td>
                    </tr>
                  </>
                )}

                {/* Gross Profit */}
                <tr className="border-t-2 border-border bg-surface font-semibold">
                  <td className="px-5 py-3">{t("Gross Profit")}</td>
                  <td className={`px-5 py-3 text-right tabular-nums ${incomeStatement.grossProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                    {fmt(incomeStatement.grossProfit)}
                  </td>
                </tr>

                {/* Expenses */}
                {incomeStatement.expenses.length > 0 && (
                  <>
                    <tr className="bg-surface/60 border-t border-border">
                      <td colSpan={2} className="px-5 py-2 text-xs font-semibold uppercase tracking-wide text-amber-700">
                        {t("Operating Expenses")}
                      </td>
                    </tr>
                    {incomeStatement.expenses.map((r) => (
                      <tr key={r.code} className="border-t border-border/40">
                        <td className="px-5 py-2.5 pl-8 text-muted-foreground">{r.name}</td>
                        <td className="px-5 py-2.5 text-right tabular-nums">{fmt(r.amount)}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-border/60 font-medium">
                      <td className="px-5 py-2.5 pl-8">{t("Total Expenses")}</td>
                      <td className="px-5 py-2.5 text-right tabular-nums text-amber-700">
                        ({fmt(incomeStatement.totalExpenses)})
                      </td>
                    </tr>
                  </>
                )}

                {/* Net Income */}
                <tr className="border-t-2 border-border bg-surface font-bold text-base">
                  <td className="px-5 py-4">{t("Net Income")}</td>
                  <td className={`px-5 py-4 text-right tabular-nums ${incomeStatement.netIncome >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                    {fmt(incomeStatement.netIncome)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* ── Balance Sheet ────────────────────────── */}
          <div className="soft-card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-border px-5 py-4">
              <div className="grid size-9 place-items-center rounded-xl bg-violet-50">
                <Scale className="size-4 text-violet-600" />
              </div>
              <div>
                <div className="font-semibold">{t("Balance Sheet")}</div>
                <div className="text-xs text-muted-foreground">
                  {t("As of")} {toIS}
                </div>
              </div>
            </div>

            <table className="w-full text-sm">
              <tbody>
                {/* Assets */}
                <tr className="bg-surface/60">
                  <td colSpan={2} className="px-5 py-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    {t("Assets")}
                  </td>
                </tr>
                {balanceSheet.assets.map((r) => (
                  <tr key={r.code} className="border-t border-border/40">
                    <td className="px-5 py-2.5 pl-8 text-muted-foreground">{r.name}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{fmt(r.amount)}</td>
                  </tr>
                ))}
                <tr className="border-t border-border/60 font-semibold">
                  <td className="px-5 py-3">{t("Total Assets")}</td>
                  <td className="px-5 py-3 text-right tabular-nums text-emerald-700">
                    {fmt(balanceSheet.totalAssets)}
                  </td>
                </tr>

                {/* Liabilities */}
                <tr className="bg-surface/60 border-t border-border">
                  <td colSpan={2} className="px-5 py-2 text-xs font-semibold uppercase tracking-wide text-rose-700">
                    {t("Liabilities")}
                  </td>
                </tr>
                {balanceSheet.liabilities.map((r) => (
                  <tr key={r.code} className="border-t border-border/40">
                    <td className="px-5 py-2.5 pl-8 text-muted-foreground">{r.name}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{fmt(r.amount)}</td>
                  </tr>
                ))}
                <tr className="border-t border-border/60 font-medium">
                  <td className="px-5 py-2.5 pl-8">{t("Total Liabilities")}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums text-rose-700">
                    {fmt(balanceSheet.totalLiabilities)}
                  </td>
                </tr>

                {/* Equity */}
                <tr className="bg-surface/60 border-t border-border">
                  <td colSpan={2} className="px-5 py-2 text-xs font-semibold uppercase tracking-wide text-violet-700">
                    {t("Equity")}
                  </td>
                </tr>
                {balanceSheet.equity.map((r) => (
                  <tr key={r.code} className="border-t border-border/40">
                    <td className="px-5 py-2.5 pl-8 text-muted-foreground">{r.name}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{fmt(r.amount)}</td>
                  </tr>
                ))}
                {/* Net Income flows into equity */}
                <tr className="border-t border-border/40">
                  <td className="px-5 py-2.5 pl-8 text-muted-foreground italic">
                    {t("Net Income (current period)")}
                  </td>
                  <td className={`px-5 py-2.5 text-right tabular-nums ${balanceSheet.netIncomeEquity >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                    {fmt(balanceSheet.netIncomeEquity)}
                  </td>
                </tr>
                <tr className="border-t border-border/60 font-medium">
                  <td className="px-5 py-2.5 pl-8">{t("Total Equity")}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums text-violet-700">
                    {fmt(balanceSheet.totalEquity)}
                  </td>
                </tr>

                {/* Accounting equation check */}
                <tr className="border-t-2 border-border bg-surface font-bold text-base">
                  <td className="px-5 py-4">{t("Total Liabilities + Equity")}</td>
                  <td
                    className={`px-5 py-4 text-right tabular-nums ${
                      Math.abs(balanceSheet.totalAssets - (balanceSheet.totalLiabilities + balanceSheet.totalEquity)) < 0.01
                        ? "text-emerald-700"
                        : "text-rose-700"
                    }`}
                  >
                    {fmt(balanceSheet.totalLiabilities + balanceSheet.totalEquity)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
