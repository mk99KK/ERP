/**
 * Transfer Engine — Multi-step warehouse transfer workflow.
 *
 * State machine:
 *   draft → requested → approved → shipped → received → completed
 *                                           ↘ cancelled (from any state before shipped)
 *
 * Stock impact:
 *   "shipped"  → MovementEngine("transfer_out") from source warehouse
 *              → Stock.inTransitQty++ on destination
 *   "received" → MovementEngine("transfer_in") to destination warehouse
 *              → Stock.inTransitQty-- on destination
 */

import { connectDB } from "../db";
import {
  StockTransfer,
  StockTransferLine,
  Stock,
} from "../db/schemas/inventory";
import { MovementEngine } from "./movement-engine";
import { eventBus } from "../events/bus";
import { nextNumber } from "../sequences/generator";

export interface CreateTransferInput {
  orgId: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  lines: Array<{
    productId: string;
    quantity: number;
    unitCost?: number;
    batchId?: string | null;
    notes?: string | null;
  }>;
  notes?: string | null;
  createdBy: string;
}

export class TransferEngine {
  /** Create a draft transfer */
  static async create(input: CreateTransferInput): Promise<string> {
    await connectDB();

    const { orgId, fromWarehouseId, toWarehouseId, lines, notes, createdBy } = input;

    if (fromWarehouseId === toWarehouseId) {
      throw new Error("Source and destination warehouses must be different");
    }
    if (!lines.length) throw new Error("Transfer must have at least one line");

    const transferNumber = await nextNumber(orgId, "transfer");

    const doc = await StockTransfer.create({
      organizationId: orgId,
      transferNumber,
      fromWarehouseId,
      toWarehouseId,
      status: "draft",
      notes: notes ?? null,
      requestedBy: createdBy,
      createdBy,
    });

    const transferId = doc._id.toString();

    // Create lines
    await StockTransferLine.insertMany(
      lines.map((l) => ({
        organizationId: orgId,
        transferId,
        productId: l.productId,
        quantity: l.quantity,
        quantityReceived: 0,
        unitCost: l.unitCost ?? 0,
        batchId: l.batchId ?? null,
        notes: l.notes ?? null,
      })),
    );

    return transferId;
  }

  /** Request approval (draft → requested) */
  static async request(transferId: string, orgId: string, userId: string): Promise<void> {
    await connectDB();
    const doc = await TransferEngine._getTransfer(transferId, orgId, "draft");
    doc.status = "requested";
    doc.requestedBy = userId;
    await doc.save();
    eventBus.safeEmit("transfer.requested", { orgId, transferId });
  }

  /** Approve a requested transfer (requested → approved) */
  static async approve(transferId: string, orgId: string, userId: string): Promise<void> {
    await connectDB();
    const doc = await TransferEngine._getTransfer(transferId, orgId, "requested");
    doc.status = "approved";
    doc.approvedBy = userId;
    doc.approvedAt = new Date();
    await doc.save();
    eventBus.safeEmit("transfer.approved", { orgId, transferId });
  }

  /**
   * Ship a transfer (approved → shipped).
   * Creates transfer_out movements from source warehouse.
   * Marks stock as in-transit at destination.
   */
  static async ship(transferId: string, orgId: string, userId: string): Promise<void> {
    await connectDB();
    const doc = await TransferEngine._getTransfer(transferId, orgId, "approved");

    const lines = await StockTransferLine.find({
      organizationId: orgId, transferId,
    }).lean();

    // Create transfer_out movements for each line
    for (const line of lines) {
      await MovementEngine.create({
        orgId,
        productId: line.productId,
        warehouseId: doc.fromWarehouseId,
        type: "transfer_out",
        quantity: line.quantity,
        unitCost: line.unitCost ?? 0,
        referenceType: "stock_transfer",
        referenceId: transferId,
        notes: `Transfer to warehouse ${doc.toWarehouseId}`,
        createdBy: userId,
        batchId: line.batchId ?? null,
        allowNegative: false,
      });

      // Mark as in-transit at destination
      await Stock.findOneAndUpdate(
        { organizationId: orgId, productId: line.productId, warehouseId: doc.toWarehouseId },
        {
          $inc: { inTransitQty: line.quantity },
          $set: { updatedAt: new Date() },
        },
        { upsert: true },
      );
    }

    doc.status = "shipped";
    doc.shippedBy = userId;
    doc.shippedAt = new Date();
    await doc.save();

    eventBus.safeEmit("transfer.shipped", { orgId, transferId });
  }

  /**
   * Receive a transfer (shipped → received → completed).
   * Creates transfer_in movements for destination warehouse.
   * Clears in-transit quantities.
   * Supports partial receipt via quantityReceived per line.
   */
  static async receive(
    transferId: string,
    orgId: string,
    userId: string,
    receivedLines: Array<{ lineId: string; quantityReceived: number }>,
  ): Promise<void> {
    await connectDB();
    const doc = await TransferEngine._getTransfer(transferId, orgId, "shipped");

    for (const { lineId, quantityReceived } of receivedLines) {
      const line = await StockTransferLine.findOne({
        _id: lineId, organizationId: orgId, transferId,
      });
      if (!line) continue;

      const qty = Math.min(quantityReceived, line.quantity - line.quantityReceived);
      if (qty <= 0) continue;

      // Transfer in to destination
      await MovementEngine.create({
        orgId,
        productId: line.productId,
        warehouseId: doc.toWarehouseId,
        type: "transfer_in",
        quantity: qty,
        unitCost: line.unitCost ?? 0,
        referenceType: "stock_transfer",
        referenceId: transferId,
        notes: `Received from warehouse ${doc.fromWarehouseId}`,
        createdBy: userId,
        batchId: line.batchId ?? null,
      });

      // Reduce in-transit at destination
      await Stock.findOneAndUpdate(
        { organizationId: orgId, productId: line.productId, warehouseId: doc.toWarehouseId },
        {
          $inc: { inTransitQty: -qty },
          $set: { updatedAt: new Date() },
        },
      );

      line.quantityReceived = line.quantityReceived + qty;
      await line.save();
    }

    doc.status = "received";
    doc.receivedBy = userId;
    doc.receivedAt = new Date();
    await doc.save();

    // Auto-complete if all lines fully received
    const allLines = await StockTransferLine.find({ organizationId: orgId, transferId }).lean();
    const fullyReceived = allLines.every((l) => l.quantityReceived >= l.quantity);

    if (fullyReceived) {
      doc.status = "completed";
      doc.completedAt = new Date();
      await doc.save();
    }

    eventBus.safeEmit("transfer.received", { orgId, transferId });
  }

  /** Cancel a transfer (draft/requested/approved only) */
  static async cancel(
    transferId: string,
    orgId: string,
    userId: string,
    reason?: string,
  ): Promise<void> {
    await connectDB();
    const doc = await StockTransfer.findOne({
      _id: transferId,
      organizationId: orgId,
      status: { $in: ["draft", "requested", "approved"] },
    });
    if (!doc) throw new Error("Transfer not found or cannot be cancelled at this stage");

    doc.status = "cancelled";
    doc.cancelledBy = userId;
    doc.cancelledAt = new Date();
    doc.cancelReason = reason ?? null;
    await doc.save();

    eventBus.safeEmit("transfer.cancelled", { orgId, transferId });
  }

  private static async _getTransfer(
    transferId: string,
    orgId: string,
    expectedStatus: string,
  ) {
    const doc = await StockTransfer.findOne({
      _id: transferId,
      organizationId: orgId,
      status: expectedStatus,
    });
    if (!doc) {
      throw new Error(
        `Transfer not found or is not in "${expectedStatus}" status. ` +
        `It may have already been moved to the next step.`,
      );
    }
    return doc;
  }
}
