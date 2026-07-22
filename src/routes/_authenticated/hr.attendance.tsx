import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import {
  AttendanceService,
  EmployeeService,
  type Attendance,
  type AttendanceStatus,
} from "@/lib/hr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Plus, Pencil, Trash2, CalendarCheck } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/hr/attendance")({
  component: AttendancePage,
});

const statusStyles: Record<AttendanceStatus, string> = {
  present: "bg-emerald-50 text-emerald-700 border-emerald-200",
  absent: "bg-rose-50 text-rose-700 border-rose-200",
  late: "bg-amber-50 text-amber-700 border-amber-200",
  half_day: "bg-sky-50 text-sky-700 border-sky-200",
  remote: "bg-violet-50 text-violet-700 border-violet-200",
};

const statusLabel: Record<AttendanceStatus, string> = {
  present: "Present",
  absent: "Absent",
  late: "Late",
  half_day: "Half day",
  remote: "Remote",
};

type Row = Attendance & { employees: { id: string; first_name: string; last_name: string } };

function AttendancePage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: items = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["attendance", org?.id],
    queryFn: () => AttendanceService.listWithEmployee(org!.id),
  });
  const { data: employees = [] } = useQuery({
    enabled: !!org,
    queryKey: ["employees", org?.id],
    queryFn: () => EmployeeService.list(org!.id),
  });

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);

  const del = useMutation({
    mutationFn: AttendanceService.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance"] });
      toast.success(t("Record deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="soft-card flex items-center justify-between p-3">
        <div className="text-sm text-muted-foreground">
          {items.length} {t(items.length === 1 ? "record" : "records")}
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
              <Plus className="mr-1 size-4" /> {t("New record")}
            </Button>
          </DialogTrigger>
          <AttendanceDialog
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
              <CalendarCheck className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">{t("No attendance records")}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Log daily attendance for your team.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-left font-medium">{t("Date")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Employee")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Check-in")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Check-out")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Hours")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Status")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id} className="border-t border-border/60 hover:bg-surface">
                  <td className="px-5 py-3 font-medium">{r.date}</td>
                  <td className="px-5 py-3">
                    {r.employees.first_name} {r.employees.last_name}
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {r.check_in
                      ? new Date(r.check_in).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {r.check_out
                      ? new Date(r.check_out).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">{r.hours ?? "—"}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${statusStyles[r.status]}`}
                    >
                      {t(statusLabel[r.status])}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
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

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 16);
}

function AttendanceDialog({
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
    date: editing?.date ?? new Date().toISOString().slice(0, 10),
    check_in: toLocalInput(editing?.check_in ?? null),
    check_out: toLocalInput(editing?.check_out ?? null),
    hours: editing?.hours?.toString() ?? "",
    status: (editing?.status ?? "present") as AttendanceStatus,
    notes: editing?.notes ?? "",
  });
  const save = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace");
      if (!form.employee_id) throw new Error("Select an employee");
      const payload = {
        employee_id: form.employee_id,
        date: form.date,
        check_in: form.check_in ? new Date(form.check_in).toISOString() : null,
        check_out: form.check_out ? new Date(form.check_out).toISOString() : null,
        hours: form.hours ? Number(form.hours) : null,
        status: form.status,
        notes: form.notes || null,
      };
      if (editing) await AttendanceService.update(editing.id, payload);
      else await AttendanceService.create(orgId, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance"] });
      toast.success(t(editing ? "Record updated" : "Record added"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <DialogContent className="rounded-3xl">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">
          {editing ? t("Edit") : t("New record")}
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
            <Label>{t("Date")} *</Label>
            <Input
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Status")}</Label>
            <Select
              value={form.status}
              onValueChange={(v: AttendanceStatus) => setForm({ ...form, status: v })}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="present">{t("Present")}</SelectItem>
                <SelectItem value="late">{t("Late")}</SelectItem>
                <SelectItem value="half_day">{t("Half day")}</SelectItem>
                <SelectItem value="remote">{t("Remote")}</SelectItem>
                <SelectItem value="absent">{t("Absent")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("Check-in")}</Label>
            <Input
              type="datetime-local"
              value={form.check_in}
              onChange={(e) => setForm({ ...form, check_in: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Check-out")}</Label>
            <Input
              type="datetime-local"
              value={form.check_out}
              onChange={(e) => setForm({ ...form, check_out: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5 col-span-2">
            <Label>{t("Hours")}</Label>
            <Input
              type="number"
              step="0.25"
              value={form.hours}
              onChange={(e) => setForm({ ...form, hours: e.target.value })}
              className="rounded-xl"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>{t("Notes")}</Label>
          <Input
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
