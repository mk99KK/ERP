import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import { PaymentService, InvoiceService } from "@/lib/sales";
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
import { Plus, Trash2, CircleDollarSign } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/sales/payments")({ component: PaymentsPage });

const METHODS = ["cash", "card", "bank", "other"];

function PaymentsPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: payments = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["payments", org?.id],
    queryFn: () => PaymentService.list(org!.id),
  });
  const { data: invoices = [] } = useQuery({
    enabled: !!org,
    queryKey: ["invoices", org?.id],
    queryFn: () => InvoiceService.list(org!.id),
  });
  const [open, setOpen] = useState(false);
  const del = useMutation({
    mutationFn: PaymentService.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      toast.success(t("Payment removed"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="soft-card flex items-center justify-between p-3">
        <div className="text-sm text-muted-foreground">
          {payments.length} {t(payments.length === 1 ? "payment" : "payments")}
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="h-10 rounded-full" disabled={invoices.length === 0}>
              <Plus className="mr-1 size-4" /> {t("Record payment")}
            </Button>
          </DialogTrigger>
          <PaymentDialog
            orgId={org?.id}
            invoices={invoices.map((i) => ({
              id: i.id,
              label: `${i.invoice_number} · ${i.customers?.name ?? "—"} · ${Number(i.total - i.amount_paid).toFixed(2)}`,
            }))}
            onDone={() => setOpen(false)}
          />
        </Dialog>
      </div>
      <div className="soft-card overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">{t("Loading")}</div>
        ) : payments.length === 0 ? (
          <div className="p-14 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-2">
              <CircleDollarSign className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">{t("No payments yet")}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Record incoming payments against invoices.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-left font-medium">{t("Date")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Invoice")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Customer")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Method")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Reference")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Amount")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-t border-border/60 hover:bg-surface">
                  <td className="px-5 py-3 text-muted-foreground">{p.paid_at}</td>
                  <td className="px-5 py-3 font-medium">{p.invoices?.invoice_number ?? "—"}</td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {p.invoices?.customers?.name ?? "—"}
                  </td>
                  <td className="px-5 py-3 capitalize text-muted-foreground">{p.method}</td>
                  <td className="px-5 py-3 text-muted-foreground">{p.reference ?? "—"}</td>
                  <td className="px-5 py-3 text-right font-medium">
                    {Number(p.amount).toFixed(2)}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => del.mutate(p.id)}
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

function PaymentDialog({
  orgId,
  invoices,
  onDone,
}: {
  orgId?: string;
  invoices: { id: string; label: string }[];
  onDone: () => void;
}) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    invoice_id: "",
    amount: 0,
    method: "cash",
    paid_at: new Date().toISOString().slice(0, 10),
    reference: "",
    notes: "",
  });
  const save = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace");
      if (!form.invoice_id) throw new Error("Select an invoice");
      await PaymentService.create(orgId, {
        invoice_id: form.invoice_id,
        amount: Number(form.amount),
        method: form.method,
        paid_at: form.paid_at,
        reference: form.reference || null,
        notes: form.notes || null,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payments"] });
      qc.invalidateQueries({ queryKey: ["invoices"] });
      toast.success(t("Payment recorded"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <DialogContent className="rounded-3xl">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">{t("Record payment")}</DialogTitle>
      </DialogHeader>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
        className="space-y-4"
      >
        <div className="space-y-1.5">
          <Label>{t("Invoice")} *</Label>
          <Select
            value={form.invoice_id}
            onValueChange={(v) => setForm({ ...form, invoice_id: v })}
          >
            <SelectTrigger className="rounded-xl">
              <SelectValue placeholder={t("Select invoice")} />
            </SelectTrigger>
            <SelectContent>
              {invoices.map((i) => (
                <SelectItem key={i.id} value={i.id}>
                  {i.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>{t("Amount")}</Label>
            <Input
              type="number"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Method")}</Label>
            <Select value={form.method} onValueChange={(v) => setForm({ ...form, method: v })}>
              <SelectTrigger className="rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {METHODS.map((m) => (
                  <SelectItem key={m} value={m} className="capitalize">
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("Paid on")}</Label>
            <Input
              type="date"
              value={form.paid_at}
              onChange={(e) => setForm({ ...form, paid_at: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("Reference")}</Label>
            <Input
              value={form.reference}
              onChange={(e) => setForm({ ...form, reference: e.target.value })}
              className="rounded-xl"
            />
          </div>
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
            {save.isPending ? t("Saving…") : t("Record")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
