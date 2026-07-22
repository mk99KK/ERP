import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchCurrentOrg } from "@/lib/orgs";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/crm/pipeline")({
  component: Pipeline,
});

const columns = [
  { key: "lead", label: "Leads" },
  { key: "prospect", label: "Prospects" },
  { key: "active", label: "Active" },
  { key: "inactive", label: "Inactive" },
  { key: "churned", label: "Churned" },
] as const;

function Pipeline() {
  const { t } = useI18n();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: customers = [] } = useQuery({
    enabled: !!org,
    queryKey: ["customers", org?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("customers")
        .select("id,name,company,status")
        .eq("organization_id", org!.id);
      return data ?? [];
    },
  });

  return (
    <div className="grid gap-3 md:grid-cols-5">
      {columns.map((col) => {
        const items = customers.filter((c) => c.status === col.key);
        return (
          <div key={col.key} className="soft-card flex min-h-[300px] flex-col p-3">
            <div className="flex items-center justify-between px-1 pb-2">
              <div className="text-sm font-medium">{t(col.label)}</div>
              <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted-foreground">
                {items.length}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {items.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-border bg-surface p-3 text-sm shadow-[var(--shadow-soft)]"
                >
                  <div className="font-medium">{c.name}</div>
                  {c.company && (
                    <div className="mt-0.5 text-xs text-muted-foreground">{c.company}</div>
                  )}
                </div>
              ))}
              {items.length === 0 && (
                <div className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  {t("Empty")}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
