import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchCurrentOrg } from "@/lib/orgs";
import { InvoiceService, genNumber, type LineItem } from "@/lib/sales";
import { ProductService } from "@/lib/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { DocumentDialog, StatusPill } from "@/components/sales/DocumentDialog";
import { Plus, Search, Pencil, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/sales/invoices")({ component: InvoicesPage });

const STATUSES = ["draft", "sent", "paid", "overdue", "void"];

function InvoicesPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const { data: items = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["invoices", org?.id],
    queryFn: () => InvoiceService.list(org!.id),
  });
  const { data: customers = [] } = useQuery({
    enabled: !!org,
    queryKey: ["customers", org?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("customers")
        .select("id,name")
        .eq("organization_id", org!.id)
        .order("name");
      return (data ?? []) as { id: string; name: string }[];
    },
  });
  const { data: products = [] } = useQuery({
    enabled: !!org,
    queryKey: ["products", org?.id],
    queryFn: () => ProductService.list(org!.id),
  });
  const { data: editingItems = [] } = useQuery({
    enabled: !!editingId,
    queryKey: ["invoice-items", editingId],
    queryFn: () => InvoiceService.items(editingId!),
  });

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter(
      (o) =>
        s === "" ||
        o.invoice_number.toLowerCase().includes(s) ||
        (o.customers?.name ?? "").toLowerCase().includes(s),
    );
  }, [items, q]);

  const del = useMutation({
    mutationFn: InvoiceService.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      toast.success(t("Invoice deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const editing = items.find((o) => o.id === editingId) ?? null;
  const initialTax =
    editing && editing.subtotal > 0 ? +((editing.tax / editing.subtotal) * 100).toFixed(2) : 0;
  const initial = {
    number: editing?.invoice_number ?? genNumber("INV"),
    customer_id: editing?.customer_id ?? "",
    status: editing?.status ?? "draft",
    date: editing?.issue_date ?? new Date().toISOString().slice(0, 10),
    secondDate: editing?.due_date ?? "",
    notes: editing?.notes ?? "",
    taxPct: initialTax,
  };
  const save = useMutation({
    mutationFn: async ({ v, lines }: { v: typeof initial; lines: LineItem[] }) => {
      if (!org) throw new Error("No workspace");
      const payload = {
        invoice_number: v.number,
        customer_id: v.customer_id || null,
        status: v.status,
        issue_date: v.date,
        due_date: v.secondDate || null,
        notes: v.notes || null,
        taxPct: v.taxPct,
      };
      if (editing) await InvoiceService.update(editing.id, payload, lines);
      else await InvoiceService.create(org.id, payload, lines);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      toast.success(t(editing ? "Invoice updated" : "Invoice added"));
      setOpen(false);
      setEditingId(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="soft-card flex flex-wrap items-center gap-3 p-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("Search invoice # or customer…")}
            className="h-10 rounded-full border-border bg-surface pl-9"
          />
        </div>
        <Dialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (!o) setEditingId(null);
          }}
        >
          <DialogTrigger asChild>
            <Button className="ml-auto h-10 rounded-full" onClick={() => setEditingId(null)}>
              <Plus className="mr-1 size-4" /> {t("New invoice")}
            </Button>
          </DialogTrigger>
          <DocumentDialog
            key={editingId ?? "new"}
            title={editing ? t("Edit invoice") : t("New invoice")}
            numberLabel={t("Invoice #")}
            dateLabel={t("Issue date")}
            secondDateLabel={t("Due date")}
            statuses={STATUSES}
            initial={initial}
            initialItems={editingItems as LineItem[]}
            customers={customers}
            products={products.map((p) => ({
              id: p.id,
              name: p.name,
              sku: p.sku,
              sale_price: Number(p.sale_price),
            }))}
            saving={save.isPending}
            onSubmit={(v, lines) => save.mutate({ v, lines })}
          />
        </Dialog>
      </div>

      <div className="soft-card overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">{t("Loading")}</div>
        ) : filtered.length === 0 ? (
          <div className="p-14 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-2">
              <FileText className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">
              {items.length === 0 ? t("No invoices yet") : t("No matches")}
            </h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Issue invoices and track payments.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-left font-medium">{t("Invoice #")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Customer")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Issued")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Due")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Total")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Paid")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Status")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const balance = Number(o.total) - Number(o.amount_paid);
                return (
                  <tr key={o.id} className="border-t border-border/60 hover:bg-surface">
                    <td className="px-5 py-3 font-medium">{o.invoice_number}</td>
                    <td className="px-5 py-3 text-muted-foreground">{o.customers?.name ?? "—"}</td>
                    <td className="px-5 py-3 text-muted-foreground">{o.issue_date}</td>
                    <td className="px-5 py-3 text-muted-foreground">{o.due_date ?? "—"}</td>
                    <td className="px-5 py-3 text-right">{Number(o.total).toFixed(2)}</td>
                    <td
                      className={`px-5 py-3 text-right ${balance > 0 ? "text-warm-foreground" : "text-success-foreground"}`}
                    >
                      {Number(o.amount_paid).toFixed(2)}
                    </td>
                    <td className="px-5 py-3">
                      <StatusPill status={o.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => {
                          setEditingId(o.id);
                          setOpen(true);
                        }}
                        className="rounded-lg p-2 text-muted-foreground hover:bg-accent"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        onClick={() => del.mutate(o.id)}
                        className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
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
