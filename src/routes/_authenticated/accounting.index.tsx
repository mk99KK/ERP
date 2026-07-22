import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import { AccountService, type Account, type AccountType } from "@/lib/accounting";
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
import { Plus, Pencil, Trash2, BookOpen, Search } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/accounting/")({
  component: ChartOfAccountsPage,
});

const typeStyle: Record<AccountType, string> = {
  asset: "bg-emerald-50 text-emerald-700 border-emerald-200",
  liability: "bg-rose-50 text-rose-700 border-rose-200",
  equity: "bg-violet-50 text-violet-700 border-violet-200",
  revenue: "bg-sky-50 text-sky-700 border-sky-200",
  expense: "bg-amber-50 text-amber-700 border-amber-200",
  cost_of_goods: "bg-orange-50 text-orange-700 border-orange-200",
};

function ChartOfAccountsPage() {
  const qc = useQueryClient();
  const { t } = useI18n();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: items = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["accounts", org?.id],
    queryFn: () => AccountService.list(org!.id),
  });

  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return items;
    return items.filter((a) => `${a.code} ${a.name} ${a.type}`.toLowerCase().includes(t));
  }, [items, q]);

  const del = useMutation({
    mutationFn: AccountService.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["accounts"] });
      toast.success(t("Account removed"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="soft-card flex flex-wrap items-center gap-3 p-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search accounts…"
            className="h-10 rounded-full bg-surface pl-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="text-sm text-muted-foreground">
          {filtered.length} account{filtered.length === 1 ? "" : "s"}
        </div>
        <Dialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (!o) setEditing(null);
          }}
        >
          <DialogTrigger asChild>
            <Button className="h-10 rounded-full">
              <Plus className="mr-1 size-4" /> New account
            </Button>
          </DialogTrigger>
          <AccountDialog
            orgId={org?.id}
            editing={editing}
            accounts={items}
            onDone={() => {
              setOpen(false);
              setEditing(null);
            }}
          />
        </Dialog>
      </div>

      <div className="soft-card overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">{t("Loading")}</div>
        ) : filtered.length === 0 ? (
          <div className="p-14 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-2">
              <BookOpen className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">{t("No accounts yet")}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Build your chart of accounts to start posting entries.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-start font-medium">{t("Code")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Name")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Type")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Parent")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Active")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => {
                const parent = a.parent_id ? items.find((p) => p.id === a.parent_id) : null;
                return (
                  <tr key={a.id} className="border-t border-border/60 hover:bg-surface">
                    <td className="px-5 py-3 font-mono text-xs">{a.code}</td>
                    <td className="px-5 py-3 font-medium">{a.name}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-xs capitalize ${typeStyle[a.type]}`}
                      >
                        {t(a.type.charAt(0).toUpperCase() + a.type.slice(1))}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">
                      {parent ? `${parent.code} · ${parent.name}` : "—"}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">
                      {a.is_active ? t("Yes") : t("No")}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => {
                          setEditing(a);
                          setOpen(true);
                        }}
                        className="rounded-lg p-2 text-muted-foreground hover:bg-accent"
                        aria-label="Edit"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        onClick={() => del.mutate(a.id)}
                        className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label="Delete"
                      >
                        <Trash2 className="size-4" />
                      </button>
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

function AccountDialog({
  orgId,
  editing,
  accounts,
  onDone,
}: {
  orgId?: string;
  editing: Account | null;
  accounts: Account[];
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const { t } = useI18n();
  const [form, setForm] = useState({
    code: editing?.code ?? "",
    name: editing?.name ?? "",
    type: (editing?.type ?? "asset") as AccountType,
    parent_id: editing?.parent_id ?? "",
    description: editing?.description ?? "",
    is_active: editing?.is_active ?? true,
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace");
      const payload: Partial<Account> = {
        code: form.code,
        name: form.name,
        type: form.type,
        parent_id: form.parent_id || null,
        description: form.description || null,
        is_active: form.is_active,
      };
      if (editing) await AccountService.update(editing.id, payload);
      else await AccountService.create(orgId, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["accounts"] });
      toast.success(editing ? t("Account updated") : t("Account added"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const parentOptions = accounts.filter((a) => a.id !== editing?.id);

  return (
    <DialogContent className="rounded-3xl max-w-lg">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">
          {editing ? t("Edit") : t("New")} {t("Account").toLowerCase()}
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
            <Label>{t("Code")} *</Label>
            <Input
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              className="rounded-xl font-mono"
              placeholder="1000"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Type")} *</Label>
            <Select
              value={form.type}
              onValueChange={(v: AccountType) => setForm({ ...form, type: v })}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="asset">{t("Asset")}</SelectItem>
                <SelectItem value="liability">{t("Liability")}</SelectItem>
                <SelectItem value="equity">{t("Equity")}</SelectItem>
                <SelectItem value="revenue">{t("Revenue")}</SelectItem>
                <SelectItem value="expense">{t("Expense")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>{t("Name")} *</Label>
          <Input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-xl"
          />
        </div>
        <div className="space-y-1.5">
          <Label>{t("Parent account")}</Label>
          <Select
            value={form.parent_id || "none"}
            onValueChange={(v) => setForm({ ...form, parent_id: v === "none" ? "" : v })}
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue placeholder="—" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">— {t("No")} —</SelectItem>
              {parentOptions.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.code} · {a.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{t("Description")}</Label>
          <Textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="rounded-xl"
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
          />{" "}
          {t("Active")}
        </label>
        <DialogFooter>
          <Button type="submit" disabled={save.isPending} className="rounded-full">
            {save.isPending ? t("Saving…") : editing ? t("Save") : t("Add")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
