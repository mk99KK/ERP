import { createFileRoute, Outlet, Link, useRouterState } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { AccessGate } from "@/components/AccessGate";

export const Route = createFileRoute("/_authenticated/crm")({
  component: CRMLayout,
});

const tabs = [
  { to: "/crm", label: "Customers", exact: true },
  { to: "/crm/pipeline", label: "Pipeline" },
  { to: "/crm/activity", label: "Activity" },
];

function CRMLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div>
        <div className="text-sm text-muted-foreground">{t("Modules")}</div>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">{t("CRM")}</h1>
      </div>
      <div className="flex gap-1 rounded-full border border-border bg-surface p-1 w-fit">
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
      <AccessGate module="customer">
        <Outlet />
      </AccessGate>
    </div>
  );
}
