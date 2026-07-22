import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

const search = z.object({ mode: z.enum(["signin", "signup"]).optional() });

export const Route = createFileRoute("/auth")({
  validateSearch: search,
  component: AuthPage,
});

function AuthPage() {
  const { mode: initial } = Route.useSearch();
  const [mode, setMode] = useState<"signin" | "signup">(initial === "signup" ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    authClient.getSession().then(({ data }) => {
      if (data) navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await authClient.signUp.email({
          email,
          password,
          name: fullName,
        });
        if (error) throw new Error(error.message);
        toast.success("Welcome to Nexus", { description: "Your workspace is ready." });
      } else {
        const { error } = await authClient.signIn.email({
          email,
          password,
        });
        if (error) throw new Error(error.message);
      }
      navigate({ to: "/dashboard", replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function onGoogle() {
    setLoading(true);
    // TODO: implement google auth via better-auth
    // const { data, error } = await authClient.signIn.social({ provider: "google" });
    toast.error("Google sign-in is disabled in this demo");
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-6 py-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Back
        </Link>
      </div>
      <div className="mx-auto grid min-h-[80vh] max-w-6xl grid-cols-1 items-center gap-10 px-6 pb-16 md:grid-cols-2">
        <div className="hidden md:block">
          <div className="grid size-10 place-items-center rounded-xl bg-foreground text-background font-display text-sm font-semibold">
            N
          </div>
          <h1 className="mt-8 font-display text-5xl font-semibold tracking-tight">
            A quieter place to run your business.
          </h1>
          <p className="mt-4 max-w-md text-muted-foreground">
            Modular, multi-tenant ERP with a modern, calm interface. Your CRM, sales, inventory, and
            workflows — one workspace.
          </p>
          <div className="mt-8 floating-panel p-5">
            <div className="text-xs uppercase tracking-wide text-muted-foreground">
              Included in your workspace
            </div>
            <ul className="mt-3 space-y-2 text-sm">
              <li>✦ Personal organization, ready to go</li>
              <li>✦ CRM with customers & activity timeline</li>
              <li>✦ Roles, RLS-secured multi-tenant data</li>
            </ul>
          </div>
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="floating-panel p-8">
            <h2 className="font-display text-2xl font-semibold">
              {mode === "signup" ? "Create your workspace" : "Welcome back"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {mode === "signup"
                ? "Free to start. No credit card required."
                : "Sign in to continue to Nexus."}
            </p>

            <Button
              type="button"
              variant="outline"
              onClick={onGoogle}
              disabled={loading}
              className="mt-6 h-11 w-full rounded-full"
            >
              <svg viewBox="0 0 24 24" className="mr-2 size-4">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.75h3.57c2.08-1.92 3.28-4.74 3.28-8.07z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.75c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.12c-.22-.66-.35-1.36-.35-2.12s.13-1.46.35-2.12V7.04H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.96l3.66-2.84z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.04l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
                />
              </svg>
              Continue with Google
            </Button>

            <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" /> OR <div className="h-px flex-1 bg-border" />
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              {mode === "signup" && (
                <div className="space-y-1.5">
                  <Label htmlFor="fullName">Full name</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ada Lovelace"
                    className="h-11 rounded-xl"
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 rounded-xl"
                />
              </div>
              <Button type="submit" disabled={loading} className="h-11 w-full rounded-full">
                {loading ? "Please wait…" : mode === "signup" ? "Create workspace" : "Sign in"}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm text-muted-foreground">
              {mode === "signup" ? (
                <>
                  Already have an account?{" "}
                  <button
                    onClick={() => setMode("signin")}
                    className="font-medium text-foreground hover:underline"
                  >
                    Sign in
                  </button>
                </>
              ) : (
                <>
                  New to Nexus?{" "}
                  <button
                    onClick={() => setMode("signup")}
                    className="font-medium text-foreground hover:underline"
                  >
                    Create workspace
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
