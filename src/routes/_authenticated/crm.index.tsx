import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getCustomersFn, deleteCustomerFn, createCustomerFn } from "@/lib/server-functions/crm";
import { fetchCurrentOrg } from "@/lib/orgs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Search, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/_authenticated/crm/")({
  component: CustomersList,
});

type Status = "lead" | "prospect" | "active" | "inactive" | "churned";
type Customer = {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  status: Status;
  tags: string[];
  notes: string | null;
  createdAt: string;
};

function CustomersList() {
  const qc = useQueryClient();
  const { t } = useI18n();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");
  const [open, setOpen] = useState(false);

  const { data: customers = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["customers", org?.id],
    queryFn: async () => {
      return (await getCustomersFn({ data: org!.id })) as Customer[];
    },
  });

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return customers.filter(
      (c) =>
        (statusFilter === "all" || c.status === statusFilter) &&
        (s === "" ||
          [c.name, c.company, c.email].filter(Boolean).some((v) => v!.toLowerCase().includes(s))),
    );
  }, [customers, q, statusFilter]);

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      await deleteCustomerFn({ data: id });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      qc.invalidateQueries({ queryKey: ["customer-stats"] });
      toast.success(t("Customer removed"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="soft-card flex flex-wrap items-center gap-3 p-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("Search name, company, email…")}
            className="h-10 rounded-full border-border bg-surface ps-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as Status | "all")}>
          <SelectTrigger className="h-10 w-[160px] rounded-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("All statuses")}</SelectItem>
            <SelectItem value="lead">{t("Lead")}</SelectItem>
            <SelectItem value="prospect">{t("Prospect")}</SelectItem>
            <SelectItem value="active">{t("Active")}</SelectItem>
            <SelectItem value="inactive">{t("Inactive")}</SelectItem>
            <SelectItem value="churned">{t("Churned")}</SelectItem>
          </SelectContent>
        </Select>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="ms-auto h-10 rounded-full">
              <Plus className="me-1 size-4" /> {t("New customer")}
            </Button>
          </DialogTrigger>
          <NewCustomerDialog orgId={org?.id} onDone={() => setOpen(false)} />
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
            <h4 className="mt-4 font-medium">
              {customers.length === 0 ? t("No customers yet") : t("No matches")}
            </h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {customers.length === 0
                ? t("Add your first customer to start tracking your pipeline.")
                : t("Try a different search or filter.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-start font-medium">{t("Name")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Company")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Email")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Status")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Added")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>

            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-t border-border/60 hover:bg-surface">
                  <td className="px-5 py-3 font-medium">{c.name}</td>
                  <td className="px-5 py-3 text-muted-foreground">{c.company ?? "—"}</td>
                  <td className="px-5 py-3 text-muted-foreground">{c.email ?? "—"}</td>
                  <td className="px-5 py-3">
                    <StatusPill status={c.status} />
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {new Date(c.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-3 text-end">
                    <button
                      onClick={() => deleteMut.mutate(c.id)}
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

function StatusPill({ status }: { status: Status }) {
  const map: Record<Status, string> = {
    lead: "bg-warm/20 text-warm-foreground",
    prospect: "bg-primary/10 text-primary",
    active: "bg-success/15 text-success-foreground",
    inactive: "bg-muted text-muted-foreground",
    churned: "bg-destructive/10 text-destructive",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${map[status]}`}
    >
      {status}
    </span>
  );
}

function NewCustomerDialog({ orgId, onDone }: { orgId?: string; onDone: () => void }) {
  const qc = useQueryClient();
  const { t } = useI18n();
  const [form, setForm] = useState({
    name: "",
    company: "",
    email: "",
    phone: "",
    status: "lead" as Status,
    notes: "",
  });
  const create = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace loaded");
      await createCustomerFn({
        data: {
          organizationId: orgId,
          name: form.name,
          company: form.company || null,
          email: form.email || null,
          phone: form.phone || null,
          status: form.status,
          notes: form.notes || null,
        },
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      qc.invalidateQueries({ queryKey: ["customer-stats"] });
      qc.invalidateQueries({ queryKey: ["recent-customers"] });
      toast.success(t("Customer added"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <DialogContent className="rounded-3xl">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">{t("New customer")}</DialogTitle>
      </DialogHeader>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("Full name")} required>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-xl"
            />
          </Field>
          <Field label={t("Company")}>
            <Input
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              className="rounded-xl"
            />
          </Field>
          <Field label={t("Email")}>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-xl"
            />
          </Field>
          <Field label={t("Phone")}>
            <Input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded-xl"
            />
          </Field>
          <Field label={t("Status")}>
            <Select
              value={form.status}
              onValueChange={(v) => setForm({ ...form, status: v as Status })}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="lead">{t("Lead")}</SelectItem>
                <SelectItem value="prospect">{t("Prospect")}</SelectItem>
                <SelectItem value="active">{t("Active")}</SelectItem>
                <SelectItem value="inactive">{t("Inactive")}</SelectItem>
                <SelectItem value="churned">{t("Churned")}</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label={t("Notes")}>
          <Textarea
            rows={3}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="rounded-xl"
          />
        </Field>
        <DialogFooter>
          <Button type="submit" disabled={create.isPending} className="rounded-full">
            {create.isPending ? t("Adding…") : t("Add customer")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>
        {label}
        {required && <span className="text-destructive"> *</span>}
      </Label>
      {children}
    </div>
  );
}
