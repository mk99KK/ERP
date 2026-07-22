/**
 * Movement Engine — The ONLY way to change stock quantities.
 *
 * ALL other engines (Transfer, Reservation, Sales, Purchasing, Production)
 * must call MovementEngine.create() — NEVER update Stock.quantity directly.
 *
 * On every movement:
 *  1. Validates availability (unless allowNegative)
 *  2. Creates an immutable StockMovement ledger record
 *  3. Atomically updates the cached Stock counter
 *  4. Creates a CostLayer for incoming stock (FIFO/WA support)
 *  5. Emits domain events
 */

import { connectDB } from "../db";
import {
  Stock,
  StockMovement,
  CostLayer,
  ReorderRule,
} from "../db/schemas/inventory";
import { eventBus } from "../events/bus";

// ─── Types ────────────────────────────────────────────────────────────────────

export type MovementType =
  | "in"           // purchase receipt
  | "out"          // sale / shipment
  | "transfer_in"  // received from another warehouse
  | "transfer_out" // sent to another warehouse
  | "adjustment"   // manual correction (signed qty)
  | "return_in"    // customer return (back to stock)
  | "return_out"   // supplier return (out of stock)
  | "consume"      // production: raw material consumed
  | "produce"      // production: finished good produced
  | "damaged"      // damage write-off
  | "expired"      // expiry write-off
  | "count_in"     // stock count surplus
  | "count_out";   // stock count deficit

/** +1 = increases stock, -1 = decreases stock */
const DIRECTION: Record<MovementType, 1 | -1> = {
  in: 1,
  transfer_in: 1,
  return_in: 1,
  produce: 1,
  count_in: 1,
  adjustment: 1,   // handled as signed; engine receives signed qty for adjustment
  out: -1,
  transfer_out: -1,
  return_out: -1,
  consume: -1,
  damaged: -1,
  expired: -1,
  count_out: -1,
};

/** Types that generate cost layers (stock coming IN with a cost) */
const CREATES_COST_LAYER = new Set<MovementType>([
  "in", "transfer_in", "return_in", "produce", "count_in",
]);

export interface CreateMovementInput {
  orgId: string;
  productId: string;
  warehouseId: string;
  type: MovementType;
  /** Always positive — direction is determined by type. Exception: "adjustment" can be negative signed. */
  quantity: number;
  unitCost?: number;
  referenceType?: string | null;
  referenceId?: string | null;
  notes?: string | null;
  reason?: string | null;
  createdBy: string;
  batchId?: string | null;
  binId?: string | null;
  serialNumbers?: string[];
  /** Allow stock to go below 0 (e.g. backorders). Default: false */
  allowNegative?: boolean;
}

export interface MovementResult {
  id: string;
  type: MovementType;
  productId: string;
  warehouseId: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  quantityBefore: number;
  quantityAfter: number;
  referenceType: string | null;
  referenceId: string | null;
  createdAt: Date;
}

// ─── Engine ───────────────────────────────────────────────────────────────────

export class MovementEngine {
  /**
   * Create a stock movement. This is the SINGLE entry point for all
   * stock quantity changes in the system.
   */
  static async create(input: CreateMovementInput): Promise<MovementResult> {
    await connectDB();

    const {
      orgId, productId, warehouseId, type,
      unitCost = 0, referenceType = null, referenceId = null,
      notes = null, reason = null, createdBy,
      batchId = null, binId = null, serialNumbers = [],
      allowNegative = false,
    } = input;

    let { quantity } = input;

    // For "adjustment" type, quantity can be signed (negative = reduction)
    let effectiveDelta: number;
    if (type === "adjustment") {
      // quantity can be negative for adjustment
      effectiveDelta = quantity; // signed
      quantity = Math.abs(quantity);
    } else {
      if (quantity <= 0) throw new Error("Quantity must be positive");
      effectiveDelta = DIRECTION[type] * quantity;
    }

    // ── 1. Read current cached stock ─────────────────────────────────────────
    const currentStock = await Stock.findOne({
      organizationId: orgId,
      productId,
      warehouseId,
    }).lean();

    const quantityBefore = currentStock?.quantity ?? 0;
    const quantityAfter = quantityBefore + effectiveDelta;

    // ── 2. Guard: prevent negative stock ─────────────────────────────────────
    if (!allowNegative && quantityAfter < 0) {
      throw new Error(
        `Insufficient stock for product. Available: ${quantityBefore.toFixed(2)}, ` +
        `Requested: ${Math.abs(effectiveDelta).toFixed(2)}`,
      );
    }

    const totalCost = unitCost * quantity;

    // ── 3. Write immutable ledger record ──────────────────────────────────────
    const movement = await StockMovement.create({
      organizationId: orgId,
      productId,
      warehouseId,
      binId,
      batchId,
      serialNumbers,
      type,
      quantity: Math.abs(quantity),
      unitCost,
      totalCost,
      quantityBefore,
      quantityAfter,
      referenceType,
      referenceId,
      notes,
      reason,
      createdBy,
    });

    // ── 4. Atomic update of cached stock counter ──────────────────────────────
    await Stock.findOneAndUpdate(
      { organizationId: orgId, productId, warehouseId },
      {
        $inc: { quantity: effectiveDelta },
        $set: { updatedAt: new Date() },
      },
      { upsert: true, new: true },
    );

    // ── 5. Create cost layer for incoming stock ───────────────────────────────
    if (CREATES_COST_LAYER.has(type) && unitCost > 0) {
      await CostLayer.create({
        organizationId: orgId,
        productId,
        warehouseId,
        movementId: movement._id.toString(),
        batchId,
        quantityIn: quantity,
        quantityRemaining: quantity,
        unitCost,
        totalCost,
        referenceType,
        referenceId,
        isExhausted: false,
      });
    }

    // ── 6. Check reorder rules ────────────────────────────────────────────────
    if (effectiveDelta < 0 && quantityAfter >= 0) {
      MovementEngine._checkReorder(orgId, productId, warehouseId, quantityAfter).catch(
        () => { /* non-blocking */ },
      );
    }

    // ── 7. Emit domain event ──────────────────────────────────────────────────
    eventBus.safeEmit("stock.moved", {
      orgId,
      movementId: movement._id.toString(),
      productId,
      warehouseId,
      type,
      quantity: Math.abs(quantity),
      delta: effectiveDelta,
      quantityBefore,
      quantityAfter,
      referenceType,
      referenceId,
    });

    return {
      id: movement._id.toString(),
      type,
      productId,
      warehouseId,
      quantity: Math.abs(quantity),
      unitCost,
      totalCost,
      quantityBefore,
      quantityAfter,
      referenceType,
      referenceId,
      createdAt: movement.createdAt,
    };
  }

  /** Check if stock fell below reorder point and emit notification event */
  private static async _checkReorder(
    orgId: string,
    productId: string,
    warehouseId: string,
    currentQty: number,
  ) {
    const rule = await ReorderRule.findOne({
      organizationId: orgId,
      productId,
      $or: [{ warehouseId }, { warehouseId: null }],
      isActive: true,
      deletedAt: null,
    }).lean();

    if (rule && currentQty <= rule.minQuantity) {
      eventBus.safeEmit("stock.reorder_triggered", {
        orgId,
        productId,
        warehouseId,
        currentQty,
        minQty: rule.minQuantity,
        reorderQty: rule.reorderQuantity,
        preferredSupplierId: rule.preferredSupplierId,
      });
    }
  }
}
