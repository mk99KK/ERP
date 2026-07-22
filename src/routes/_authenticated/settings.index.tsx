import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fetchCurrentOrg } from "@/lib/orgs";
import { ALL_ROLES, type AppRole } from "@/lib/roles";
import { useI18n } from "@/lib/i18n";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings/")({
  component: TeamPage,
});

type Member = {
  user_id: string;
  full_name: string | null;
  email: string | null;
  roles: AppRole[];
};

async function fetchTeam(orgId: string): Promise<Member[]> {
  const { data: members, error } = await supabase
    .from("organization_members")
    .select("user_id")
    .eq("organization_id", orgId);
  if (error) throw error;
  const ids = (members ?? []).map((m) => m.user_id);
  if (ids.length === 0) return [];

  const [{ data: profs }, { data: rolesRows }] = await Promise.all([
    supabase.from("profiles").select("id, full_name").in("id", ids),
    supabase.from("user_roles").select("user_id, role").in("user_id", ids),
  ]);

  const rolesByUser = new Map<string, AppRole[]>();
  for (const r of rolesRows ?? []) {
    const list = rolesByUser.get(r.user_id) ?? [];
    list.push(r.role as AppRole);
    rolesByUser.set(r.user_id, list);
  }
  const profById = new Map((profs ?? []).map((p) => [p.id, p]));

  return ids.map((id) => ({
    user_id: id,
    full_name: profById.get(id)?.full_name ?? null,
    email: null,
    roles: rolesByUser.get(id) ?? [],
  }));
}

function TeamPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: team, isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["team", org?.id],
    queryFn: () => fetchTeam(org!.id),
  });

  const setRole = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: AppRole }) => {
      const { error: delErr } = await supabase.from("user_roles").delete().eq("user_id", userId);
      if (delErr) throw delErr;
      const { error } = await supabase
        .from("user_roles")
        .insert({ user_id: userId, role: role as any });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["team"] });
      qc.invalidateQueries({ queryKey: ["my-roles"] });
      toast.success(t("Role updated"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = useMemo(() => team ?? [], [team]);

  return (
    <div className="space-y-5">
      <div className="soft-card p-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold">{t("Team & roles")}</h3>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {t("Assign a role to each member. Admins can access everything.")}
        </p>
      </div>

      <div className="soft-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="p-3 text-start">{t("Member")}</th>
              <th className="p-3 text-start">{t("Current role")}</th>
              <th className="p-3 text-end">{t("Change role")}</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td className="p-6 text-center text-muted-foreground" colSpan={3}>
                  {t("Loading…")}
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td className="p-6 text-center text-muted-foreground" colSpan={3}>
                  {t("No results")}
                </td>
              </tr>
            ) : (
              rows.map((m) => {
                const current = m.roles[0] ?? "member";
                const initials = (m.full_name ?? m.user_id)
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((s) => s[0]?.toUpperCase())
                  .join("");
                return (
                  <tr key={m.user_id} className="border-t border-border">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <Avatar className="size-8">
                          <AvatarFallback className="text-[11px]">{initials || "?"}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="truncate font-medium">{m.full_name ?? t("Unknown")}</div>
                          <div className="truncate text-xs text-muted-foreground">
                            {m.user_id.slice(0, 8)}…
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="rounded-full border border-border bg-surface px-2 py-0.5 text-xs capitalize">
                        {t((current.charAt(0).toUpperCase() + current.slice(1)) as "Admin")}
                      </span>
                    </td>
                    <td className="p-3 text-end">
                      <div className="inline-flex items-center gap-2">
                        <Select
                          defaultValue={current}
                          onValueChange={(role) =>
                            setRole.mutate({ userId: m.user_id, role: role as AppRole })
                          }
                        >
                          <SelectTrigger className="h-9 w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ALL_ROLES.map((r: AppRole) => (
                              <SelectItem key={r} value={r}>
                                {t((r.charAt(0).toUpperCase() + r.slice(1)) as "Admin")}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button variant="ghost" size="sm" disabled>
                          {t("Save")}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
