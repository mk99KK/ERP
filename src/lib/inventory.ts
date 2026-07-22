import {
  getCategoriesFn,
  createCategoryFn,
  updateCategoryFn,
  deleteCategoryFn,
  getSuppliersFn,
  createSupplierFn,
  updateSupplierFn,
  deleteSupplierFn,
  getWarehousesFn,
  createWarehouseFn,
  updateWarehouseFn,
  deleteWarehouseFn,
  getProductsFn,
  createProductFn,
  updateProductFn,
  deleteProductFn,
  getStockWithJoinsFn,
  adjustStockFn,
  deleteStockFn,
  getStockMovementsFn,
  getInventoryValuationFn,
  getTransfersFn,
  getTransferLinesFn,
  createTransferFn,
  advanceTransferFn,
  receiveTransferFn,
  getStockCountsFn,
  createStockCountFn,
  getReorderRulesFn,
  upsertReorderRuleFn,
} from "./server-functions/inventory";

// ─── Types ────────────────────────────────────────────────────────────────────

export type Category = {
  id: string;
  organization_id: string;
  parent_id: string | null;
  name: string;
  code: string | null;
  description: string | null;
  created_at: string;
};

export type Supplier = {
  id: string;
  organization_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  is_active: boolean;
  payment_terms: number;
  created_at: string;
};

export type Warehouse = {
  id: string;
  organization_id: string;
  name: string;
  code: string | null;
  address: string | null;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
};

export type Product = {
  id: string;
  organization_id: string;
  category_id: string | null;
  supplier_id: string | null;
  sku: string;
  name: string;
  description: string | null;
  unit: string;
  barcode: string | null;
  cost_price: number;
  sale_price: number;
  low_stock_threshold: number;
  image_url: string | null;
  is_active: boolean;
  track_stock: boolean;
  track_serials: boolean;
  track_batches: boolean;
  valuation_method: "fifo" | "lifo" | "weighted_average" | "standard";
  created_at: string;
};

export type StockRow = {
  id: string;
  product_id: string;
  warehouse_id: string;
  quantity: number;
  reserved_qty: number;
  available_qty: number;
  in_transit_qty: number;
  products: { id: string; name: string; sku: string; cost_price: number; low_stock_threshold: number } | null;
  warehouses: { id: string; name: string } | null;
};

export type StockMovementRow = {
  id: string;
  product_id: string;
  warehouse_id: string;
  type: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  quantity_before: number;
  quantity_after: number;
  reference_type: string | null;
  reference_id: string | null;
  notes: string | null;
  reason: string | null;
  created_by: string;
  created_at: string;
  products: { name: string; sku: string } | null;
  warehouses: { name: string } | null;
};

export type TransferStatus =
  | "draft" | "requested" | "approved" | "shipped" | "received" | "completed" | "cancelled";

export type Transfer = {
  id: string;
  transfer_number: string;
  from_warehouse_id: string;
  to_warehouse_id: string;
  status: TransferStatus;
  notes: string | null;
  created_at: string;
  shipped_at: string | null;
  completed_at: string | null;
};

export type TransferLine = {
  id: string;
  transfer_id: string;
  product_id: string;
  quantity: number;
  quantity_received: number;
  unit_cost: number;
  notes: string | null;
  products: { name: string; sku: string } | null;
};

export type StockCount = {
  id: string;
  count_number: string;
  warehouse_id: string;
  type: "full" | "cycle";
  status: "draft" | "in_progress" | "completed" | "cancelled";
  notes: string | null;
  created_at: string;
};

// ─── Category Service ─────────────────────────────────────────────────────────
export const CategoryService = {
  list: async (_orgId: string): Promise<Category[]> =>
    getCategoriesFn() as unknown as Promise<Category[]>,
  create: async (_orgId: string, v: Partial<Category>) =>
    createCategoryFn({ data: v as Record<string, unknown> }),
  update: async (id: string, v: Partial<Category>) =>
    updateCategoryFn({ data: { id, updates: v as Record<string, unknown> } }),
  remove: async (id: string) =>
    deleteCategoryFn({ data: id }),
};

// ─── Supplier Service ─────────────────────────────────────────────────────────
export const SupplierService = {
  list: async (_orgId: string): Promise<Supplier[]> =>
    getSuppliersFn() as unknown as Promise<Supplier[]>,
  create: async (_orgId: string, v: Partial<Supplier>) =>
    createSupplierFn({ data: v as Record<string, unknown> }),
  update: async (id: string, v: Partial<Supplier>) =>
    updateSupplierFn({ data: { id, updates: v as Record<string, unknown> } }),
  remove: async (id: string) =>
    deleteSupplierFn({ data: id }),
};

// ─── Warehouse Service ────────────────────────────────────────────────────────
export const WarehouseService = {
  list: async (_orgId: string): Promise<Warehouse[]> =>
    getWarehousesFn() as unknown as Promise<Warehouse[]>,
  create: async (_orgId: string, v: Partial<Warehouse>) =>
    createWarehouseFn({ data: v as Record<string, unknown> }),
  update: async (id: string, v: Partial<Warehouse>) =>
    updateWarehouseFn({ data: { id, updates: v as Record<string, unknown> } }),
  remove: async (id: string) =>
    deleteWarehouseFn({ data: id }),
};

// ─── Product Service ──────────────────────────────────────────────────────────
export const ProductService = {
  list: async (_orgId: string): Promise<Product[]> =>
    getProductsFn() as unknown as Promise<Product[]>,
  create: async (_orgId: string, v: Partial<Product>) =>
    createProductFn({ data: v as Record<string, unknown> }),
  update: async (id: string, v: Partial<Product>) =>
    updateProductFn({ data: { id, updates: v as Record<string, unknown> } }),
  remove: async (id: string) =>
    deleteProductFn({ data: id }),
  uploadImage: async (_orgId: string, _file: File): Promise<string> => {
    return "placeholder_image.png";
  },
  signedUrl: async (path: string): Promise<string> => path,
};

// ─── Stock Service ────────────────────────────────────────────────────────────
export const StockService = {
  listWithJoins: async (_orgId: string): Promise<StockRow[]> =>
    getStockWithJoinsFn() as unknown as Promise<StockRow[]>,

  /** Adjust stock by a signed delta (+N or -N) via the Movement Engine */
  adjust: async (
    _orgId: string,
    productId: string,
    warehouseId: string,
    quantity: number,
    reason: string,
    unitCost?: number,
  ) =>
    adjustStockFn({ data: { productId, warehouseId, quantity, reason, unitCost } }),

  /** @deprecated Use StockService.adjust instead */
  upsert: async (_orgId: string, product_id: string, warehouse_id: string, quantity: number) =>
    adjustStockFn({
      data: { productId: product_id, warehouseId: warehouse_id, quantity, reason: "Manual upsert via UI" },
    }),

  remove: async (id: string) => deleteStockFn({ data: id }),
};

// ─── Movement Service ─────────────────────────────────────────────────────────
export const MovementService = {
  list: async (
    _orgId: string,
    filters?: { productId?: string; warehouseId?: string; type?: string; from?: string; to?: string },
  ): Promise<StockMovementRow[]> =>
    getStockMovementsFn({ data: filters ?? {} }) as unknown as Promise<StockMovementRow[]>,
};

// ─── Valuation Service ────────────────────────────────────────────────────────
export const ValuationService = {
  getOrgValuation: async (_orgId: string) => getInventoryValuationFn(),
};

// ─── Transfer Service ─────────────────────────────────────────────────────────
export const TransferService = {
  list: async (_orgId: string): Promise<Transfer[]> =>
    getTransfersFn() as unknown as Promise<Transfer[]>,

  getLines: async (transferId: string): Promise<TransferLine[]> =>
    getTransferLinesFn({ data: transferId }) as unknown as Promise<TransferLine[]>,

  create: async (
    _orgId: string,
    v: {
      fromWarehouseId: string;
      toWarehouseId: string;
      lines: Array<{ productId: string; quantity: number; unitCost?: number }>;
      notes?: string | null;
    },
  ) => createTransferFn({ data: v }),

  advance: async (
    transferId: string,
    action: "request" | "approve" | "ship" | "cancel",
    reason?: string,
  ) => advanceTransferFn({ data: { transferId, action, reason } }),

  receive: async (
    transferId: string,
    lines: Array<{ lineId: string; quantityReceived: number }>,
  ) => receiveTransferFn({ data: { transferId, lines } }),
};

// ─── Stock Count Service ──────────────────────────────────────────────────────
export const StockCountService = {
  list: async (_orgId: string): Promise<StockCount[]> =>
    getStockCountsFn() as unknown as Promise<StockCount[]>,

  create: async (
    _orgId: string,
    v: { warehouseId: string; type?: "full" | "cycle"; notes?: string | null },
  ) => createStockCountFn({ data: v }),
};

// ─── Reorder Service ──────────────────────────────────────────────────────────
export const ReorderService = {
  list: async (_orgId: string) => getReorderRulesFn(),

  upsert: async (
    _orgId: string,
    v: {
      productId: string;
      warehouseId?: string | null;
      minQuantity: number;
      maxQuantity?: number;
      reorderQuantity: number;
      leadTimeDays?: number;
    },
  ) => upsertReorderRuleFn({ data: v }),
};
