import { connectDB } from "../../lib/db";
import { Sequence, DEFAULT_PREFIXES } from "../db/schemas/sequences";

/**
 * Generate the next document number for a given org and document type.
 * Uses MongoDB findOneAndUpdate with $inc for atomic, concurrency-safe increments.
 *
 * Examples:
 *   nextNumber("org1", "invoice")        → "INV-2026-00001"
 *   nextNumber("org1", "purchase_order") → "PO-2026-00001"
 *   nextNumber("org1", "employee")       → "EMP-00001" (no year)
 */
export async function nextNumber(
  orgId: string,
  type: string,
  options?: { prefix?: string; yearInfix?: boolean; padding?: number },
): Promise<string> {
  await connectDB();

  const year = new Date().getFullYear();
  const defaultPrefix = DEFAULT_PREFIXES[type] ?? type.toUpperCase();

  // Atomically increment the counter
  const seq = await Sequence.findOneAndUpdate(
    { organizationId: orgId, type },
    {
      $inc: { lastNumber: 1 },
      $setOnInsert: {
        organizationId: orgId,
        type,
        prefix: options?.prefix ?? defaultPrefix,
        yearInfix: options?.yearInfix ?? true,
        padding: options?.padding ?? 5,
      },
      $set: { updatedAt: new Date() },
    },
    { upsert: true, new: true },
  ).lean();

  if (!seq) throw new Error(`[Sequences] Failed to generate number for type: ${type}`);

  const prefix = seq.prefix ?? defaultPrefix;
  const padding = seq.padding ?? 5;
  const useYear = seq.yearInfix ?? true;
  const num = String(seq.lastNumber).padStart(padding, "0");

  if (useYear) {
    return `${prefix}-${year}-${num}`;
  }
  return `${prefix}-${num}`;
}

/**
 * Reset a sequence (for testing or new fiscal year).
 * Only call this intentionally.
 */
export async function resetSequence(orgId: string, type: string): Promise<void> {
  await connectDB();
  await Sequence.updateOne({ organizationId: orgId, type }, { $set: { lastNumber: 0 } });
}

/**
 * Preview what the next number will be without incrementing.
 */
export async function peekNextNumber(orgId: string, type: string): Promise<string> {
  await connectDB();
  const seq = await Sequence.findOne({ organizationId: orgId, type }).lean();
  const next = (seq?.lastNumber ?? 0) + 1;
  const prefix = seq?.prefix ?? DEFAULT_PREFIXES[type] ?? type.toUpperCase();
  const padding = seq?.padding ?? 5;
  const useYear = seq?.yearInfix ?? true;
  const year = new Date().getFullYear();
  const num = String(next).padStart(padding, "0");
  return useYear ? `${prefix}-${year}-${num}` : `${prefix}-${num}`;
}
