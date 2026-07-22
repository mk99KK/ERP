import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import { AccountService, JournalService, ACCOUNT_TYPE_NORMAL } from "@/lib/accounting";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BookOpen, Download } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/accounting/ledger")({
  component: LedgerPage,
});

function fmt(n: number) {
  return n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function LedgerPage() {
  const { t } = useI18n();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });

  const [accountId, setAccountId] = useState<string>("");
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");

  const { data: accounts = [] } = useQuery({
    enabled: !!org,
    queryKey: ["accounts", org?.id],
    queryFn: () => AccountService.list(org!.id),
  });

  const { data: lines = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["ledger-lines", org?.id, from, to],
    queryFn: () => JournalService.allPostedLines(org!.id, { from: from || undefined, to: to || undefined }),
  });

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === accountId) ?? null,
    [accounts, accountId],
  );

  const rows = useMemo(() => {
    if (!accountId || !selectedAccount) return [];
    const normal = ACCOUNT_TYPE_NORMAL[selectedAccount.type];
    const filtered = lines
      .filter((l) => l.account_id === accountId)
      .sort((a, b) => a.journal_entries.entry_date.localeCompare(b.journal_entries.entry_date));
    let bal = 0;
    return filtered.map((l) => {
      const debit = Number(l.debit) || 0;
      const credit = Number(l.credit) || 0;
      const delta = normal === "debit" ? debit - credit : credit - debit;
      bal += delta;
      return {
        id: l.id,
        entry_no: l.journal_entries.entry_no,
        entry_date: l.journal_entries.entry_date,
        description: l.description,
        debit,
        credit,
        balance: bal,
      };
    });
  }, [lines, accountId, selectedAccount]);

  const totals = useMemo(
    () =>
      rows.reduce(
        (s, r) => ({ debit: s.debit + r.debit, credit: s.credit + r.credit }),
        { debit: 0, credit: 0 },
      ),
    [rows],
  );

  const exportCSV = useCallback(() => {
    if (!rows.length) return;
    const header = ["Date", "Entry No.", "Description", "Debit", "Credit", "Balance"].join(",");
    const body = rows
      .map((r) =>
        [
          r.entry_date,
          r.entry_no,
          `"${(r.description ?? "").replace(/"/g, '""')}"`,
          r.debit.toFixed(2),
          r.credit.toFixed(2),
          r.balance.toFixed(2),
        ].join(","),
      )
      .join("\n");
    const blob = new Blob([header + "\n" + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ledger-${selectedAccount?.code ?? "account"}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [rows, selectedAccount]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="soft-card flex flex-wrap items-center gap-3 p-3">
        <Select value={accountId || undefined} onValueChange={setAccountId}>
          <SelectTrigger className="w-[280px] rounded-xl">
            <SelectValue placeholder={t("Choose account")} />
          </SelectTrigger>
          <SelectContent>
            {accounts.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.code} · {a.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">{t("From")}</span>
          <Input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="h-9 w-40 rounded-xl"
          />
          <span className="text-sm text-muted-foreground">{t("To")}</span>
          <Input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="h-9 w-40 rounded-xl"
          />
        </div>

        <div className="ms-auto flex items-center gap-2">
          {rows.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={exportCSV}
              className="rounded-full gap-1.5"
            >
              <Download className="size-3.5" />
              {t("Export CSV")}
            </Button>
          )}
          <span className="text-sm text-muted-foreground">
            {rows.length} {t(rows.length === 1 ? "posted line" : "posted lines")}
          </span>
        </div>
      </div>

      {/* Ledger table */}
      <div className="soft-card overflow-hidden">
        {!accountId ? (
          <div className="p-14 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-2">
              <BookOpen className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">{t("Pick an account")}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Ledger shows posted entries with running balance.")}
            </p>
          </div>
        ) : isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">{t("Loading")}</div>
        ) : rows.length === 0 ? (
          <div className="p-14 text-center text-sm text-muted-foreground">
            {t("No posted lines for this account yet.")}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-left font-medium">{t("Date")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Entry")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Description")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Debit")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Credit")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Balance")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-border/60 hover:bg-surface">
                  <td className="px-5 py-3 text-muted-foreground">{r.entry_date}</td>
                  <td className="px-5 py-3 font-mono text-xs">{r.entry_no}</td>
                  <td className="px-5 py-3">{r.description ?? "—"}</td>
                  <td className="px-5 py-3 text-right tabular-nums">
                    {r.debit ? fmt(r.debit) : "—"}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums">
                    {r.credit ? fmt(r.credit) : "—"}
                  </td>
                  <td
                    className={`px-5 py-3 text-right font-semibold tabular-nums ${
                      r.balance < 0 ? "text-rose-600" : ""
                    }`}
                  >
                    {fmt(Math.abs(r.balance))}
                    {r.balance < 0 && (
                      <span className="ml-1 text-xs font-normal text-muted-foreground">Cr</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-border bg-surface font-semibold">
                <td colSpan={3} className="px-5 py-3 text-right text-muted-foreground">
                  {t("Totals")}
                </td>
                <td className="px-5 py-3 text-right tabular-nums">{fmt(totals.debit)}</td>
                <td className="px-5 py-3 text-right tabular-nums">{fmt(totals.credit)}</td>
                <td className="px-5 py-3 text-right tabular-nums text-foreground">
                  {fmt(Math.abs(rows[rows.length - 1]?.balance ?? 0))}
                </td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </div>
  );
}
