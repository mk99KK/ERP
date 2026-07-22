import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import {
  AccountService,
  JournalService,
  type JournalEntry,
  type JournalLine,
  type JournalStatus,
} from "@/lib/accounting";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, FileText, Check, X, Lock, SendHorizonal } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

function fmt(n: number) {
  return n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export const Route = createFileRoute("/_authenticated/accounting/journal")({
  component: JournalPage,
});

const statusStyle: Record<JournalStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  posted: "bg-emerald-50 text-emerald-700 border border-emerald-200",
  void: "bg-rose-50 text-rose-700 border border-rose-200",
};

const statusLabel: Record<JournalStatus, string> = {
  draft: "Draft",
  posted: "Posted",
  void: "Void",
};

function JournalPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: entries = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["journal-entries", org?.id],
    queryFn: () => JournalService.list(org!.id),
  });
  const { data: accounts = [] } = useQuery({
    enabled: !!org,
    queryKey: ["accounts", org?.id],
    queryFn: () => AccountService.list(org!.id),
  });

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const remove = useMutation({
    mutationFn: JournalService.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["ledger-lines"] });
      toast.success(t("Entry deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const postEntry = useMutation({
    mutationFn: (id: string) => JournalService.post(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["ledger-lines"] });
      toast.success(t("Entry posted to ledger"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: JournalStatus }) =>
      JournalService.setStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["ledger-lines"] });
      toast.success(t("Status updated"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="soft-card flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="text-sm text-muted-foreground">
          {entries.length} {t(entries.length === 1 ? "entry" : "entries")}
        </div>
        <Dialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (!o) setEditingId(null);
          }}
        >
          <DialogTrigger asChild>
            <Button className="h-10 rounded-full" disabled={accounts.length === 0}>
              <Plus className="mr-1 size-4" /> {t("New entry")}
            </Button>
          </DialogTrigger>
          {open && (
            <JournalDialog
              orgId={org?.id}
              editingId={editingId}
              accounts={accounts}
              onDone={() => {
                setOpen(false);
                setEditingId(null);
              }}
            />
          )}
        </Dialog>
      </div>

      {accounts.length === 0 && (
        <div className="soft-card p-4 text-sm text-muted-foreground">
          {t("Add accounts in the Chart of accounts before creating journal entries.")}
        </div>
      )}

      <div className="soft-card overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">{t("Loading")}</div>
        ) : entries.length === 0 ? (
          <div className="p-14 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-2">
              <FileText className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">{t("No journal entries")}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Record your first entry to update your ledger.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-left font-medium">{t("Entry")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Date")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Memo / Ref")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Debit")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Credit")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Status")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => {
                const isDraft = e.status === "draft";
                const isAuto = !!e.is_automatic;
                return (
                  <tr key={e.id} className="border-t border-border/60 hover:bg-surface">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs">{e.entry_no}</span>
                        {isAuto && (
                          <span title={t("Auto-generated")}>
                            <Lock className="size-3 text-muted-foreground" />
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{e.entry_date}</td>
                    <td className="px-5 py-3">
                      <div className="truncate max-w-[200px]">{e.memo ?? "—"}</div>
                      {e.reference && (
                        <div className="text-xs text-muted-foreground">{e.reference}</div>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">
                      {e.total_debit ? fmt(e.total_debit) : "—"}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">
                      {e.total_credit ? fmt(e.total_credit) : "—"}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs ${statusStyle[e.status]}`}
                      >
                        {t(statusLabel[e.status])}
                      </span>
                      {e.source_type && (
                        <span className="ml-1.5 inline-flex rounded-full border border-border bg-surface px-2 py-0.5 text-xs capitalize text-muted-foreground">
                          {e.source_type}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {isDraft && !isAuto && (
                        <>
                          <button
                            onClick={() => postEntry.mutate(e.id)}
                            className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50"
                            title={t("Post")}
                            aria-label={t("Post")}
                          >
                            <SendHorizonal className="size-4" />
                          </button>
                          <button
                            onClick={() => { setEditingId(e.id); setOpen(true); }}
                            className="rounded-lg p-2 text-muted-foreground hover:bg-accent"
                            aria-label={t("Edit")}
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            onClick={() => remove.mutate(e.id)}
                            className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            aria-label={t("Delete")}
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </>
                      )}
                      {e.status === "posted" && (
                        <button
                          onClick={() => setStatus.mutate({ id: e.id, status: "void" })}
                          className="rounded-lg p-2 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
                          title={t("Void")}
                          aria-label={t("Void")}
                        >
                          <X className="size-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function JournalDialog({
  orgId,
  editingId,
  accounts,
  onDone,
}: {
  orgId?: string;
  editingId: string | null;
  accounts: Array<{ id: string; code: string; name: string }>;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data } = useQuery({
    enabled: !!editingId,
    queryKey: ["journal-entry", editingId],
    queryFn: () => JournalService.getWithLines(editingId!),
  });

  const [form, setForm] = useState<Partial<JournalEntry>>({
    entry_no: "",
    entry_date: new Date().toISOString().slice(0, 10),
    memo: "",
    reference: "",
    status: "draft",
  });
  const [lines, setLines] = useState<JournalLine[]>([
    { account_id: "", description: "", debit: 0, credit: 0, line_order: 0 },
    { account_id: "", description: "", debit: 0, credit: 0, line_order: 1 },
  ]);

  useEffect(() => {
    if (data) {
      setForm({
        entry_no: data.entry.entry_no,
        entry_date: data.entry.entry_date,
        memo: data.entry.memo ?? "",
        reference: data.entry.reference ?? "",
        status: data.entry.status,
      });
      setLines(
        data.lines.length
          ? data.lines.map((l, i) => ({
              ...l,
              line_order: i,
              debit: Number(l.debit),
              credit: Number(l.credit),
            }))
          : [{ account_id: "", description: "", debit: 0, credit: 0, line_order: 0 }],
      );
    }
  }, [data]);

  const totals = useMemo(() => {
    const d = lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
    const c = lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
    return { debit: d, credit: c, diff: +(d - c).toFixed(2) };
  }, [lines]);

  function updateLine(i: number, patch: Partial<JournalLine>) {
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  }
  function addLine() {
    setLines((prev) => [
      ...prev,
      { account_id: "", description: "", debit: 0, credit: 0, line_order: prev.length },
    ]);
  }
  function removeLine(i: number) {
    setLines((prev) => prev.filter((_, idx) => idx !== i));
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace");
      const clean = lines.filter(
        (l) => l.account_id && ((Number(l.debit) || 0) > 0 || (Number(l.credit) || 0) > 0),
      );
      if (clean.length < 2) throw new Error("Add at least two balanced lines");
      if (editingId) await JournalService.update(editingId, form, clean);
      else await JournalService.create(orgId, form, clean);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["journal-entries"] });
      qc.invalidateQueries({ queryKey: ["journal-entry", editingId] });
      toast.success(t(editingId ? "Entry updated" : "Entry added"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <DialogContent className="rounded-3xl max-w-3xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">
          {editingId ? t("Edit") : t("New entry")}
        </DialogTitle>
      </DialogHeader>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>{t("Entry no.")}</Label>
            <Input
              value={form.entry_no ?? ""}
              onChange={(e) => setForm({ ...form, entry_no: e.target.value })}
              placeholder={t("Auto (JE-00001)")}
              className="rounded-xl font-mono"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Date")} *</Label>
            <Input
              required
              type="date"
              value={form.entry_date ?? ""}
              onChange={(e) => setForm({ ...form, entry_date: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Reference")}</Label>
            <Input
              value={form.reference ?? ""}
              onChange={(e) => setForm({ ...form, reference: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Status")}</Label>
            <Select
              value={form.status}
              onValueChange={(v: JournalStatus) => setForm({ ...form, status: v })}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">{t("Draft")}</SelectItem>
                <SelectItem value="posted">{t("Posted")}</SelectItem>
                <SelectItem value="void">{t("Void")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>{t("Memo")}</Label>
          <Textarea
            rows={2}
            value={form.memo ?? ""}
            onChange={(e) => setForm({ ...form, memo: e.target.value })}
            className="rounded-xl"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>{t("Lines")}</Label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addLine}
              className="rounded-full"
            >
              <Plus className="mr-1 size-3.5" /> {t("Add line")}
            </Button>
          </div>
          <div className="soft-card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 text-left font-medium">{t("Account")}</th>
                  <th className="px-3 py-2 text-left font-medium">{t("Description")}</th>
                  <th className="px-3 py-2 text-right font-medium">{t("Debit")}</th>
                  <th className="px-3 py-2 text-right font-medium">{t("Credit")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {lines.map((l, i) => (
                  <tr key={i} className="border-t border-border/60">
                    <td className="px-2 py-2">
                      <Select
                        value={l.account_id || undefined}
                        onValueChange={(v) => updateLine(i, { account_id: v })}
                      >
                        <SelectTrigger className="h-9 rounded-lg text-xs">
                          <SelectValue placeholder={t("Pick")} />
                        </SelectTrigger>
                        <SelectContent>
                          {accounts.map((a) => (
                            <SelectItem key={a.id} value={a.id}>
                              {a.code} · {a.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-2 py-2">
                      <Input
                        value={l.description ?? ""}
                        onChange={(e) => updateLine(i, { description: e.target.value })}
                        className="h-9 rounded-lg"
                      />
                    </td>
                    <td className="px-2 py-2 w-28">
                      <Input
                        type="number"
                        step="0.01"
                        value={l.debit}
                        onChange={(e) =>
                          updateLine(i, {
                            debit: Number(e.target.value),
                            credit: Number(e.target.value) > 0 ? 0 : l.credit,
                          })
                        }
                        className="h-9 rounded-lg text-right"
                      />
                    </td>
                    <td className="px-2 py-2 w-28">
                      <Input
                        type="number"
                        step="0.01"
                        value={l.credit}
                        onChange={(e) =>
                          updateLine(i, {
                            credit: Number(e.target.value),
                            debit: Number(e.target.value) > 0 ? 0 : l.debit,
                          })
                        }
                        className="h-9 rounded-lg text-right"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <button
                        type="button"
                        onClick={() => removeLine(i)}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border/60 bg-surface text-sm">
                  <td colSpan={2} className="px-3 py-2 text-right text-muted-foreground">
                    {t("Totals")}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold">{totals.debit.toFixed(2)}</td>
                  <td className="px-3 py-2 text-right font-semibold">{totals.credit.toFixed(2)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
          <div
            className={`text-right text-xs ${Math.abs(totals.diff) < 0.005 ? "text-emerald-600" : "text-rose-600"}`}
          >
            {Math.abs(totals.diff) < 0.005
              ? t("Balanced")
              : `${t("Off by")} ${totals.diff.toFixed(2)}`}
          </div>
        </div>

        <DialogFooter>
          <Button type="submit" disabled={save.isPending} className="rounded-full">
            {save.isPending ? t("Saving…") : editingId ? t("Save") : t("Add")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
