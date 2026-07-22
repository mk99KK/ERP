import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import { PayrollService, EmployeeService, type Payroll, type PayrollStatus } from "@/lib/hr";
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
import { Plus, Pencil, Trash2, Wallet, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/hr/payroll")({ component: PayrollPage });

const statusStyles: Record<PayrollStatus, string> = {
  draft: "bg-neutral-100 text-neutral-600 border-neutral-200",
  processed: "bg-sky-50 text-sky-700 border-sky-200",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-rose-50 text-rose-700 border-rose-200",
};

const statusLabel: Record<PayrollStatus, string> = {
  draft: "Draft",
  processed: "Processed",
  paid: "Paid",
  cancelled: "Cancelled",
};

type Row = Payroll & { employees: { id: string; first_name: string; last_name: string } };

const fmt = (n: number) =>
  new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(n);

function PayrollPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: items = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["payroll", org?.id],
    queryFn: () => PayrollService.listWithEmployee(org!.id),
  });
  const { data: employees = [] } = useQuery({
    enabled: !!org,
    queryKey: ["employees", org?.id],
    queryFn: () => EmployeeService.list(org!.id),
  });

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);

  const del = useMutation({
    mutationFn: PayrollService.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll"] });
      toast.success(t("Payslip deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const markPaid = useMutation({
    mutationFn: (id: string) => PayrollService.setStatus(id, "paid"),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll"] });
      toast.success(t("Marked as paid"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="soft-card flex items-center justify-between p-3">
        <div className="text-sm text-muted-foreground">
          {items.length} {t(items.length === 1 ? "payslip" : "payslips")}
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
              <Plus className="mr-1 size-4" /> {t("New payslip")}
            </Button>
          </DialogTrigger>
          <PayrollDialog
            orgId={org?.id}
            editing={editing}
            employees={employees.map((e) => ({
              id: e.id,
              name: `${e.first_name} ${e.last_name}`,
              salary: e.salary ?? 0,
            }))}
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
        ) : items.length === 0 ? (
          <div className="p-14 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-2">
              <Wallet className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">{t("No payslips yet")}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Generate payroll for a pay period.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-left font-medium">{t("Employee")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Period")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Base")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Net pay")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Status")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id} className="border-t border-border/60 hover:bg-surface">
                  <td className="px-5 py-3 font-medium">
                    {r.employees.first_name} {r.employees.last_name}
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {r.period_start} → {r.period_end}
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">{fmt(Number(r.base_salary))}</td>
                  <td className="px-5 py-3 font-medium">{fmt(Number(r.net_pay))}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${statusStyles[r.status]}`}
                    >
                      {t(statusLabel[r.status])}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {r.status !== "paid" && r.status !== "cancelled" && (
                      <button
                        onClick={() => markPaid.mutate(r.id)}
                        className="rounded-lg p-2 text-muted-foreground hover:bg-emerald-50 hover:text-emerald-700"
                        aria-label={t("Mark paid")}
                      >
                        <CheckCircle2 className="size-4" />
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setEditing(r);
                        setOpen(true);
                      }}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-accent"
                      aria-label={t("Edit")}
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      onClick={() => del.mutate(r.id)}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={t("Delete")}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function PayrollDialog({
  orgId,
  editing,
  employees,
  onDone,
}: {
  orgId?: string;
  editing: Row | null;
  employees: { id: string; name: string; salary: number }[];
  onDone: () => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const today = new Date();
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
    .toISOString()
    .slice(0, 10);
  const lastOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0)
    .toISOString()
    .slice(0, 10);

  const [form, setForm] = useState({
    employee_id: editing?.employee_id ?? "",
    period_start: editing?.period_start ?? firstOfMonth,
    period_end: editing?.period_end ?? lastOfMonth,
    base_salary: (editing?.base_salary ?? 0).toString(),
    allowances: (editing?.allowances ?? 0).toString(),
    deductions: (editing?.deductions ?? 0).toString(),
    tax: (editing?.tax ?? 0).toString(),
    status: (editing?.status ?? "draft") as PayrollStatus,
    notes: editing?.notes ?? "",
  });

  const net =
    (Number(form.base_salary) || 0) +
    (Number(form.allowances) || 0) -
    (Number(form.deductions) || 0) -
    (Number(form.tax) || 0);

  const save = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace");
      if (!form.employee_id) throw new Error("Select an employee");
      const payload = {
        employee_id: form.employee_id,
        period_start: form.period_start,
        period_end: form.period_end,
        base_salary: Number(form.base_salary) || 0,
        allowances: Number(form.allowances) || 0,
        deductions: Number(form.deductions) || 0,
        tax: Number(form.tax) || 0,
        status: form.status,
        notes: form.notes || null,
      };
      if (editing) await PayrollService.update(editing.id, payload);
      else await PayrollService.create(orgId, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll"] });
      toast.success(t(editing ? "Payslip updated" : "Payslip added"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <DialogContent className="rounded-3xl max-w-lg">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">
          {editing ? t("Edit") : t("New payslip")}
        </DialogTitle>
      </DialogHeader>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <Label>{t("Employee")} *</Label>
          <Select
            value={form.employee_id}
            onValueChange={(v) => {
              const emp = employees.find((e) => e.id === v);
              setForm({
                ...form,
                employee_id: v,
                base_salary: !editing && emp ? emp.salary.toString() : form.base_salary,
              });
            }}
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue placeholder={t("Pick")} />
            </SelectTrigger>
            <SelectContent>
              {employees.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>{t("Period start")}</Label>
            <Input
              type="date"
              required
              value={form.period_start}
              onChange={(e) => setForm({ ...form, period_start: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Period end")}</Label>
            <Input
              type="date"
              required
              value={form.period_end}
              onChange={(e) => setForm({ ...form, period_end: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Base salary")}</Label>
            <Input
              type="number"
              step="0.01"
              value={form.base_salary}
              onChange={(e) => setForm({ ...form, base_salary: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Allowances")}</Label>
            <Input
              type="number"
              step="0.01"
              value={form.allowances}
              onChange={(e) => setForm({ ...form, allowances: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Deductions")}</Label>
            <Input
              type="number"
              step="0.01"
              value={form.deductions}
              onChange={(e) => setForm({ ...form, deductions: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Tax")}</Label>
            <Input
              type="number"
              step="0.01"
              value={form.tax}
              onChange={(e) => setForm({ ...form, tax: e.target.value })}
              className="rounded-xl"
            />
          </div>
        </div>
        <div className="soft-card flex items-center justify-between bg-surface p-3">
          <span className="text-sm text-muted-foreground">{t("Net pay")}</span>
          <span className="font-display text-xl font-semibold">{fmt(net)}</span>
        </div>
        <div className="space-y-1.5">
          <Label>{t("Status")}</Label>
          <Select
            value={form.status}
            onValueChange={(v: PayrollStatus) => setForm({ ...form, status: v })}
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="draft">{t("Draft")}</SelectItem>
              <SelectItem value="processed">{t("Processed")}</SelectItem>
              <SelectItem value="paid">{t("Paid")}</SelectItem>
              <SelectItem value="cancelled">{t("Cancelled")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{t("Notes")}</Label>
          <Textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="rounded-xl"
          />
        </div>
        <DialogFooter>
          <Button type="submit" disabled={save.isPending} className="rounded-full">
            {save.isPending ? t("Saving…") : editing ? t("Save") : t("Add")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
