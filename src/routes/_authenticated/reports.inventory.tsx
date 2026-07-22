import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import { fetchLowStock, downloadCsv } from "@/lib/reports";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Download } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/reports/inventory")({
  component: InventoryReport,
});

function InventoryReport() {
  const { t } = useI18n();
  const [threshold, setThreshold] = useState(10);
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: low } = useQuery({
    enabled: !!org,
    queryKey: ["r-low-stock", org?.id, threshold],
    queryFn: () => fetchLowStock(org!.id, threshold),
  });

  function onExport() {
    const rows = (low ?? []).map((r) => ({
      product: r.products.name,
      sku: r.products.sku ?? "",
      warehouse: r.warehouses?.name ?? "",
      quantity: r.quantity,
    }));
    downloadCsv(`low_stock_${threshold}`, rows, ["product", "sku", "warehouse", "quantity"]);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="text-sm text-muted-foreground">{t("Stock health across warehouses.")}</p>
        <div className="flex items-end gap-2">
          <div className="flex flex-col">
            <label className="text-xs text-muted-foreground">{t("Low-stock threshold")}</label>
            <Input
              type="number"
              min={0}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value) || 0)}
              className="h-9 w-32"
            />
          </div>
          <Button variant="outline" size="sm" onClick={onExport} className="h-9">
            <Download className="me-1.5 size-4" /> {t("Export CSV")}
          </Button>
        </div>
      </div>

      <div className="soft-card overflow-hidden">
        <div className="border-b border-border p-4">
          <h3 className="text-sm font-semibold">{t("Low stock")}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("Items at or below the threshold.")}
          </p>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-3 text-start">{t("Product")}</th>
              <th className="p-3 text-start">{t("SKU")}</th>
              <th className="p-3 text-start">{t("Warehouse")}</th>
              <th className="p-3 text-end">{t("Quantity")}</th>
            </tr>
          </thead>
          <tbody>
            {(low ?? []).length === 0 ? (
              <tr>
                <td className="p-6 text-center text-muted-foreground" colSpan={4}>
                  {t("Nothing below threshold.")}
                </td>
              </tr>
            ) : (
              (low ?? []).map((r, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="p-3">{r.products.name}</td>
                  <td className="p-3 text-muted-foreground">{r.products.sku ?? "—"}</td>
                  <td className="p-3">{r.warehouses?.name ?? "—"}</td>
                  <td className="p-3 text-end tabular-nums">{r.quantity}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
