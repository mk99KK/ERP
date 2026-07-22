/**
 * Reservation Engine — Soft-locks inventory before physical movement.
 *
 * Usage flow:
 *   Sales Order created  → reserve(quantity)   → Stock.reservedQty++
 *   Invoice confirmed    → fulfill(reservationId) → MovementEngine.create("out")
 *   Order cancelled      → release(reservationId) → Stock.reservedQty--
 *
 * Available-to-Promise (ATP) = Stock.quantity - Stock.reservedQty
 */

import { connectDB } from "../db";
import { Stock, StockReservation } from "../db/schemas/inventory";
import { MovementEngine } from "./movement-engine";
import { eventBus } from "../events/bus";

export interface ReserveInput {
  orgId: string;
  productId: string;
  warehouseId: string;
  quantity: number;
  referenceType: string;   // "sales_order" | "invoice" | "transfer"
  referenceId: string;
  expiresAt?: Date | null;
  createdBy: string;
}

export class ReservationEngine {
  /**
   * Reserve stock (soft allocation).
   * Checks available-to-promise before reserving.
   */
  static async reserve(input: ReserveInput): Promise<string> {
    await connectDB();

    const { orgId, productId, warehouseId, quantity, referenceType, referenceId, createdBy } = input;

    // Read current stock
    const stock = await Stock.findOne({
      organizationId: orgId, productId, warehouseId,
    }).lean();

    const onHand = stock?.quantity ?? 0;
    const reserved = stock?.reservedQty ?? 0;
    const available = onHand - reserved;

    if (available < quantity) {
      throw new Error(
        `Insufficient available stock. On Hand: ${onHand}, Already Reserved: ${reserved}, ` +
        `Available: ${available}, Requested: ${quantity}`,
      );
    }

    // Create reservation record
    const doc = await StockReservation.create({
      organizationId: orgId,
      productId,
      warehouseId,
      quantity,
      referenceType,
      referenceId,
      expiresAt: input.expiresAt ?? null,
      status: "active",
      createdBy,
    });

    // Increment reservedQty on cached stock
    await Stock.findOneAndUpdate(
      { organizationId: orgId, productId, warehouseId },
      { $inc: { reservedQty: quantity }, $set: { updatedAt: new Date() } },
      { upsert: true },
    );

    eventBus.safeEmit("stock.reserved", {
      orgId, productId, warehouseId, quantity, referenceType, referenceId,
    });

    return doc._id.toString();
  }

  /**
   * Release a reservation (order cancelled / quotation expired).
   * Decrements reservedQty WITHOUT creating a stock movement.
   */
  static async release(reservationId: string, orgId: string): Promise<void> {
    await connectDB();

    const doc = await StockReservation.findOne({
      _id: reservationId, organizationId: orgId, status: "active",
    });

    if (!doc) throw new Error("Active reservation not found");

    doc.status = "cancelled";
    doc.cancelledAt = new Date();
    await doc.save();

    await Stock.findOneAndUpdate(
      { organizationId: orgId, productId: doc.productId, warehouseId: doc.warehouseId },
      { $inc: { reservedQty: -doc.quantity }, $set: { updatedAt: new Date() } },
    );

    eventBus.safeEmit("stock.reservation_released", {
      orgId, reservationId,
      productId: doc.productId,
      warehouseId: doc.warehouseId,
      quantity: doc.quantity,
    });
  }

  /**
   * Fulfill a reservation — converts it to an actual "out" movement.
   * Called when a sales invoice is confirmed / delivery is dispatched.
   */
  static async fulfill(
    reservationId: string,
    orgId: string,
    createdBy: string,
    opts?: { unitCost?: number; notes?: string },
  ): Promise<void> {
    await connectDB();

    const doc = await StockReservation.findOne({
      _id: reservationId, organizationId: orgId, status: "active",
    });

    if (!doc) throw new Error("Active reservation not found");

    // Create the actual stock movement
    await MovementEngine.create({
      orgId,
      productId: doc.productId,
      warehouseId: doc.warehouseId,
      type: "out",
      quantity: doc.quantity,
      unitCost: opts?.unitCost ?? 0,
      referenceType: doc.referenceType,
      referenceId: doc.referenceId,
      notes: opts?.notes ?? "Fulfilled from reservation",
      createdBy,
      allowNegative: false,
    });

    // Mark reservation fulfilled and release the lock
    doc.status = "fulfilled";
    doc.fulfilledAt = new Date();
    await doc.save();

    await Stock.findOneAndUpdate(
      { organizationId: orgId, productId: doc.productId, warehouseId: doc.warehouseId },
      { $inc: { reservedQty: -doc.quantity }, $set: { updatedAt: new Date() } },
    );

    eventBus.safeEmit("stock.reservation_fulfilled", {
      orgId, reservationId,
      productId: doc.productId,
      warehouseId: doc.warehouseId,
      quantity: doc.quantity,
    });
  }

  /**
   * Get all active reservations for a reference (e.g. a sales order).
   */
  static async listByReference(
    orgId: string,
    referenceType: string,
    referenceId: string,
  ) {
    await connectDB();
    return StockReservation.find({
      organizationId: orgId, referenceType, referenceId, status: "active",
    }).lean();
  }

  /**
   * Get available-to-promise for a product/warehouse.
   * ATP = onHand - reserved
   */
  static async getAvailable(orgId: string, productId: string, warehouseId: string) {
    await connectDB();
    const stock = await Stock.findOne({
      organizationId: orgId, productId, warehouseId,
    }).lean();
    const onHand = stock?.quantity ?? 0;
    const reserved = stock?.reservedQty ?? 0;
    return { onHand, reserved, available: onHand - reserved };
  }
}
