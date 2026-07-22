/**
 * Valuation Engine — Calculates inventory value using cost layers.
 *
 * Supports:
 *  - FIFO (First In, First Out) — oldest layers consumed first
 *  - LIFO (Last In, First Out) — newest layers consumed first
 *  - Weighted Average — total value / total quantity
 *  - Standard Cost — fixed cost per unit (from Product.costPrice)
 *
 * Cost layers are created by MovementEngine on every "in" movement.
 * Outgoing movements consume layers in order (FIFO/LIFO) and mark
 * exhausted layers with isExhausted = true.
 */

import { connectDB } from "../db";
import { CostLayer, Stock, Product } from "../db/schemas/inventory";

export type ValuationMethod = "fifo" | "lifo" | "weighted_average" | "standard";

export interface StockValuation {
  productId: string;
  warehouseId: string;
  quantity: number;
  unitCost: number;
  totalValue: number;
  method: ValuationMethod;
}

export interface OrgValuationSummary {
  totalValue: number;
  productCount: number;
  items: StockValuation[];
}

export class ValuationEngine {
  /**
   * Get the unit cost of outgoing stock using FIFO.
   * Returns the cost and consumes layers (marks partially/fully exhausted).
   */
  static async getCostFIFO(
    orgId: string,
    productId: string,
    warehouseId: string,
    quantity: number,
    consumeLayers = false,
  ): Promise<{ unitCost: number; totalCost: number }> {
    await connectDB();

    const layers = await CostLayer.find({
      organizationId: orgId,
      productId,
      warehouseId,
      isExhausted: false,
    })
      .sort({ createdAt: 1 }) // oldest first
      .lean();

    return ValuationEngine._consumeLayers(layers, quantity, consumeLayers, "fifo");
  }

  /**
   * Get the unit cost of outgoing stock using LIFO.
   */
  static async getCostLIFO(
    orgId: string,
    productId: string,
    warehouseId: string,
    quantity: number,
    consumeLayers = false,
  ): Promise<{ unitCost: number; totalCost: number }> {
    await connectDB();

    const layers = await CostLayer.find({
      organizationId: orgId,
      productId,
      warehouseId,
      isExhausted: false,
    })
      .sort({ createdAt: -1 }) // newest first
      .lean();

    return ValuationEngine._consumeLayers(layers, quantity, consumeLayers, "lifo");
  }

  /**
   * Get the weighted average cost for a product/warehouse.
   * = Total remaining value / Total remaining quantity
   */
  static async getWeightedAvgCost(
    orgId: string,
    productId: string,
    warehouseId: string,
  ): Promise<number> {
    await connectDB();

    const result = await CostLayer.aggregate([
      {
        $match: {
          organizationId: orgId,
          productId,
          warehouseId,
          isExhausted: false,
        },
      },
      {
        $group: {
          _id: null,
          totalValue: {
            $sum: { $multiply: ["$quantityRemaining", "$unitCost"] },
          },
          totalQty: { $sum: "$quantityRemaining" },
        },
      },
    ]);

    if (!result.length || result[0].totalQty === 0) return 0;
    return result[0].totalValue / result[0].totalQty;
  }

  /**
   * Get full inventory valuation for an organization.
   * Returns per-product/warehouse breakdown and total value.
   */
  static async getOrgValuation(orgId: string): Promise<OrgValuationSummary> {
    await connectDB();

    // Get all stock entries with positive quantity
    const stocks = await Stock.find({
      organizationId: orgId,
      quantity: { $gt: 0 },
    }).lean();

    if (!stocks.length) {
      return { totalValue: 0, productCount: 0, items: [] };
    }

    // Weighted average per product/warehouse
    const layerAgg = await CostLayer.aggregate([
      {
        $match: {
          organizationId: orgId,
          isExhausted: false,
          quantityRemaining: { $gt: 0 },
        },
      },
      {
        $group: {
          _id: { productId: "$productId", warehouseId: "$warehouseId" },
          totalValue: {
            $sum: { $multiply: ["$quantityRemaining", "$unitCost"] },
          },
          totalLayerQty: { $sum: "$quantityRemaining" },
        },
      },
    ]);

    // Map layer data for fast lookup
    const layerMap = new Map<string, { totalValue: number; totalLayerQty: number }>();
    for (const row of layerAgg) {
      const key = `${row._id.productId}::${row._id.warehouseId}`;
      layerMap.set(key, { totalValue: row.totalValue, totalLayerQty: row.totalLayerQty });
    }

    // Get standard costs for fallback
    const productIds = [...new Set(stocks.map((s) => s.productId))];
    const products = await Product.find({
      _id: { $in: productIds },
      organizationId: orgId,
    })
      .select("_id costPrice valuationMethod")
      .lean();

    const productMap = new Map(
      products.map((p) => [p._id.toString(), p]),
    );

    const items: StockValuation[] = [];
    let totalValue = 0;

    for (const stock of stocks) {
      const key = `${stock.productId}::${stock.warehouseId}`;
      const layerData = layerMap.get(key);
      const product = productMap.get(stock.productId);
      const method: ValuationMethod =
        (product?.valuationMethod as ValuationMethod) ?? "weighted_average";

      let unitCost = 0;
      if (layerData && layerData.totalLayerQty > 0) {
        unitCost = layerData.totalValue / layerData.totalLayerQty;
      } else if (method === "standard" && product?.costPrice) {
        unitCost = product.costPrice;
      }

      const itemValue = stock.quantity * unitCost;
      totalValue += itemValue;

      items.push({
        productId: stock.productId,
        warehouseId: stock.warehouseId,
        quantity: stock.quantity,
        unitCost,
        totalValue: itemValue,
        method,
      });
    }

    return {
      totalValue,
      productCount: new Set(items.map((i) => i.productId)).size,
      items,
    };
  }

  /** Internal: consume cost layers in order, optionally marking them exhausted */
  private static async _consumeLayers(
    layers: Array<{
      _id: unknown;
      quantityRemaining: number;
      unitCost: number;
    }>,
    quantity: number,
    consumeLayers: boolean,
    _method: string,
  ): Promise<{ unitCost: number; totalCost: number }> {
    let remaining = quantity;
    let totalCost = 0;
    const updates: Array<{ id: unknown; newRemaining: number }> = [];

    for (const layer of layers) {
      if (remaining <= 0) break;
      const take = Math.min(remaining, layer.quantityRemaining);
      totalCost += take * layer.unitCost;
      remaining -= take;

      if (consumeLayers) {
        updates.push({
          id: layer._id,
          newRemaining: layer.quantityRemaining - take,
        });
      }
    }

    if (remaining > 0) {
      // No layers left — fallback: use last known unit cost × remaining
      const lastLayer = layers[layers.length - 1];
      if (lastLayer) {
        totalCost += remaining * lastLayer.unitCost;
      }
    }

    // Apply layer consumption updates
    if (consumeLayers && updates.length > 0) {
      await connectDB();
      for (const u of updates) {
        await CostLayer.findByIdAndUpdate(u.id, {
          $set: {
            quantityRemaining: u.newRemaining,
            isExhausted: u.newRemaining <= 0,
          },
        });
      }
    }

    const unitCost = quantity > 0 ? totalCost / quantity : 0;
    return { unitCost, totalCost };
  }
}
