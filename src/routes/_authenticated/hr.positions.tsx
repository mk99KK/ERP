import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import { PositionService, DepartmentService, type Position } from "@/lib/hr";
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
import { Plus, Pencil, Trash2, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/hr/positions")({ component: PositionsPage });

function PositionsPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: items = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["positions", org?.id],
    queryFn: () => PositionService.list(org!.id),
  });
  const { data: departments = [] } = useQuery({
    enabled: !!org,
    queryKey: ["departments", org?.id],
    queryFn: () => DepartmentService.list(org!.id),
  });
  const depMap = new Map(departments.map((d) => [d.id, d.name]));

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Position | null>(null);

  const del = useMutation({
    mutationFn: PositionService.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["positions"] });
      toast.success(t("Position deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="soft-card flex items-center justify-between p-3">
        <div className="text-sm text-muted-foreground">
          {items.length} {t(items.length === 1 ? "position" : "positions")}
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
              <Plus className="mr-1 size-4" /> {t("New position")}
            </Button>
          </DialogTrigger>
          <PositionDialog
            orgId={org?.id}
            editing={editing}
            departments={departments.map((d) => ({ id: d.id, name: d.name }))}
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
              <Briefcase className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">{t("No positions yet")}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Define job titles and salary bands.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-left font-medium">{t("Title")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Department")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Salary range")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id} className="border-t border-border/60 hover:bg-surface">
                  <td className="px-5 py-3 font-medium">{p.title}</td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {p.department_id ? (depMap.get(p.department_id) ?? "—") : "—"}
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {p.min_salary != null || p.max_salary != null
                      ? `${p.min_salary ?? "—"} – ${p.max_salary ?? "—"}`
                      : "—"}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => {
                        setEditing(p);
                        setOpen(true);
                      }}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-accent"
                      aria-label={t("Edit")}
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      onClick={() => del.mutate(p.id)}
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

function PositionDialog({
  orgId,
  editing,
  departments,
  onDone,
}: {
  orgId?: string;
  editing: Position | null;
  departments: { id: string; name: string }[];
  onDone: () => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    title: editing?.title ?? "",
    description: editing?.description ?? "",
    department_id: editing?.department_id ?? "",
    min_salary: editing?.min_salary?.toString() ?? "",
    max_salary: editing?.max_salary?.toString() ?? "",
  });
  const save = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace");
      const payload = {
        title: form.title,
        description: form.description || null,
        department_id: form.department_id || null,
        min_salary: form.min_salary ? Number(form.min_salary) : null,
        max_salary: form.max_salary ? Number(form.max_salary) : null,
      };
      if (editing) await PositionService.update(editing.id, payload);
      else await PositionService.create(orgId, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["positions"] });
      toast.success(t(editing ? "Position updated" : "Position added"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <DialogContent className="rounded-3xl">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">
          {editing ? t("Edit") : t("New position")}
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
          <Label>{t("Title")} *</Label>
          <Input
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="rounded-xl"
          />
        </div>
        <div className="space-y-1.5">
          <Label>{t("Department")}</Label>
          <Select
            value={form.department_id || "none"}
            onValueChange={(v) => setForm({ ...form, department_id: v === "none" ? "" : v })}
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue placeholder={t("Pick")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{t("— None —")}</SelectItem>
              {departments.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>{t("Min salary")}</Label>
            <Input
              type="number"
              step="0.01"
              value={form.min_salary}
              onChange={(e) => setForm({ ...form, min_salary: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Max salary")}</Label>
            <Input
              type="number"
              step="0.01"
              value={form.max_salary}
              onChange={(e) => setForm({ ...form, max_salary: e.target.value })}
              className="rounded-xl"
            />
          </div>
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
