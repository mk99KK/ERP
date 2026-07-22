import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  getCustomerStatsFn,
  getRecentActivitiesFn,
  getRecentCustomersFn,
} from "@/lib/server-functions/dashboard";
import { fetchCurrentOrg } from "@/lib/orgs";
import {
  Users,
  Receipt,
  Boxes,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  CircleDot,
  Plus,
  Calendar as CalIcon,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const { t, lang } = useI18n();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });

  const { data: customerStats } = useQuery({
    enabled: !!org,
    queryKey: ["customer-stats", org?.id],
    queryFn: async () => {
      return await getCustomerStatsFn({ data: org!.id });
    },
  });

  const { data: recentCustomers } = useQuery({
    enabled: !!org,
    queryKey: ["recent-customers", org?.id],
    queryFn: async () => {
      return (await getRecentCustomersFn({ data: org!.id })) as any[];
    },
  });

  const { data: recentActivities } = useQuery({
    enabled: !!org,
    queryKey: ["recent-activities", org?.id],
    queryFn: async () => {
      return (await getRecentActivitiesFn({ data: org!.id })) as any[];
    },
  });

  const kpis = [
    {
      label: t("Customers"),
      value: customerStats?.total ?? 0,
      icon: Users,
      hint: `${customerStats?.leads ?? 0} ${t("leads")}`,
      to: "/crm",
    },
    {
      label: t("Active"),
      value: customerStats?.active ?? 0,
      icon: CircleDot,
      hint: t("engaged accounts"),
      to: "/crm",
    },
    {
      label: t("Orders"),
      value: 0,
      icon: Receipt,
      hint: t("sales module — coming"),
      to: "/dashboard",
    },
    {
      label: t("Inventory items"),
      value: 0,
      icon: Boxes,
      hint: t("inventory — coming"),
      to: "/dashboard",
    },
  ];

  const tasks = [
    { id: 1, title: t("Review onboarding checklist"), done: false },
    { id: 2, title: t("Import your first customers"), done: (customerStats?.total ?? 0) > 0 },
    { id: 3, title: t("Invite a teammate"), done: false },
    { id: 4, title: t("Set up your workspace branding"), done: false },
  ];
  const completed = tasks.filter((tk) => tk.done).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Greeting */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-sm text-muted-foreground">{t("Overview")}</div>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">
            {t("Welcome to")}{" "}
            <span className="text-primary">{org?.name ?? t("your workspace")}</span>
          </h1>
        </div>
        <Link
          to="/crm"
          className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition hover:opacity-90"
        >
          <Plus className="size-4" /> {t("Add customer")}
        </Link>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Link
            key={k.label}
            to={k.to}
            className="soft-card group p-5 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-float)]"
          >
            <div className="flex items-start justify-between">
              <div className="grid size-10 place-items-center rounded-xl bg-surface-2">
                <k.icon className="size-5" />
              </div>
              <ArrowUpRight className="size-4 text-muted-foreground transition group-hover:text-foreground" />
            </div>
            <div className="mt-6 font-display text-3xl font-semibold">{k.value}</div>
            <div className="mt-1 text-sm text-muted-foreground">{k.label}</div>
            <div className="mt-3 text-xs text-muted-foreground">{k.hint}</div>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Recent customers table */}
        <div className="soft-card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h3 className="font-display text-lg font-semibold">{t("Recent customers")}</h3>
              <p className="text-xs text-muted-foreground">{t("Latest additions to your CRM")}</p>
            </div>
            <Link to="/crm" className="text-sm text-muted-foreground hover:text-foreground">
              {t("View all")} →
            </Link>
          </div>
          {recentCustomers && recentCustomers.length > 0 ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-3 text-start font-medium">{t("Name")}</th>
                  <th className="px-5 py-3 text-start font-medium">{t("Company")}</th>
                  <th className="px-5 py-3 text-start font-medium">{t("Status")}</th>
                  <th className="px-5 py-3 text-start font-medium">{t("Added")}</th>
                </tr>
              </thead>
              <tbody>
                {recentCustomers.map((c) => (
                  <tr key={c.id} className="border-t border-border/60 hover:bg-surface">
                    <td className="px-5 py-3 font-medium">{c.name}</td>
                    <td className="px-5 py-3 text-muted-foreground">{c.company ?? "—"}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">
                      {new Date(c.createdAt).toLocaleDateString(lang === "ar" ? "ar" : undefined)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <EmptyState
              title={t("No customers yet")}
              body={t("Add your first customer to start building your pipeline.")}
              cta={{ to: "/crm", label: t("Go to CRM") }}
            />
          )}
        </div>

        {/* Onboarding tasks */}
        <div className="soft-card p-5">
          <h3 className="font-display text-lg font-semibold">{t("Getting started")}</h3>
          <div className="mt-2 flex items-center gap-3">
            <Progress value={(completed / tasks.length) * 100} className="h-2" />
            <span className="text-xs text-muted-foreground">
              {completed}/{tasks.length}
            </span>
          </div>
          <ul className="mt-4 space-y-2">
            {tasks.map((tk) => (
              <li
                key={tk.id}
                className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5"
              >
                {tk.done ? (
                  <CheckCircle2 className="size-4 text-success" />
                ) : (
                  <Clock className="size-4 text-muted-foreground" />
                )}
                <span className={`text-sm ${tk.done ? "text-muted-foreground line-through" : ""}`}>
                  {tk.title}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Activity timeline */}
        <div className="soft-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold">{t("Team activity")}</h3>
            <Link to="/crm" className="text-sm text-muted-foreground hover:text-foreground">
              {t("Open CRM")} →
            </Link>
          </div>
          {recentActivities && recentActivities.length > 0 ? (
            <ol className="mt-4 space-y-4">
              {recentActivities.map((a) => (
                <li key={a.id} className="flex gap-3">
                  <div className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-surface-2 text-foreground">
                    <ActivityDot kind={a.kind} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm">{a.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(a.occurred_at).toLocaleString(lang === "ar" ? "ar" : undefined)}
                    </div>
                  </div>
                  <Badge variant="secondary" className="rounded-full capitalize">
                    {a.kind}
                  </Badge>
                </li>
              ))}
            </ol>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              {t("No activity yet. Log a note or call from any customer.")}
            </div>
          )}
        </div>

        {/* Today's schedule */}
        <div className="soft-card p-5">
          <div className="flex items-center gap-2">
            <CalIcon className="size-4" />
            <h3 className="font-display text-lg font-semibold">{t("Today")}</h3>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {new Date().toLocaleDateString(lang === "ar" ? "ar" : undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
          <div className="mt-4 space-y-2">
            {[
              { time: "09:30", label: t("Follow up with new leads") },
              { time: "12:00", label: t("Review pipeline") },
              { time: "15:00", label: t("Weekly team sync") },
            ].map((s) => (
              <div
                key={s.time}
                className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2.5"
              >
                <div className="w-12 text-xs font-medium text-muted-foreground">{s.time}</div>
                <div className="text-sm">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    lead: "bg-warm/20 text-warm-foreground",
    prospect: "bg-primary/10 text-primary",
    active: "bg-success/15 text-success-foreground",
    inactive: "bg-muted text-muted-foreground",
    churned: "bg-destructive/10 text-destructive",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${map[status] ?? "bg-muted text-muted-foreground"}`}
    >
      {status}
    </span>
  );
}

function ActivityDot({ kind }: { kind: string }) {
  const dot: Record<string, string> = {
    note: "bg-muted-foreground",
    call: "bg-primary",
    email: "bg-warm",
    meeting: "bg-success",
    task: "bg-foreground",
  };
  return <span className={`size-2 rounded-full ${dot[kind] ?? "bg-muted-foreground"}`} />;
}

function EmptyState({
  title,
  body,
  cta,
}: {
  title: string;
  body: string;
  cta?: { to: string; label: string };
}) {
  return (
    <div className="p-10 text-center">
      <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-2">
        <Users className="size-5" />
      </div>
      <h4 className="mt-4 font-medium">{title}</h4>
      <p className="mt-1 text-sm text-muted-foreground">{body}</p>
      {cta && (
        <Link
          to={cta.to}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm text-background hover:opacity-90"
        >
          <Plus className="size-4" /> {cta.label}
        </Link>
      )}
    </div>
  );
}
