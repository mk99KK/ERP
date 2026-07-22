import type { ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { useCanAccess, type ModuleKey } from "@/lib/roles";
import { useI18n } from "@/lib/i18n";

export function AccessGate({ module, children }: { module: ModuleKey; children: ReactNode }) {
  const { allowed, isLoading } = useCanAccess(module);
  const { t } = useI18n();
  if (isLoading) {
    return <div className="p-8 text-sm text-muted-foreground">{t("Loading…")}</div>;
  }
  if (!allowed) {
    return (
      <div className="mx-auto max-w-lg">
        <div className="soft-card p-8 text-center">
          <div className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-surface">
            <ShieldAlert className="size-6 text-muted-foreground" />
          </div>
          <h2 className="font-display text-lg font-semibold">{t("Access restricted")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("You don't have permission to view this module. Ask an administrator for access.")}
          </p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}
