import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles, Boxes, Users, LineChart, ShieldCheck, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: Landing,
});

const modules = [
  { icon: Users, name: "CRM", desc: "Customers, leads, pipeline, activity timeline." },
  { icon: Boxes, name: "Inventory", desc: "Products, stock, warehouses, transfers." },
  { icon: LineChart, name: "Sales", desc: "Quotes, orders, invoices, payments." },
  { icon: Workflow, name: "Workflows", desc: "Visual automation for any process." },
  { icon: ShieldCheck, name: "Roles & Audit", desc: "RBAC, org isolation, audit logs." },
  { icon: Sparkles, name: "AI Native", desc: "Ask, summarize, forecast across data." },
];

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <div className="grid size-8 place-items-center rounded-xl bg-foreground text-background font-display text-sm font-semibold">
            N
          </div>
          <span className="font-display text-lg font-semibold">Nexus ERP</span>
        </div>
        <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
          <a href="#modules" className="hover:text-foreground">
            Modules
          </a>
          <a href="#why" className="hover:text-foreground">
            Why Nexus
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/auth">
            <Button variant="ghost" className="rounded-full">
              Sign in
            </Button>
          </Link>
          <Link to="/auth" search={{ mode: "signup" as const }}>
            <Button className="rounded-full">
              Get started
              <ArrowRight className="ml-1 size-4" />
            </Button>
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-6 pt-16 pb-24 text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-warm" /> A calmer way to run your business
        </div>
        <h1 className="mt-6 font-display text-5xl font-semibold tracking-tight md:text-7xl">
          The modern <span className="text-primary">ERP</span> your team will
          <span className="italic text-warm"> actually use</span>.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          Nexus is a modular, multi-tenant platform that adapts to retail, services, manufacturing,
          healthcare — any commercial business — without the enterprise clutter.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/auth" search={{ mode: "signup" as const }}>
            <Button size="lg" className="rounded-full px-6">
              Create your workspace
              <ArrowRight className="ml-2 size-4" />
            </Button>
          </Link>
          <Link to="/auth">
            <Button size="lg" variant="outline" className="rounded-full px-6">
              Sign in
            </Button>
          </Link>
        </div>
      </section>

      <section id="modules" className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => (
            <div
              key={m.name}
              className="soft-card p-6 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-float)]"
            >
              <div className="grid size-10 place-items-center rounded-xl bg-surface-2 text-foreground">
                <m.icon className="size-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold">{m.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6 text-sm text-muted-foreground">
          <span>© {new Date().getFullYear()} Nexus ERP</span>
          <span>Built for modern teams.</span>
        </div>
      </footer>
    </div>
  );
}
