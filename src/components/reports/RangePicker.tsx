import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { Range } from "@/lib/reports";

export function RangePicker({
  range,
  onChange,
  onExport,
}: {
  range: Range;
  onChange: (r: Range) => void;
  onExport?: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="flex flex-col">
        <label className="text-xs text-muted-foreground">{t("From")}</label>
        <Input
          type="date"
          value={range.from}
          onChange={(e) => onChange({ ...range, from: e.target.value })}
          className="h-9 w-40"
        />
      </div>
      <div className="flex flex-col">
        <label className="text-xs text-muted-foreground">{t("To")}</label>
        <Input
          type="date"
          value={range.to}
          onChange={(e) => onChange({ ...range, to: e.target.value })}
          className="h-9 w-40"
        />
      </div>
      {onExport && (
        <Button variant="outline" size="sm" onClick={onExport} className="h-9">
          <Download className="me-1.5 size-4" /> {t("Export CSV")}
        </Button>
      )}
    </div>
  );
}
