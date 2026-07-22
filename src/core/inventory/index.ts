/**
 * Inventory Core Engine — Public API
 *
 * All inventory mutations must go through these engines.
 * Never import Mongoose models directly in server functions
 * to change stock — always use the engines below.
 *
 * @example
 * // Purchase receipt:
 * await MovementEngine.create({ type: "in", ... });
 *
 * // Sales dispatch:
 * await ReservationEngine.fulfill(reservationId, orgId, userId);
 *
 * // Warehouse transfer:
 * await TransferEngine.ship(transferId, orgId, userId);
 *
 * // Get inventory value:
 * await ValuationEngine.getOrgValuation(orgId);
 */

export { MovementEngine } from "./movement-engine";
export type { MovementType, CreateMovementInput, MovementResult } from "./movement-engine";

export { ReservationEngine } from "./reservation-engine";
export type { ReserveInput } from "./reservation-engine";

export { TransferEngine } from "./transfer-engine";
export type { CreateTransferInput } from "./transfer-engine";

export { ValuationEngine } from "./valuation-engine";
export type { ValuationMethod, StockValuation, OrgValuationSummary } from "./valuation-engine";
