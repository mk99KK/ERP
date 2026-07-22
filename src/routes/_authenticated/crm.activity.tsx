import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchCurrentOrg } from "@/lib/orgs";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/crm/activity")({
  component: Activity,
});

function Activity() {
  const { t, lang } = useI18n();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: activities = [] } = useQuery({
    enabled: !!org,
    queryKey: ["all-activities", org?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("activities")
        .select("id,title,kind,body,occurred_at")
        .eq("organization_id", org!.id)
        .order("occurred_at", { ascending: false })
        .limit(50);
      return data ?? [];
    },
  });

  return (
    <div className="soft-card p-5">
      {activities.length === 0 ? (
        <div className="p-10 text-center text-sm text-muted-foreground">
          {t(
            "No activity yet. Log calls, emails, and notes against customers to build a timeline.",
          )}
        </div>
      ) : (
        <ol className="space-y-4">
          {activities.map((a) => (
            <li key={a.id} className="flex gap-4">
              <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-foreground" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <div className="text-sm font-medium">{a.title}</div>
                  <Badge variant="secondary" className="rounded-full capitalize">
                    {a.kind}
                  </Badge>
                </div>
                {a.body && <p className="mt-1 text-sm text-muted-foreground">{a.body}</p>}
                <div className="mt-1 text-xs text-muted-foreground">
                  {new Date(a.occurred_at).toLocaleString(lang === "ar" ? "ar" : "en-US")}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
