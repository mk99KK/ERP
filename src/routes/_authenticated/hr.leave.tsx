import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import {
  LeaveService,
  EmployeeService,
  type LeaveRequest,
  type LeaveStatus,
  type LeaveType,
} from "@/lib/hr";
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
import { Plus, Pencil, Trash2, PalmtreeIcon, Check, X } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/hr/leave")({ component: LeavePage });

const statusStyles: Record<LeaveStatus, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  cancelled: "bg-neutral-100 text-neutral-600 border-neutral-200",
};

const statusLabel: Record<LeaveStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

const typeLabel: Record<LeaveType, string> = {
  annual: "Annual",
  sick: "Sick",
  unpaid: "Unpaid",
  maternity: "Maternity",
  paternity: "Paternity",
  other: "Other",
};

type Row = LeaveRequest & { employees: { id: string; first_name: string; last_name: string } };

function LeavePage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: items = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["leave", org?.id],
    queryFn: () => LeaveService.listWithEmployee(org!.id),
  });
  const { data: employees = [] } = useQuery({
    enabled: !!org,
    queryKey: ["employees", org?.id],
    queryFn: () => EmployeeService.list(org!.id),
  });

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);

  const del = useMutation({
    mutationFn: LeaveService.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leave"] });
      toast.success(t("Request deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: LeaveStatus }) =>
      LeaveService.setStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leave"] });
      toast.success(t("Updated"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="soft-card flex items-center justify-between p-3">
        <div className="text-sm text-muted-foreground">
          {items.length} {t(items.length === 1 ? "request" : "requests")}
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
              <Plus className="mr-1 size-4" /> {t("New request")}
            </Button>
          </DialogTrigger>
          <LeaveDialog
            orgId={org?.id}
            editing={editing}
            employees={employees.map((e) => ({ id: e.id, name: `${e.first_name} ${e.last_name}` }))}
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
              <PalmtreeIcon className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">{t("No leave requests")}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Track time off across your team.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-left font-medium">{t("Employee")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Type")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Period")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Days")}</th>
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
                  <td className="px-5 py-3 text-muted-foreground">{t(typeLabel[r.leave_type])}</td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {r.start_date} → {r.end_date}
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">{r.days ?? "—"}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${statusStyles[r.status]}`}
                    >
                      {t(statusLabel[r.status])}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {r.status === "pending" && (
                      <>
                        <button
                          onClick={() => setStatus.mutate({ id: r.id, status: "approved" })}
                          className="rounded-lg p-2 text-muted-foreground hover:bg-emerald-50 hover:text-emerald-700"
                          aria-label={t("Approve")}
                        >
                          <Check className="size-4" />
                        </button>
                        <button
                          onClick={() => setStatus.mutate({ id: r.id, status: "rejected" })}
                          className="rounded-lg p-2 text-muted-foreground hover:bg-rose-50 hover:text-rose-700"
                          aria-label={t("Reject")}
                        >
                          <X className="size-4" />
                        </button>
                      </>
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

function LeaveDialog({
  orgId,
  editing,
  employees,
  onDone,
}: {
  orgId?: string;
  editing: Row | null;
  employees: { id: string; name: string }[];
  onDone: () => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    employee_id: editing?.employee_id ?? "",
    leave_type: (editing?.leave_type ?? "annual") as LeaveType,
    start_date: editing?.start_date ?? new Date().toISOString().slice(0, 10),
    end_date: editing?.end_date ?? new Date().toISOString().slice(0, 10),
    reason: editing?.reason ?? "",
    status: (editing?.status ?? "pending") as LeaveStatus,
  });
  const save = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace");
      if (!form.employee_id) throw new Error("Select an employee");
      if (editing) await LeaveService.update(editing.id, form);
      else await LeaveService.create(orgId, form);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leave"] });
      toast.success(t(editing ? "Request updated" : "Request added"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <DialogContent className="rounded-3xl">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">
          {editing ? t("Edit") : t("New request")}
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
            onValueChange={(v) => setForm({ ...form, employee_id: v })}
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
            <Label>{t("Type")}</Label>
            <Select
              value={form.leave_type}
              onValueChange={(v: LeaveType) => setForm({ ...form, leave_type: v })}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="annual">{t("Annual")}</SelectItem>
                <SelectItem value="sick">{t("Sick")}</SelectItem>
                <SelectItem value="unpaid">{t("Unpaid")}</SelectItem>
                <SelectItem value="maternity">{t("Maternity")}</SelectItem>
                <SelectItem value="paternity">{t("Paternity")}</SelectItem>
                <SelectItem value="other">{t("Other")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("Status")}</Label>
            <Select
              value={form.status}
              onValueChange={(v: LeaveStatus) => setForm({ ...form, status: v })}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">{t("Pending")}</SelectItem>
                <SelectItem value="approved">{t("Approved")}</SelectItem>
                <SelectItem value="rejected">{t("Rejected")}</SelectItem>
                <SelectItem value="cancelled">{t("Cancelled")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("Start")} *</Label>
            <Input
              type="date"
              required
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("End")} *</Label>
            <Input
              type="date"
              required
              value={form.end_date}
              onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              className="rounded-xl"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>{t("Reason")}</Label>
          <Textarea
            rows={3}
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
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
