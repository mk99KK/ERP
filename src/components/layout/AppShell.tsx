import { type ReactNode, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  Boxes,
  Receipt,
  Warehouse,
  Wrench,
  Settings,
  Search,
  Bell,
  LogOut,
  Plus,
  ChevronDown,
  Command,
  UserSquare2,
  Languages,
  Calculator,
  BarChart3,
} from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { authClient } from "@/lib/auth-client";
import { useMyRoles, canAccess, highestRole, type ModuleKey } from "@/lib/roles";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";

type NavItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  module?: ModuleKey;
  enabled?: boolean;
};

const nav: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, enabled: true },
  { to: "/crm", label: "CRM", icon: Users, module: "customer", enabled: true },
  { to: "/inventory", label: "Inventory", icon: Boxes, module: "product", enabled: true },
  { to: "/sales", label: "Sales", icon: Receipt, module: "invoice", enabled: true },
  { to: "/hr", label: "HR", icon: UserSquare2, module: "employee", enabled: true },
  { to: "/accounting", label: "Accounting", icon: Calculator, module: "account", enabled: true },
  { to: "/reports", label: "Reports", icon: BarChart3, module: "report", enabled: true },
  { to: "/warehouse", label: "Warehouse", icon: Warehouse },

  { to: "/services", label: "Services", icon: Wrench },
  { to: "/settings", label: "Settings", icon: Settings, module: "settings", enabled: true },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { lang, setLang, t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const { data: user } = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await authClient.getSession()).data?.user,
  });
  const { data: roles } = useMyRoles();
  const currentRole = highestRole(roles ?? []);
  const visibleNav = nav.filter((item) => !item.module || canAccess(roles, item.module));

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await authClient.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const initials = (user?.name || user?.email || "?")
    .split(/\s+|@/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s: string) => s[0]?.toUpperCase())
    .join("");

  const Sidebar = (
    <aside className="flex h-full w-64 shrink-0 flex-col gap-4 p-3">
      <div className="soft-card flex items-center gap-2.5 p-3">
        <div className="grid size-9 place-items-center rounded-xl bg-foreground text-background font-display text-sm font-semibold">
          N
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{org?.name ?? t("Workspace")}</div>
          <div className="truncate text-xs text-muted-foreground">
            {currentRole
              ? t((currentRole.charAt(0).toUpperCase() + currentRole.slice(1)) as "Admin")
              : t("Nexus ERP")}
          </div>
        </div>
        <ChevronDown className="size-4 text-muted-foreground" />
      </div>

      <nav className="soft-card flex flex-col gap-0.5 p-2">
        {visibleNav.map((item) => {
          const active = pathname === item.to || pathname.startsWith(item.to + "/");
          const disabled = !item.enabled;
          const cls = `group flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition ${
            active
              ? "bg-foreground text-background"
              : "text-sidebar-foreground hover:bg-sidebar-accent"
          } ${disabled ? "cursor-not-allowed opacity-50 hover:bg-transparent" : ""}`;
          if (disabled) {
            return (
              <div key={item.to} className={cls} title="Coming soon">
                <item.icon className="size-4" /> {t(item.label)}
                <span className="ms-auto rounded-full bg-surface-2 px-2 py-0.5 text-[10px] text-muted-foreground">
                  {t("Soon")}
                </span>
              </div>
            );
          }
          return (
            <Link key={item.to} to={item.to} className={cls}>
              <item.icon className="size-4" /> {t(item.label)}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto soft-card p-3 text-xs text-muted-foreground">
        <div className="font-medium text-foreground">{t("Plugin-ready")}</div>
        <p className="mt-1">{t("Install new modules — accounting, HR, projects, and more.")}</p>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen bg-background">
      <div className="hidden md:flex">{Sidebar}</div>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full bg-background">{Sidebar}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-border bg-background/80 px-4 py-3 backdrop-blur md:px-6">
          <button
            className="md:hidden rounded-lg border border-border p-2"
            onClick={() => setMobileOpen(true)}
            aria-label={t("Menu")}
          >
            <LayoutDashboard className="size-4" />
          </button>
          <div className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("Search customers, orders, anything…")}
              className="h-10 rounded-full border-border bg-surface ps-9 pe-16"
            />
            <kbd className="pointer-events-none absolute end-3 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded-md border border-border bg-background px-1.5 py-0.5 text-[10px] text-muted-foreground md:flex">
              <Command className="size-3" /> K
            </kbd>
          </div>
          <Button variant="outline" size="sm" className="hidden rounded-full sm:inline-flex">
            <Plus className="me-1 size-4" /> {t("New")}
          </Button>
          <button
            onClick={() => setLang(lang === "en" ? "ar" : "en")}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 h-9 text-xs font-medium hover:bg-accent"
            aria-label={t("Language")}
            title={t("Language")}
          >
            <Languages className="size-4" />
            {lang === "en" ? "العربية" : "English"}
          </button>
          <button
            className="grid size-9 place-items-center rounded-full border border-border hover:bg-accent"
            aria-label={t("Notifications")}
          >
            <Bell className="size-4" />
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 rounded-full border border-border p-1 pr-3 hover:bg-accent">
                <Avatar className="size-7">
                  <AvatarFallback className="text-[11px]">{initials || "N"}</AvatarFallback>
                </Avatar>
                <span className="hidden text-sm sm:inline">
                  {user?.name || user?.email?.split("@")[0]}
                </span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="truncate">{user?.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => navigate({ to: "/settings" })}>
                <Settings className="me-2 size-4" />
                {t("Settings")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={signOut}>
                <LogOut className="me-2 size-4" />
                {t("Sign out")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
