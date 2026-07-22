import { useEffect, useState } from "react";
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
import { DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Trash2 } from "lucide-react";
import type { LineItem } from "@/lib/sales";

export type DocFormValues = {
  number: string;
  customer_id: string;
  status: string;
  date: string;
  secondDate: string;
  notes: string;
  taxPct: number;
};

type Props = {
  title: string;
  numberLabel: string;
  dateLabel: string;
  secondDateLabel?: string;
  statuses: string[];
  initial: DocFormValues;
  initialItems: LineItem[];
  customers: Array<{ id: string; name: string }>;
  products: Array<{ id: string; name: string; sku: string; sale_price: number }>;
  saving: boolean;
  onSubmit: (values: DocFormValues, items: LineItem[]) => void;
};

export function DocumentDialog(p: Props) {
  const [form, setForm] = useState<DocFormValues>(p.initial);
  const [items, setItems] = useState<LineItem[]>(p.initialItems);

  useEffect(() => {
    setItems(p.initialItems);
  }, [p.initialItems]);

  function addItem() {
    setItems([
      ...items,
      { product_id: null, description: "", quantity: 1, unit_price: 0, line_total: 0 },
    ]);
  }
  function updateItem(idx: number, patch: Partial<LineItem>) {
    setItems(
      items.map((it, i) => {
        if (i !== idx) return it;
        const merged = { ...it, ...patch };
        merged.line_total = +(Number(merged.quantity) * Number(merged.unit_price)).toFixed(2);
        return merged;
      }),
    );
  }
  function removeItem(idx: number) {
    setItems(items.filter((_, i) => i !== idx));
  }
  function pickProduct(idx: number, productId: string) {
    const prod = p.products.find((x) => x.id === productId);
    if (!prod) return;
    updateItem(idx, {
      product_id: productId,
      description: prod.name,
      unit_price: Number(prod.sale_price),
    });
  }

  const subtotal = items.reduce((s, i) => s + Number(i.quantity) * Number(i.unit_price), 0);
  const tax = subtotal * (Number(form.taxPct) / 100);
  const total = subtotal + tax;

  return (
    <DialogContent className="rounded-3xl max-w-3xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">{p.title}</DialogTitle>
      </DialogHeader>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          p.onSubmit(form, items);
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>{p.numberLabel} *</Label>
            <Input
              required
              value={form.number}
              onChange={(e) => setForm({ ...form, number: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Customer</Label>
            <Select
              value={form.customer_id}
              onValueChange={(v) => setForm({ ...form, customer_id: v })}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                {p.customers.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {p.statuses.map((s) => (
                  <SelectItem key={s} value={s} className="capitalize">
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{p.dateLabel}</Label>
            <Input
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="rounded-xl"
            />
          </div>
          {p.secondDateLabel && (
            <div className="space-y-1.5">
              <Label>{p.secondDateLabel}</Label>
              <Input
                type="date"
                value={form.secondDate ?? ""}
                onChange={(e) => setForm({ ...form, secondDate: e.target.value })}
                className="rounded-xl"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label>Tax %</Label>
            <Input
              type="number"
              step="0.01"
              value={form.taxPct}
              onChange={(e) => setForm({ ...form, taxPct: Number(e.target.value) })}
              className="rounded-xl"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Line items</Label>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={addItem}
              className="rounded-full"
            >
              <Plus className="mr-1 size-3.5" /> Add row
            </Button>
          </div>
          <div className="soft-card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 text-left font-medium">Product</th>
                  <th className="px-3 py-2 text-left font-medium">Description</th>
                  <th className="px-3 py-2 text-right font-medium">Qty</th>
                  <th className="px-3 py-2 text-right font-medium">Unit</th>
                  <th className="px-3 py-2 text-right font-medium">Total</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-sm text-muted-foreground">
                      No line items yet.
                    </td>
                  </tr>
                )}
                {items.map((it, idx) => (
                  <tr key={idx} className="border-t border-border/60">
                    <td className="px-2 py-2">
                      <Select
                        value={it.product_id ?? ""}
                        onValueChange={(v) => pickProduct(idx, v)}
                      >
                        <SelectTrigger className="h-9 rounded-lg text-xs">
                          <SelectValue placeholder="Pick" />
                        </SelectTrigger>
                        <SelectContent>
                          {p.products.map((pr) => (
                            <SelectItem key={pr.id} value={pr.id}>
                              {pr.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="px-2 py-2">
                      <Input
                        value={it.description}
                        onChange={(e) => updateItem(idx, { description: e.target.value })}
                        className="h-9 rounded-lg"
                      />
                    </td>
                    <td className="px-2 py-2 w-20">
                      <Input
                        type="number"
                        step="0.01"
                        value={it.quantity}
                        onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) })}
                        className="h-9 rounded-lg text-right"
                      />
                    </td>
                    <td className="px-2 py-2 w-24">
                      <Input
                        type="number"
                        step="0.01"
                        value={it.unit_price}
                        onChange={(e) => updateItem(idx, { unit_price: Number(e.target.value) })}
                        className="h-9 rounded-lg text-right"
                      />
                    </td>
                    <td className="px-3 py-2 text-right font-medium">{it.line_total.toFixed(2)}</td>
                    <td className="px-2 py-2">
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end gap-6 text-sm">
            <div className="text-muted-foreground">
              Subtotal{" "}
              <span className="ml-2 font-medium text-foreground">{subtotal.toFixed(2)}</span>
            </div>
            <div className="text-muted-foreground">
              Tax <span className="ml-2 font-medium text-foreground">{tax.toFixed(2)}</span>
            </div>
            <div className="text-muted-foreground">
              Total <span className="ml-2 font-semibold text-foreground">{total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Notes</Label>
          <Textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="rounded-xl"
          />
        </div>
        <DialogFooter>
          <Button type="submit" disabled={p.saving} className="rounded-full">
            {p.saving ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    draft: "bg-muted text-muted-foreground",
    confirmed: "bg-primary/10 text-primary",
    fulfilled: "bg-success/15 text-success-foreground",
    cancelled: "bg-destructive/10 text-destructive",
    sent: "bg-primary/10 text-primary",
    accepted: "bg-success/15 text-success-foreground",
    declined: "bg-destructive/10 text-destructive",
    expired: "bg-warm/20 text-warm-foreground",
    paid: "bg-success/15 text-success-foreground",
    overdue: "bg-destructive/10 text-destructive",
    void: "bg-muted text-muted-foreground",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${map[status] ?? "bg-muted text-muted-foreground"}`}
    >
      {status}
    </span>
  );
}
