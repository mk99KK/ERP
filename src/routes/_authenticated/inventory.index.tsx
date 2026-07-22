import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCurrentOrg } from "@/lib/orgs";
import { ProductService, CategoryService, SupplierService, type Product } from "@/lib/inventory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Search, Pencil, Trash2, Package, Upload } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/inventory/")({ component: ProductsPage });

function ProductsPage() {
  const qc = useQueryClient();
  const { t } = useI18n();
  const { data: org } = useQuery({ queryKey: ["current-org"], queryFn: fetchCurrentOrg });
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const { data: products = [], isLoading } = useQuery({
    enabled: !!org,
    queryKey: ["products", org?.id],
    queryFn: () => ProductService.list(org!.id),
  });
  const { data: categories = [] } = useQuery({
    enabled: !!org,
    queryKey: ["categories", org?.id],
    queryFn: () => CategoryService.list(org!.id),
  });
  const { data: suppliers = [] } = useQuery({
    enabled: !!org,
    queryKey: ["suppliers", org?.id],
    queryFn: () => SupplierService.list(org!.id),
  });

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return products.filter(
      (p) =>
        (statusFilter === "all" || (statusFilter === "active" ? p.is_active : !p.is_active)) &&
        (s === "" ||
          [p.name, p.sku, p.barcode].filter(Boolean).some((v) => v!.toLowerCase().includes(s))),
    );
  }, [products, q, statusFilter]);

  const del = useMutation({
    mutationFn: ProductService.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success(t("Product removed"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="soft-card flex flex-wrap items-center gap-3 p-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("Search name, SKU, barcode…")}
            className="h-10 rounded-full border-border bg-surface ps-9"
          />
        </div>
        <Select
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}
        >
          <SelectTrigger className="h-10 w-[160px] rounded-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("All products")}</SelectItem>
            <SelectItem value="active">{t("Active")}</SelectItem>
            <SelectItem value="inactive">{t("Inactive")}</SelectItem>
          </SelectContent>
        </Select>
        <Dialog
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (!o) setEditing(null);
          }}
        >
          <DialogTrigger asChild>
            <Button className="ms-auto h-10 rounded-full">
              <Plus className="me-1 size-4" /> {t("New product")}
            </Button>
          </DialogTrigger>
          <ProductDialog
            orgId={org?.id}
            editing={editing}
            categories={categories}
            suppliers={suppliers}
            onDone={() => {
              setOpen(false);
              setEditing(null);
            }}
          />
        </Dialog>
      </div>

      <div className="soft-card overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">{t("Loading")}</div>
        ) : filtered.length === 0 ? (
          <div className="p-14 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-surface-2">
              <Package className="size-5" />
            </div>
            <h4 className="mt-4 font-medium">
              {products.length === 0 ? t("No products yet") : t("No matches")}
            </h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {products.length === 0
                ? t("Add your first product to build the catalog.")
                : t("Try a different search or filter.")}
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 text-start font-medium">{t("Product")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("SKU")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Cost")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Price")}</th>
                <th className="px-5 py-3 text-start font-medium">{t("Status")}</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>

            <tbody>
              {filtered.map((p) => (
                <tr key={p.id} className="border-t border-border/60 hover:bg-surface">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <ProductThumb path={p.image_url} />
                      <div>
                        <div className="font-medium">{p.name}</div>
                        {p.barcode && (
                          <div className="text-xs text-muted-foreground">{p.barcode}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-muted-foreground">{p.sku}</td>
                  <td className="px-5 py-3 text-muted-foreground">
                    {Number(p.cost_price).toFixed(2)}
                  </td>
                  <td className="px-5 py-3">{Number(p.sale_price).toFixed(2)}</td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${p.is_active ? "bg-success/15 text-success-foreground" : "bg-muted text-muted-foreground"}`}
                    >
                      {p.is_active ? t("Active") : t("Inactive")}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => {
                        setEditing(p);
                        setOpen(true);
                      }}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-accent"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <button
                      onClick={() => del.mutate(p.id)}
                      className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function ProductThumb({ path }: { path: string | null }) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!path) return;
    ProductService.signedUrl(path)
      .then(setUrl)
      .catch(() => setUrl(null));
  }, [path]);
  return (
    <div className="grid size-10 place-items-center overflow-hidden rounded-lg bg-surface-2">
      {url ? (
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        <Package className="size-4 text-muted-foreground" />
      )}
    </div>
  );
}

function ProductDialog({
  orgId,
  editing,
  categories,
  suppliers,
  onDone,
}: {
  orgId?: string;
  editing: Product | null;
  categories: Array<{ id: string; name: string }>;
  suppliers: Array<{ id: string; name: string }>;
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const { t } = useI18n();
  const [form, setForm] = useState({
    sku: editing?.sku ?? "",
    name: editing?.name ?? "",
    description: editing?.description ?? "",
    unit: editing?.unit ?? "unit",
    barcode: editing?.barcode ?? "",
    cost_price: editing?.cost_price ?? 0,
    sale_price: editing?.sale_price ?? 0,
    low_stock_threshold: editing?.low_stock_threshold ?? 0,
    category_id: editing?.category_id ?? "",
    supplier_id: editing?.supplier_id ?? "",
    is_active: editing?.is_active ?? true,
    image_url: editing?.image_url ?? "",
  });
  const [uploading, setUploading] = useState(false);

  async function handleFile(f: File) {
    if (!orgId) return;
    setUploading(true);
    try {
      const path = await ProductService.uploadImage(orgId, f);
      setForm((s) => ({ ...s, image_url: path }));
      toast.success("Image uploaded");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!orgId) throw new Error("No workspace");
      const payload = {
        ...form,
        category_id: form.category_id || null,
        supplier_id: form.supplier_id || null,
        image_url: form.image_url || null,
      };
      if (editing) await ProductService.update(editing.id, payload);
      else await ProductService.create(orgId, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success(editing ? t("Product updated") : t("Product added"));
      onDone();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <DialogContent className="rounded-3xl max-w-2xl">
      <DialogHeader>
        <DialogTitle className="font-display text-2xl">
          {editing ? t("Edit") : t("New")} {t("Product").toLowerCase()}
        </DialogTitle>
      </DialogHeader>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>SKU *</Label>
            <Input
              required
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Name *</Label>
            <Input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Unit</Label>
            <Input
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Barcode</Label>
            <Input
              value={form.barcode}
              onChange={(e) => setForm({ ...form, barcode: e.target.value })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Cost price</Label>
            <Input
              type="number"
              step="0.01"
              value={form.cost_price}
              onChange={(e) => setForm({ ...form, cost_price: Number(e.target.value) })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Sale price</Label>
            <Input
              type="number"
              step="0.01"
              value={form.sale_price}
              onChange={(e) => setForm({ ...form, sale_price: Number(e.target.value) })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Low stock threshold</Label>
            <Input
              type="number"
              step="0.01"
              value={form.low_stock_threshold}
              onChange={(e) => setForm({ ...form, low_stock_threshold: Number(e.target.value) })}
              className="rounded-xl"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select
              value={form.category_id}
              onValueChange={(v) => setForm({ ...form, category_id: v })}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Supplier</Label>
            <Select
              value={form.supplier_id}
              onValueChange={(v) => setForm({ ...form, supplier_id: v })}
            >
              <SelectTrigger className="rounded-xl">
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                {suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Description</Label>
          <Textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="rounded-xl"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Image</Label>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border p-3 text-sm text-muted-foreground hover:bg-surface">
            <Upload className="size-4" />{" "}
            {uploading ? "Uploading…" : form.image_url ? "Replace image" : "Upload image"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.is_active}
            onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
          />
          Active
        </label>
        <DialogFooter>
          <Button type="submit" disabled={save.isPending} className="rounded-full">
            {save.isPending ? t("Saving…") : editing ? t("Save") : t("Add")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
