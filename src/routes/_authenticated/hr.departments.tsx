import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import { DepartmentService, EmployeeService, type Department } from "@/lib/hr";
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
import { Plus, Pencil, Trash2, Building2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/hr/departments")({
  component: DepartmentsPage,
});

function DepartmentsPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: items = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["departments", org?.id],
    queryFn: () => DepartmentService.list(org!.id),
  });
  const { data: employees = [] } = useQuery({
    enabled: !!org,
    queryKey: ["employees", org?.id],
    queryFn: () => EmployeeService.list(org!.id),
  });
  const empMap = new Map(employees.map((e) => [e.id, `${e.first_name} ${e.last_name}`]));

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);

  const del = useMutation({
    mutationFn: DepartmentService.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["departments"] });
      toast.success(t("Department deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="soft-card flex items-center justify-between p-3">
        <div className="text-sm text-muted-foreground">
          {items.length} {t(items.length === 1 ? "department" : "departments")}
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
              <Plus className="mr-1 size-4" /> {t("New department")}
            </Button>
          </DialogTrigger>
          <DepartmentDialog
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
              <Building2 className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">{t("No departments yet")}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Structure your organization by department.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-left font-medium">{t("Name")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Manager")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Description")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.id} className="border-t border-border/60 hover:bg-surface">
                  <td className="px-5 py-3 font-medium">{d.name}</td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {d.manager_id ? (empMap.get(d.manager_id) ?? "—") : "—"}
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">{d.description ?? "—"}</td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => {
                        setEditing(d);
                        setOpen(true);
                      }}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-accent"
                      aria-label={t("Edit")}
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      onClick={() => del.mutate(d.id)}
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

function DepartmentDialog({
  orgId,
  editing,
  employees,
  onDone,
}: {
  orgId?: string;
  editing: Department | null;
  employees: { id: string; name: string }[];
  onDone: () => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    name: editing?.name ?? "",
    description: editing?.description ?? "",
    manager_id: editing?.manager_id ?? "",
  });
  const save = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace");
      const payload = {
        name: form.name,
        description: form.description || null,
        manager_id: form.manager_id || null,
      };
      if (editing) await DepartmentService.update(editing.id, payload);
      else await DepartmentService.create(orgId, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["departments"] });
      toast.success(t(editing ? "Department updated" : "Department added"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <DialogContent className="rounded-3xl">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">
          {editing ? t("Edit") : t("New department")}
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
          <Label>{t("Name")} *</Label>
          <Input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-xl"
          />
        </div>
        <div className="space-y-1.5">
          <Label>{t("Manager")}</Label>
          <Select
            value={form.manager_id || "none"}
            onValueChange={(v) => setForm({ ...form, manager_id: v === "none" ? "" : v })}
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue placeholder={t("Pick")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{t("— None —")}</SelectItem>
              {employees.map((e) => (
                <SelectItem key={e.id} value={e.id}>
                  {e.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>{t("Description")}</Label>
          <Textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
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
