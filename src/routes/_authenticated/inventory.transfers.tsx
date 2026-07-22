import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import {
  TransferService,
  ProductService,
  WarehouseService,
  type Transfer,
  type TransferStatus,
} from "@/lib/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowRightLeft,
  Plus,
  Trash2,
  ChevronRight,
  CheckCircle,
  XCircle,
  TruckIcon,
  PackageCheck,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/inventory/transfers")({
  component: TransfersPage,
});

const STATUS_COLORS: Record<TransferStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  requested: "bg-amber-50 text-amber-700",
  approved: "bg-sky-50 text-sky-700",
  shipped: "bg-violet-50 text-violet-700",
  received: "bg-teal-50 text-teal-700",
  completed: "bg-emerald-50 text-emerald-700",
  cancelled: "bg-red-50 text-red-700",
};

const STATUS_STEPS: TransferStatus[] = [
  "draft", "requested", "approved", "shipped", "received", "completed",
];

function TransfersPage() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });

  const { data: transfers = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["transfers", org?.id],
    queryFn: () => TransferService.list(org!.id),
  });
  const { data: warehouses = [] } = useQuery({
    enabled: !!org,
    queryKey: ["warehouses", org?.id],
    queryFn: () => WarehouseService.list(org!.id),
  });
  const { data: products = [] } = useQuery({
    enabled: !!org,
    queryKey: ["products", org?.id],
    queryFn: () => ProductService.list(org!.id),
  });

  const [newOpen, setNewOpen] = useState(false);
  const [selected, setSelected] = useState<Transfer | null>(null);

  const warehouseMap = Object.fromEntries(warehouses.map((w) => [w.id, w.name]));

  const advance = useMutation({
    mutationFn: ({ transferId, action }: { transferId: string; action: "request" | "approve" | "ship" | "cancel" }) =>
      TransferService.advance(transferId, action),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transfers"] });
      qc.invalidateQueries({ queryKey: ["stock"] });
      qc.invalidateQueries({ queryKey: ["movements"] });
      toast.success(t("Transfer updated"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="soft-card flex items-center justify-between p-3">
        <span className="text-sm text-muted-foreground">
          {transfers.length} {t(transfers.length === 1 ? "transfer" : "transfers")}
        </span>
        <Button
          onClick={() => setNewOpen(true)}
          disabled={warehouses.length < 2 || products.length === 0}
          className="h-10 rounded-full"
        >
          <Plus className="me-1 size-4" /> {t("New Transfer")}
        </Button>
      </div>

      {/* Transfer list */}
      <div className="soft-card overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">{t("Loading")}</div>
        ) : transfers.length === 0 ? (
          <div className="p-14 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-2">
              <ArrowRightLeft className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">{t("No transfers yet")}</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("Create a transfer to move stock between warehouses.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground bg-surface">
                <th className="px-5 py-3 text-left font-medium">{t("Number")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("From")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("To")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Status")}</th>
                <th className="px-5 py-3 text-left font-medium">{t("Created")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {transfers.map((tr) => (
                <tr key={tr.id} className="border-t border-border/60 hover:bg-surface">
                  <td className="px-5 py-3 font-mono text-xs font-medium">{tr.transfer_number ?? tr.id.slice(-8)}</td>
                  <td className="px-5 py-3">{warehouseMap[tr.from_warehouse_id] ?? tr.from_warehouse_id}</td>
                  <td className="px-5 py-3">{warehouseMap[tr.to_warehouse_id] ?? tr.to_warehouse_id}</td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_COLORS[tr.status]}`}>
                      {tr.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {new Date(tr.created_at).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" })}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {/* Workflow actions */}
                      {tr.status === "draft" && (
                        <Button size="sm" variant="outline" className="rounded-full h-7 text-xs gap-1"
                          onClick={() => advance.mutate({ transferId: tr.id, action: "request" })}>
                          <ChevronRight className="size-3" /> {t("Request")}
                        </Button>
                      )}
                      {tr.status === "requested" && (
                        <Button size="sm" variant="outline" className="rounded-full h-7 text-xs gap-1 text-emerald-700"
                          onClick={() => advance.mutate({ transferId: tr.id, action: "approve" })}>
                          <CheckCircle className="size-3" /> {t("Approve")}
                        </Button>
                      )}
                      {tr.status === "approved" && (
                        <Button size="sm" variant="outline" className="rounded-full h-7 text-xs gap-1 text-violet-700"
                          onClick={() => advance.mutate({ transferId: tr.id, action: "ship" })}>
                          <TruckIcon className="size-3" /> {t("Ship")}
                        </Button>
                      )}
                      {tr.status === "shipped" && (
                        <Button size="sm" className="rounded-full h-7 text-xs gap-1"
                          onClick={() => setSelected(tr)}>
                          <PackageCheck className="size-3" /> {t("Receive")}
                        </Button>
                      )}
                      {["draft", "requested", "approved"].includes(tr.status) && (
                        <Button size="sm" variant="ghost" className="rounded-full h-7 text-xs text-muted-foreground"
                          onClick={() => advance.mutate({ transferId: tr.id, action: "cancel" })}>
                          <XCircle className="size-3" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* New Transfer Dialog */}
      {newOpen && (
        <NewTransferDialog
          orgId={org?.id}
          warehouses={warehouses}
          products={products}
          onDone={() => {
            setNewOpen(false);
            qc.invalidateQueries({ queryKey: ["transfers"] });
          }}
          onClose={() => setNewOpen(false)}
        />
      )}

      {/* Receive Dialog */}
      {selected && (
        <ReceiveTransferDialog
          orgId={org?.id}
          transfer={selected}
          onDone={() => {
            setSelected(null);
            qc.invalidateQueries({ queryKey: ["transfers"] });
            qc.invalidateQueries({ queryKey: ["stock"] });
            qc.invalidateQueries({ queryKey: ["movements"] });
          }}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}

function NewTransferDialog({
  orgId,
  warehouses,
  products,
  onDone,
  onClose,
}: {
  orgId?: string;
  warehouses: Array<{ id: string; name: string }>;
  products: Array<{ id: string; name: string; sku: string; cost_price: number }>;
  onDone: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [fromWH, setFromWH] = useState("");
  const [toWH, setToWH] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Array<{ productId: string; quantity: number; unitCost: number }>>([
    { productId: "", quantity: 1, unitCost: 0 },
  ]);

  const addLine = () => setLines((p) => [...p, { productId: "", quantity: 1, unitCost: 0 }]);
  const removeLine = (i: number) => setLines((p) => p.filter((_, idx) => idx !== i));

  const save = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace");
      if (!fromWH || !toWH) throw new Error("Select both warehouses");
      const validLines = lines.filter((l) => l.productId && l.quantity > 0);
      if (!validLines.length) throw new Error("Add at least one product line");
      return TransferService.create(orgId, {
        fromWarehouseId: fromWH,
        toWarehouseId: toWH,
        lines: validLines,
        notes: notes || null,
      });
    },
    onSuccess: () => {
      toast.success(t("Transfer created"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-3xl max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{t("New Transfer")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>{t("From Warehouse")} *</Label>
              <Select value={fromWH} onValueChange={setFromWH}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {warehouses.map((w) => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("To Warehouse")} *</Label>
              <Select value={toWH} onValueChange={setToWH}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {warehouses.filter((w) => w.id !== fromWH).map((w) => (
                    <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Lines */}
          <div className="space-y-2">
            <Label>{t("Products")}</Label>
            {lines.map((line, i) => (
              <div key={i} className="flex items-center gap-2">
                <Select
                  value={line.productId}
                  onValueChange={(v) => {
                    const p = products.find((x) => x.id === v);
                    setLines((prev) => prev.map((l, idx) => idx === i ? { ...l, productId: v, unitCost: p?.cost_price ?? 0 } : l));
                  }}
                >
                  <SelectTrigger className="flex-1 rounded-xl"><SelectValue placeholder={t("Product")} /></SelectTrigger>
                  <SelectContent>
                    {products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} · {p.sku}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input
                  type="number" step="0.01" min="0.01"
                  value={line.quantity}
                  onChange={(e) => setLines((prev) => prev.map((l, idx) => idx === i ? { ...l, quantity: Number(e.target.value) } : l))}
                  placeholder={t("Qty")}
                  className="w-24 rounded-xl"
                />
                <Input
                  type="number" step="0.01" min="0"
                  value={line.unitCost}
                  onChange={(e) => setLines((prev) => prev.map((l, idx) => idx === i ? { ...l, unitCost: Number(e.target.value) } : l))}
                  placeholder={t("Cost")}
                  className="w-24 rounded-xl"
                />
                {lines.length > 1 && (
                  <button type="button" onClick={() => removeLine(i)} className="rounded-lg p-2 text-muted-foreground hover:text-destructive">
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={addLine} className="rounded-full gap-1.5">
              <Plus className="size-3" /> {t("Add line")}
            </Button>
          </div>

          <div className="space-y-1.5">
            <Label>{t("Notes")}</Label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} className="rounded-xl" />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} className="rounded-full">{t("Cancel")}</Button>
            <Button type="submit" disabled={save.isPending} className="rounded-full">
              {save.isPending ? t("Creating…") : t("Create Transfer")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReceiveTransferDialog({
  orgId,
  transfer,
  onDone,
  onClose,
}: {
  orgId?: string;
  transfer: Transfer;
  onDone: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const { data: lines = [] } = useQuery({
    queryKey: ["transfer-lines", transfer.id],
    queryFn: () => TransferService.getLines(transfer.id),
  });

  const [received, setReceived] = useState<Record<string, number>>({});

  const save = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace");
      const lineData = lines.map((l) => ({
        lineId: l.id,
        quantityReceived: received[l.id] ?? l.quantity,
      }));
      return TransferService.receive(transfer.id, lineData);
    },
    onSuccess: () => {
      toast.success(t("Transfer received"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-3xl max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{t("Receive Transfer")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {lines.map((l) => (
            <div key={l.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
              <div className="flex-1">
                <div className="font-medium">{l.products?.name ?? l.product_id}</div>
                <div className="text-xs text-muted-foreground">Ordered: {l.quantity}</div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">{t("Received")}</Label>
                <Input
                  type="number" step="0.01" min="0" max={l.quantity}
                  value={received[l.id] ?? l.quantity}
                  onChange={(e) => setReceived((p) => ({ ...p, [l.id]: Number(e.target.value) }))}
                  className="w-24 rounded-xl"
                />
              </div>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} className="rounded-full">{t("Cancel")}</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending || lines.length === 0} className="rounded-full">
            {save.isPending ? t("Receiving…") : t("Confirm Receipt")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
