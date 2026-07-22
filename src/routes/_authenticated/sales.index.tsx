import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchCurrentOrg } from "@/lib/orgs";
import { OrderService, genNumber, type LineItem } from "@/lib/sales";
import { ProductService } from "@/lib/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { DocumentDialog, StatusPill } from "@/components/sales/DocumentDialog";
import { Plus, Search, Pencil, Trash2, Receipt } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/sales/")({ component: OrdersPage });

const STATUSES = ["draft", "confirmed", "fulfilled", "cancelled"];

function OrdersPage() {
  const qc = useQueryClient();
  const { t } = useI18n();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const { data: orders = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["orders", org?.id],
    queryFn: () => OrderService.list(org!.id),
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
    queryKey: ["order-items", editingId],
    queryFn: () => OrderService.items(editingId!),
  });

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return orders.filter(
      (o) =>
        s === "" ||
        o.order_number.toLowerCase().includes(s) ||
        (o.customers?.name ?? "").toLowerCase().includes(s),
    );
  }, [orders, q]);

  const del = useMutation({
    mutationFn: OrderService.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      toast.success(t("Order deleted"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const editing = orders.find((o) => o.id === editingId) ?? null;

  return (
    <div className="space-y-4">
      <div className="soft-card flex flex-wrap items-center gap-3 p-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("Search order # or customer…")}
            className="h-10 rounded-full border-border bg-surface ps-9"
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
            <Button className="ms-auto h-10 rounded-full" onClick={() => setEditingId(null)}>
              <Plus className="me-1 size-4" /> {t("New order")}
            </Button>
          </DialogTrigger>
          <OrderDialog
            key={editingId ?? "new"}
            orgId={org?.id}
            customers={customers}
            products={products.map((p) => ({
              id: p.id,
              name: p.name,
              sku: p.sku,
              sale_price: Number(p.sale_price),
            }))}
            editing={editing}
            editingItems={editingItems as LineItem[]}
            onDone={() => {
              setOpen(false);
              setEditingId(null);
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
              <Receipt className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">
              {orders.length === 0 ? t("No orders yet") : t("No matches")}
            </h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {orders.length === 0
                ? t("Create your first sales order.")
                : t("Try a different search.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-start font-medium">{t("Order #")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Customer")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Date")}</th>
                <th className="px-5 py-3 text-end font-medium">{t("Total")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Status")}</th>
                <th />
              </tr>
            </thead>

            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} className="border-t border-border/60 hover:bg-surface">
                  <td className="px-5 py-3 font-medium">{o.order_number}</td>
                  <td className="px-5 py-3 text-muted-foreground">{o.customers?.name ?? "—"}</td>
                  <td className="px-5 py-3 text-muted-foreground">{o.order_date}</td>
                  <td className="px-5 py-3 text-right">{Number(o.total).toFixed(2)}</td>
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
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function OrderDialog({
  orgId,
  customers,
  products,
  editing,
  editingItems,
  onDone,
}: {
  orgId?: string;
  customers: { id: string; name: string }[];
  products: { id: string; name: string; sku: string; sale_price: number }[];
  editing: {
    id: string;
    order_number: string;
    customer_id: string | null;
    status: string;
    order_date: string;
    notes: string | null;
    subtotal: number;
    tax: number;
  } | null;
  editingItems: LineItem[];
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const { t } = useI18n();
  const initialTax =
    editing && editing.subtotal > 0 ? +((editing.tax / editing.subtotal) * 100).toFixed(2) : 0;
  const initial = {
    number: editing?.order_number ?? genNumber("ORD"),
    customer_id: editing?.customer_id ?? "",
    status: editing?.status ?? "draft",
    date: editing?.order_date ?? new Date().toISOString().slice(0, 10),
    secondDate: "",
    notes: editing?.notes ?? "",
    taxPct: initialTax,
  };
  const save = useMutation({
    mutationFn: async ({ v, items }: { v: typeof initial; items: LineItem[] }) => {
      if (!orgId) throw new Error("No workspace");
      const payload = {
        order_number: v.number,
        customer_id: v.customer_id || null,
        status: v.status,
        order_date: v.date,
        notes: v.notes || null,
        taxPct: v.taxPct,
      };
      if (editing) await OrderService.update(editing.id, payload, items);
      else await OrderService.create(orgId, payload, items);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["orders"] });
      toast.success(editing ? t("Order updated") : t("Order added"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <DocumentDialog
      title={editing ? t("Edit") + " " + t("Order #").toLowerCase() : t("New order")}
      numberLabel={t("Order #")}
      dateLabel={t("Date")}
      statuses={STATUSES}
      initial={initial}
      initialItems={editingItems}
      customers={customers}
      products={products}
      saving={save.isPending}
      onSubmit={(v, items) => save.mutate({ v, items })}
    />
  );
}
