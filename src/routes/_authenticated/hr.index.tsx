import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import {
  EmployeeService,
  DepartmentService,
  PositionService,
  type Employee,
  type EmployeeStatus,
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Plus, Pencil, Trash2, Users, Search } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/hr/")({ component: EmployeesPage });

const statusStyles: Record<EmployeeStatus, string> = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  on_leave: "bg-amber-50 text-amber-700 border-amber-200",
  probation: "bg-sky-50 text-sky-700 border-sky-200",
  terminated: "bg-rose-50 text-rose-700 border-rose-200",
};

function EmployeesPage() {
  const qc = useQueryClient();
  const { t } = useI18n();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: items = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["employees", org?.id],
    queryFn: () => EmployeeService.list(org!.id),
  });
  const { data: departments = [] } = useQuery({
    enabled: !!org,
    queryKey: ["departments", org?.id],
    queryFn: () => DepartmentService.list(org!.id),
  });
  const { data: positions = [] } = useQuery({
    enabled: !!org,
    queryKey: ["positions", org?.id],
    queryFn: () => PositionService.list(org!.id),
  });

  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return items;
    return items.filter((e) =>
      `${e.first_name} ${e.last_name} ${e.email ?? ""} ${e.employee_code ?? ""}`
        .toLowerCase()
        .includes(term),
    );
  }, [items, q]);

  const del = useMutation({
    mutationFn: EmployeeService.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      toast.success(t("Employee removed"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const depMap = new Map(departments.map((d) => [d.id, d.name]));
  const posMap = new Map(positions.map((p) => [p.id, p.title]));

  return (
    <div className="space-y-4">
      <div className="soft-card flex flex-wrap items-center gap-3 p-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t("Search employees…")}
            className="h-10 rounded-full bg-surface ps-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="text-sm text-muted-foreground">
          {filtered.length} {filtered.length === 1 ? t("employee") : t("employees")}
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
              <Plus className="me-1 size-4" /> {t("New employee")}
            </Button>
          </DialogTrigger>
          <EmployeeDialog
            orgId={org?.id}
            editing={editing}
            departments={departments.map((d) => ({ id: d.id, name: d.name }))}
            positions={positions.map((p) => ({ id: p.id, title: p.title }))}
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
              <Users className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">{t("No employees yet")}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Add your first team member to get started.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-start font-medium">{t("Employee")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Department")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Position")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Hire date")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Status")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>

            <tbody>
              {filtered.map((e) => {
                const initials = `${e.first_name[0] ?? ""}${e.last_name[0] ?? ""}`.toUpperCase();
                return (
                  <tr key={e.id} className="border-t border-border/60 hover:bg-surface">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8">
                          <AvatarFallback className="text-[11px]">{initials}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium">
                            {e.first_name} {e.last_name}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {e.email ?? e.employee_code ?? "—"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">
                      {e.department_id ? (depMap.get(e.department_id) ?? "—") : "—"}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">
                      {e.position_id ? (posMap.get(e.position_id) ?? "—") : "—"}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{e.hire_date ?? "—"}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${statusStyles[e.status]}`}
                      >
                        {e.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => {
                          setEditing(e);
                          setOpen(true);
                        }}
                        className="rounded-lg p-2 text-muted-foreground hover:bg-accent"
                        aria-label="Edit"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        onClick={() => del.mutate(e.id)}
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

function EmployeeDialog({
  orgId,
  editing,
  departments,
  positions,
  onDone,
}: {
  orgId?: string;
  editing: Employee | null;
  departments: { id: string; name: string }[];
  positions: { id: string; title: string }[];
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const { t } = useI18n();
  const [form, setForm] = useState({
    employee_code: editing?.employee_code ?? "",
    first_name: editing?.first_name ?? "",
    last_name: editing?.last_name ?? "",
    email: editing?.email ?? "",
    phone: editing?.phone ?? "",
    department_id: editing?.department_id ?? "",
    position_id: editing?.position_id ?? "",
    hire_date: editing?.hire_date ?? "",
    salary: editing?.salary?.toString() ?? "",
    status: (editing?.status ?? "active") as EmployeeStatus,
    address: editing?.address ?? "",
    notes: editing?.notes ?? "",
  });

  const save = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace");
      const payload: Partial<Employee> = {
        employee_code: form.employee_code || null,
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email || null,
        phone: form.phone || null,
        department_id: form.department_id || null,
        position_id: form.position_id || null,
        hire_date: form.hire_date || null,
        salary: form.salary ? Number(form.salary) : null,
        status: form.status,
        address: form.address || null,
        notes: form.notes || null,
      };
      if (editing) await EmployeeService.update(editing.id, payload);
      else await EmployeeService.create(orgId, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      toast.success(editing ? t("Employee updated") : t("Employee added"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <DialogContent className="rounded-3xl max-w-2xl">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">
          {editing ? t("Edit") : t("New")} {t("Employee").toLowerCase()}
        </DialogTitle>
      </DialogHeader>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
        className="space-y-4 max-h-[70vh] overflow-y-auto pr-1"
      >
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>First name *</Label>
            <Input
              required
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Last name *</Label>
            <Input
              required
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Employee code</Label>
            <Input
              value={form.employee_code}
              onChange={(e) => setForm({ ...form, employee_code: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select
              value={form.status}
              onValueChange={(v: EmployeeStatus) => setForm({ ...form, status: v })}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="probation">Probation</SelectItem>
                <SelectItem value="on_leave">On leave</SelectItem>
                <SelectItem value="terminated">Terminated</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Phone</Label>
            <Input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Department</Label>
            <Select
              value={form.department_id || "none"}
              onValueChange={(v) => setForm({ ...form, department_id: v === "none" ? "" : v })}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— None —</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Position</Label>
            <Select
              value={form.position_id || "none"}
              onValueChange={(v) => setForm({ ...form, position_id: v === "none" ? "" : v })}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— None —</SelectItem>
                {positions.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Hire date</Label>
            <Input
              type="date"
              value={form.hire_date}
              onChange={(e) => setForm({ ...form, hire_date: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Salary</Label>
            <Input
              type="number"
              step="0.01"
              value={form.salary}
              onChange={(e) => setForm({ ...form, salary: e.target.value })}
              className="rounded-xl"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Address</Label>
          <Input
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="rounded-xl"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Notes</Label>
          <Textarea
            rows={3}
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
