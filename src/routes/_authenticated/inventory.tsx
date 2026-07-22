import { createFileRoute, Outlet, Link, useRouterState } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { AccessGate } from "@/components/AccessGate";

export const Route = createFileRoute("/_authenticated/inventory")({
  component: InventoryLayout,
});

const tabs = [
  { to: "/inventory", label: "Products", exact: true },
  { to: "/inventory/categories", label: "Categories" },
  { to: "/inventory/suppliers", label: "Suppliers" },
  { to: "/inventory/warehouses", label: "Warehouses" },
  { to: "/inventory/stock", label: "Stock" },
  { to: "/inventory/movements", label: "Movements" },
  { to: "/inventory/transfers", label: "Transfers" },
];

function InventoryLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <div className="text-sm text-muted-foreground">{t("Modules")}</div>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
          {t("Inventory")}
        </h1>
      </div>
      <div className="flex flex-wrap gap-1 rounded-full border border-border bg-surface p-1 w-fit">
        {tabs.map((tab) => {
          const active = tab.exact ? pathname === tab.to : pathname.startsWith(tab.to);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={`rounded-full px-4 py-1.5 text-sm transition ${active ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t(tab.label)}
            </Link>
          );
        })}
      </div>
      <AccessGate module="product">
        <Outlet />
      </AccessGate>
    </div>
  );
}
