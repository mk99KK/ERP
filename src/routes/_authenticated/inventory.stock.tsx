import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import { StockService, ProductService, WarehouseService, type StockRow } from "@/lib/inventory";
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
} from "@/components/ui/dialog";
import { SlidersHorizontal, Boxes, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

function fmt(n: number) {
  return n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export const Route = createFileRoute("/_authenticated/inventory/stock")({ component: StockPage });

function StockPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: rows = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["stock", org?.id],
    queryFn: () => StockService.listWithJoins(org!.id),
  });

  const [adjustTarget, setAdjustTarget] = useState<StockRow | null>(null);

  const lowStockCount = useMemo(
    () => rows.filter((r) => (r.available_qty ?? r.quantity) <= (r.products?.low_stock_threshold ?? 0)).length,
    [rows],
  );

  const totalValue = useMemo(
    () => rows.reduce((s, r) => s + r.quantity * (r.products?.cost_price ?? 0), 0),
    [rows],
  );

  return (
    <div className="space-y-4">
      {/* Summary bar */}
      <div className="soft-card flex flex-wrap items-center gap-6 p-4">
        <div>
          <div className="text-xs text-muted-foreground uppercase tracking-wide">{t("Total Lines")}</div>
          <div className="text-2xl font-semibold">{rows.length}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground uppercase tracking-wide">{t("Low Stock")}</div>
          <div className={`text-2xl font-semibold ${lowStockCount > 0 ? "text-amber-600" : ""}`}>{lowStockCount}</div>
        </div>
        <div className="ms-auto text-right">
          <div className="text-xs text-muted-foreground uppercase tracking-wide">{t("Inventory Value")}</div>
          <div className="text-2xl font-semibold">{fmt(totalValue)}</div>
        </div>
      </div>

      <div className="soft-card overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">{t("Loading")}</div>
        ) : rows.length === 0 ? (
          <div className="p-14 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-2">
              <Boxes className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">{t("No stock recorded")}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Receive stock via a purchase or manual adjustment.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground bg-surface">
                <th className="px-5 py-3 text-left font-medium">{t("Product")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("SKU")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Warehouse")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("On Hand")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Reserved")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Available")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Value")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const low = (r.available_qty ?? r.quantity) <= (r.products?.low_stock_threshold ?? 0);
                const value = r.quantity * (r.products?.cost_price ?? 0);
                return (
                  <tr key={r.id} className="border-t border-border/60 hover:bg-surface">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        {low && <AlertTriangle className="size-3.5 text-amber-500" />}
                        <span className="font-medium">{r.products?.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{r.products?.sku}</td>
                    <td className="px-5 py-3 text-muted-foreground">{r.warehouses?.name}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{r.quantity}</td>
                    <td className="px-5 py-3 text-right tabular-nums text-amber-600">
                      {r.reserved_qty > 0 ? r.reserved_qty : "—"}
                    </td>
                    <td className={`px-5 py-3 text-right tabular-nums font-semibold ${low ? "text-rose-600" : "text-emerald-700"}`}>
                      {r.available_qty ?? r.quantity}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-muted-foreground">
                      {fmt(value)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => setAdjustTarget(r)}
                        className="rounded-lg p-2 text-muted-foreground hover:bg-accent"
                        title={t("Adjust Stock")}
                      >
                        <SlidersHorizontal className="size-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Adjust Stock Dialog */}
      {adjustTarget && (
        <AdjustStockDialog
          orgId={org?.id}
          row={adjustTarget}
          onDone={() => {
            qc.invalidateQueries({ queryKey: ["stock"] });
            qc.invalidateQueries({ queryKey: ["movements"] });
            setAdjustTarget(null);
          }}
          onClose={() => setAdjustTarget(null)}
        />
      )}
    </div>
  );
}

function AdjustStockDialog({
  orgId,
  row,
  onDone,
  onClose,
}: {
  orgId?: string;
  row: StockRow;
  onDone: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [delta, setDelta] = useState(0);
  const [reason, setReason] = useState("");
  const [unitCost, setUnitCost] = useState(row.products?.cost_price ?? 0);

  const newQty = (row.quantity ?? 0) + delta;

  const save = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace");
      if (!reason.trim()) throw new Error("Reason is required");
      if (delta === 0) throw new Error("Delta must be non-zero");
      await StockService.adjust(orgId, row.product_id, row.warehouse_id, delta, reason, unitCost > 0 ? unitCost : undefined);
    },
    onSuccess: () => {
      toast.success(t("Stock adjusted"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-3xl max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{t("Adjust Stock")}</DialogTitle>
        </DialogHeader>
        <div className="rounded-xl bg-surface-2 p-3 text-sm">
          <div className="font-medium">{row.products?.name}</div>
          <div className="mt-0.5 text-muted-foreground">
            {row.warehouses?.name} · {t("On Hand")}: <span className="font-semibold">{row.quantity}</span>
          </div>
        </div>
        <form
          onSubmit={(e) => { e.preventDefault(); save.mutate(); }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label>{t("Delta")} * <span className="text-xs text-muted-foreground">({t("positive = add, negative = remove")})</span></Label>
            <Input
              type="number"
              step="0.01"
              value={delta}
              onChange={(e) => setDelta(Number(e.target.value))}
              className="rounded-xl font-mono"
              placeholder="+10 or -5"
            />
            <div className={`text-sm ${newQty < 0 ? "text-rose-600" : "text-muted-foreground"}`}>
              {t("New quantity")}: <span className="font-semibold">{newQty}</span>
              {newQty < 0 && " ⚠ Below zero"}
            </div>
          </div>
          {delta > 0 && (
            <div className="space-y-1.5">
              <Label>{t("Unit Cost")} ({t("for incoming stock")})</Label>
              <Input
                type="number"
                step="0.01"
                value={unitCost}
                onChange={(e) => setUnitCost(Number(e.target.value))}
                className="rounded-xl"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label>{t("Reason")} *</Label>
            <Textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="rounded-xl"
              placeholder={t("e.g. Physical count correction")}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="rounded-full">
              {t("Cancel")}
            </Button>
            <Button
              type="submit"
              disabled={save.isPending || delta === 0 || !reason.trim()}
              className="rounded-full"
            >
              {save.isPending ? t("Saving…") : t("Apply Adjustment")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
