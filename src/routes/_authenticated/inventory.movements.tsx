import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import { MovementService, ProductService, WarehouseService } from "@/lib/inventory";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowDownLeft, ArrowUpRight, RefreshCw, ArrowLeftRight, Wrench } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/inventory/movements")({
  component: MovementsPage,
});

const MOVEMENT_LABELS: Record<string, string> = {
  in: "Purchase In",
  out: "Sale Out",
  transfer_in: "Transfer In",
  transfer_out: "Transfer Out",
  adjustment: "Adjustment",
  return_in: "Return In",
  return_out: "Return Out",
  consume: "Consumed",
  produce: "Produced",
  damaged: "Damaged",
  expired: "Expired",
  count_in: "Count Surplus",
  count_out: "Count Deficit",
};

const MOVEMENT_COLORS: Record<string, string> = {
  in: "bg-emerald-50 text-emerald-700",
  produce: "bg-emerald-50 text-emerald-700",
  transfer_in: "bg-sky-50 text-sky-700",
  return_in: "bg-blue-50 text-blue-700",
  count_in: "bg-teal-50 text-teal-700",
  out: "bg-rose-50 text-rose-700",
  consume: "bg-orange-50 text-orange-700",
  transfer_out: "bg-indigo-50 text-indigo-700",
  return_out: "bg-amber-50 text-amber-700",
  damaged: "bg-red-50 text-red-700",
  expired: "bg-red-100 text-red-800",
  count_out: "bg-pink-50 text-pink-700",
  adjustment: "bg-violet-50 text-violet-700",
};

const MOVEMENT_ICONS: Record<string, typeof ArrowDownLeft> = {
  in: ArrowDownLeft,
  produce: ArrowDownLeft,
  transfer_in: ArrowDownLeft,
  return_in: ArrowDownLeft,
  count_in: ArrowDownLeft,
  out: ArrowUpRight,
  consume: ArrowUpRight,
  transfer_out: ArrowUpRight,
  return_out: ArrowUpRight,
  damaged: ArrowUpRight,
  expired: ArrowUpRight,
  count_out: ArrowUpRight,
  adjustment: Wrench,
};

const MOVEMENT_SIGN: Record<string, string> = {
  in: "+", produce: "+", transfer_in: "+", return_in: "+", count_in: "+",
  out: "−", consume: "−", transfer_out: "−", return_out: "−", damaged: "−", expired: "−", count_out: "−",
  adjustment: "±",
};

function fmt(n: number) {
  return n.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function MovementsPage() {
  const { t } = useI18n();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });

  const [productId, setProductId] = useState<string>("");
  const [warehouseId, setWarehouseId] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<string>("");
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");

  const { data: products = [] } = useQuery({
    enabled: !!org,
    queryKey: ["products", org?.id],
    queryFn: () => ProductService.list(org!.id),
  });
  const { data: warehouses = [] } = useQuery({
    enabled: !!org,
    queryKey: ["warehouses", org?.id],
    queryFn: () => WarehouseService.list(org!.id),
  });
  const { data: movements = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["movements", org?.id, productId, warehouseId, typeFilter, from, to],
    queryFn: () =>
      MovementService.list(org!.id, {
        productId: productId || undefined,
        warehouseId: warehouseId || undefined,
        type: typeFilter || undefined,
        from: from || undefined,
        to: to || undefined,
      }),
  });

  const summary = useMemo(() => {
    const inc = movements.filter((m) => [
      "in", "produce", "transfer_in", "return_in", "count_in",
    ].includes(m.type)).reduce((s, m) => s + m.quantity, 0);
    const out = movements.filter((m) => [
      "out", "consume", "transfer_out", "return_out", "damaged", "expired", "count_out",
    ].includes(m.type)).reduce((s, m) => s + m.quantity, 0);
    const totalCost = movements.reduce((s, m) => s + m.total_cost, 0);
    return { inc, out, totalCost };
  }, [movements]);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="soft-card flex flex-wrap items-center gap-3 p-3">
        <Select value={productId || undefined} onValueChange={(v) => setProductId(v === "__all" ? "" : v)}>
          <SelectTrigger className="w-[220px] rounded-xl">
            <SelectValue placeholder={t("All products")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all">{t("All products")}</SelectItem>
            {products.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={warehouseId || undefined} onValueChange={(v) => setWarehouseId(v === "__all" ? "" : v)}>
          <SelectTrigger className="w-[180px] rounded-xl">
            <SelectValue placeholder={t("All warehouses")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all">{t("All warehouses")}</SelectItem>
            {warehouses.map((w) => (
              <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={typeFilter || undefined} onValueChange={(v) => setTypeFilter(v === "__all" ? "" : v)}>
          <SelectTrigger className="w-[160px] rounded-xl">
            <SelectValue placeholder={t("All types")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all">{t("All types")}</SelectItem>
            {Object.entries(MOVEMENT_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2">
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 w-36 rounded-xl" />
          <span className="text-sm text-muted-foreground">→</span>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 w-36 rounded-xl" />
        </div>

        <div className="ms-auto text-sm text-muted-foreground">
          {movements.length} {t("movements")}
        </div>
      </div>

      {/* Summary */}
      {movements.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="soft-card p-4">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">{t("Total In")}</div>
            <div className="mt-1 text-xl font-semibold text-emerald-700">+{fmt(summary.inc)}</div>
          </div>
          <div className="soft-card p-4">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">{t("Total Out")}</div>
            <div className="mt-1 text-xl font-semibold text-rose-700">−{fmt(summary.out)}</div>
          </div>
          <div className="soft-card p-4">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">{t("Total Cost")}</div>
            <div className="mt-1 text-xl font-semibold">{fmt(summary.totalCost)}</div>
          </div>
        </div>
      )}

      {/* Movements Table */}
      <div className="soft-card overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">{t("Loading")}</div>
        ) : movements.length === 0 ? (
          <div className="p-14 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-2">
              <RefreshCw className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">{t("No movements found")}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Adjust filters or create some stock movements.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground bg-surface">
                <th className="px-5 py-3 text-left font-medium">{t("Date")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Type")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Product")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Warehouse")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Qty")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Before")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("After")}</th>
                <th className="px-5 py-3 text-right font-medium">{t("Cost")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Reason")}</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => {
                const Icon = MOVEMENT_ICONS[m.type] ?? ArrowLeftRight;
                const badge = MOVEMENT_COLORS[m.type] ?? "bg-muted text-muted-foreground";
                const sign = MOVEMENT_SIGN[m.type] ?? "";
                const isPositive = sign === "+";
                return (
                  <tr key={m.id} className="border-t border-border/60 hover:bg-surface">
                    <td className="px-5 py-3 text-muted-foreground text-xs">
                      {new Date(m.created_at).toLocaleDateString("en", {
                        year: "numeric", month: "short", day: "numeric",
                      })}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${badge}`}>
                        <Icon className="size-3" />
                        {MOVEMENT_LABELS[m.type] ?? m.type}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium">{m.products?.name ?? "—"}</div>
                      <div className="text-xs text-muted-foreground font-mono">{m.products?.sku}</div>
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{m.warehouses?.name ?? "—"}</td>
                    <td className={`px-5 py-3 text-right tabular-nums font-semibold ${isPositive ? "text-emerald-700" : "text-rose-700"}`}>
                      {sign}{m.quantity}
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums text-muted-foreground">{m.quantity_before}</td>
                    <td className="px-5 py-3 text-right tabular-nums font-medium">{m.quantity_after}</td>
                    <td className="px-5 py-3 text-right tabular-nums text-muted-foreground">
                      {m.total_cost > 0 ? fmt(m.total_cost) : "—"}
                    </td>
                    <td className="px-5 py-3 text-sm text-muted-foreground max-w-[180px] truncate">
                      {m.reason ?? m.notes ?? "—"}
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
