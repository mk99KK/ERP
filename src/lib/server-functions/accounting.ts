import { createServerFn } from "@tanstack/react-start";
import mongoose from "mongoose";
import { connectDB } from "../../core/db";
import { Account, JournalEntry, JournalLine, CostCenter } from "../../core/db/schemas/accounting";
import { requirePerm } from "../../core/permissions/middleware";
import { eventBus } from "../../core/events/bus";
import { nextNumber } from "../../core/sequences/generator";

// Re-export CostCenter so it's not an unused import
export { CostCenter };

// ─── Chart of Accounts ───────────────────────────────────────────────────────
export const getAccountsFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("account", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await Account.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ code: 1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const createAccountFn = createServerFn({ method: "POST" })
  .validator((data: Record<string, unknown>) => data)
  .middleware([requirePerm("account", "create")])
  .handler(async ({ data, context }) => {
    await connectDB();
    const doc = await Account.create({
      ...data,
      organizationId: context.orgId,
      createdBy: context.userId,
    });
    return { ...doc.toObject(), id: doc._id.toString() };
  });

export const updateAccountFn = createServerFn({ method: "POST" })
  .validator((data: { id: string; updates: Record<string, unknown> }) => data)
  .middleware([requirePerm("account", "update")])
  .handler(async ({ data: { id, updates }, context }) => {
    await connectDB();
    const doc = await Account.findOneAndUpdate(
      { _id: id, organizationId: context.orgId, isSystem: false },
      { $set: { ...updates, updatedBy: context.userId } },
      { new: true },
    ).lean();
    if (!doc) throw new Error("Account not found or is a protected system account");
    return { ...doc, id: doc._id.toString() };
  });

export const deleteAccountFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("account", "delete")])
  .handler(async ({ data: id, context }) => {
    await connectDB();
    // Guard: cannot delete if any journal lines exist for this account
    const lineCount = await JournalLine.countDocuments({
      organizationId: context.orgId,
      accountId: id,
    });
    if (lineCount > 0) {
      throw new Error(
        `Cannot delete: this account has ${lineCount} journal line(s). Deactivate it instead.`,
      );
    }
    const doc = await Account.findOneAndUpdate(
      { _id: id, organizationId: context.orgId, isSystem: false },
      { $set: { deletedAt: new Date(), updatedBy: context.userId } },
      { new: true },
    );
    if (!doc) throw new Error("Account not found or is a protected system account");
    return true;
  });

// ─── Journal Entries ─────────────────────────────────────────────────────────
export const getJournalEntriesFn = createServerFn({ method: "GET" })
  .middleware([requirePerm("journal_entry", "read")])
  .handler(async ({ context }) => {
    await connectDB();
    const docs = await JournalEntry.find({ organizationId: context.orgId, deletedAt: null })
      .sort({ entryDate: -1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

export const getJournalLinesFn = createServerFn({ method: "GET" })
  .validator((entryId: string) => entryId)
  .middleware([requirePerm("journal_entry", "read")])
  .handler(async ({ data: entryId, context }) => {
    await connectDB();
    const docs = await JournalLine.find({ organizationId: context.orgId, entryId })
      .sort({ lineOrder: 1 })
      .lean();
    return docs.map((d) => ({ ...d, id: d._id.toString(), _id: undefined }));
  });

/**
 * Aggregates ALL posted journal lines joined with their parent entry header.
 * Used by Ledger and Trial Balance pages.
 * Supports optional date range filtering via `from` and `to`.
 */
export const getAllPostedLinesFn = createServerFn({ method: "GET" })
  .validator((data: { from?: string; to?: string }) => data)
  .middleware([requirePerm("journal_entry", "read")])
  .handler(async ({ data, context }) => {
    await connectDB();

    const dateMatch: Record<string, unknown> = {};
    if (data?.from) dateMatch.$gte = new Date(data.from);
    if (data?.to) {
      const to = new Date(data.to);
      to.setHours(23, 59, 59, 999);
      dateMatch.$lte = to;
    }

    const entryFilter: Record<string, unknown> = {
      organizationId: context.orgId,
      status: "posted",
      deletedAt: null,
    };
    if (Object.keys(dateMatch).length > 0) {
      entryFilter.entryDate = dateMatch;
    }

    // First get matching posted entry IDs
    const entryIds = await JournalEntry.find(entryFilter)
      .select("_id")
      .lean()
      .then((docs) => docs.map((d) => d._id.toString()));

    if (entryIds.length === 0) return [];

    // Use aggregation to join lines → entries
    const lines = await JournalLine.aggregate([
      {
        $match: {
          organizationId: context.orgId,
          entryId: { $in: entryIds },
        },
      },
      {
        $addFields: {
          entryObjectId: { $toObjectId: "$entryId" },
        },
      },
      {
        $lookup: {
          from: "journalentries",
          localField: "entryObjectId",
          foreignField: "_id",
          as: "entry",
        },
      },
      { $unwind: "$entry" },
      {
        $project: {
          _id: 1,
          entryId: 1,
          accountId: 1,
          description: 1,
          debit: 1,
          credit: 1,
          lineOrder: 1,
          currency: 1,
          "entry.entryNumber": 1,
          "entry.entryDate": 1,
          "entry.memo": 1,
          "entry.reference": 1,
          "entry.status": 1,
        },
      },
      { $sort: { "entry.entryDate": 1, lineOrder: 1 } },
    ]);

    return lines.map((l) => ({
      id: l._id.toString(),
      entry_id: l.entryId,
      account_id: l.accountId,
      description: l.description ?? null,
      debit: Number(l.debit) || 0,
      credit: Number(l.credit) || 0,
      line_order: l.lineOrder,
      currency: l.currency ?? "IQD",
      journal_entries: {
        entry_no: l.entry.entryNumber,
        entry_date: l.entry.entryDate instanceof Date
          ? l.entry.entryDate.toISOString().slice(0, 10)
          : String(l.entry.entryDate),
        memo: l.entry.memo ?? null,
        reference: l.entry.reference ?? null,
      },
    }));
  });

export const createJournalEntryFn = createServerFn({ method: "POST" })
  .validator((data: { entry: Record<string, unknown>; lines: Record<string, unknown>[] }) => data)
  .middleware([requirePerm("journal_entry", "create")])
  .handler(async ({ data: { entry, lines }, context }) => {
    await connectDB();

    const totalDebit = lines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0);
    const totalCredit = lines.reduce((sum, l) => sum + (Number(l.credit) || 0), 0);

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new Error(
        `Journal entry is unbalanced. Debits: ${totalDebit.toFixed(2)}, Credits: ${totalCredit.toFixed(2)}`,
      );
    }

    const entryNumber = await nextNumber(context.orgId, "journal");

    const doc = await JournalEntry.create({
      ...entry,
      entryNumber,
      totalDebit,
      totalCredit,
      organizationId: context.orgId,
      createdBy: context.userId,
      status: "draft",
    });

    const linesToInsert = lines.map((l, index) => ({
      ...l,
      organizationId: context.orgId,
      entryId: doc._id.toString(),
      lineOrder: index,
    }));

    await JournalLine.insertMany(linesToInsert);

    return { ...doc.toObject(), id: doc._id.toString() };
  });

export const postJournalEntryFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("journal_entry", "post")])
  .handler(async ({ data: id, context }) => {
    await connectDB();

    const existing = await JournalEntry.findOne({ _id: id, organizationId: context.orgId });
    if (!existing) throw new Error("Journal entry not found");
    if (existing.status !== "draft")
      throw new Error(`Cannot post entry with status "${existing.status}"`);

    const lines = await JournalLine.find({ entryId: id }).lean();
    const totalDebit = lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
    const totalCredit = lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new Error(`Entry is unbalanced: debits ${totalDebit.toFixed(2)} ≠ credits ${totalCredit.toFixed(2)}`);
    }

    await JournalEntry.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { status: "posted", postedAt: new Date(), postedBy: context.userId } },
      { new: true },
    );

    eventBus.safeEmit("journal.posted", {
      orgId: context.orgId,
      entryId: id,
      totalDebit,
      postedBy: context.userId,
    });

    return true;
  });

export const updateJournalEntryFn = createServerFn({ method: "POST" })
  .validator(
    (data: {
      id: string;
      entry: Record<string, unknown>;
      lines: Record<string, unknown>[];
    }) => data,
  )
  .middleware([requirePerm("journal_entry", "update")])
  .handler(async ({ data: { id, entry, lines }, context }) => {
    await connectDB();

    const existing = await JournalEntry.findOne({ _id: id, organizationId: context.orgId });
    if (!existing) throw new Error("Journal entry not found");
    if (existing.status !== "draft")
      throw new Error("Only draft entries can be edited. Void and re-create if needed.");

    const totalDebit = lines.reduce((sum, l) => sum + (Number(l.debit) || 0), 0);
    const totalCredit = lines.reduce((sum, l) => sum + (Number(l.credit) || 0), 0);

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new Error(
        `Journal entry is unbalanced. Debits: ${totalDebit.toFixed(2)}, Credits: ${totalCredit.toFixed(2)}`,
      );
    }

    await JournalEntry.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { ...entry, totalDebit, totalCredit, updatedBy: context.userId } },
    );

    // Replace all lines
    await JournalLine.deleteMany({ entryId: id, organizationId: context.orgId });
    const linesToInsert = lines.map((l, index) => ({
      ...l,
      organizationId: context.orgId,
      entryId: id,
      lineOrder: index,
    }));
    await JournalLine.insertMany(linesToInsert);

    return true;
  });

export const deleteJournalEntryFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("journal_entry", "delete")])
  .handler(async ({ data: id, context }) => {
    await connectDB();

    const existing = await JournalEntry.findOne({ _id: id, organizationId: context.orgId });
    if (!existing) throw new Error("Journal entry not found");
    if (existing.status === "posted")
      throw new Error("Posted entries cannot be deleted. Use void instead.");

    // Cascade: hard-delete all lines first
    await JournalLine.deleteMany({ entryId: id, organizationId: context.orgId });

    // Soft-delete the entry header
    await JournalEntry.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { deletedAt: new Date(), updatedBy: context.userId } },
    );

    return true;
  });

export const voidJournalEntryFn = createServerFn({ method: "POST" })
  .validator((id: string) => id)
  .middleware([requirePerm("journal_entry", "void")])
  .handler(async ({ data: id, context }) => {
    await connectDB();
    const doc = await JournalEntry.findOneAndUpdate(
      { _id: id, organizationId: context.orgId },
      { $set: { status: "void", updatedBy: context.userId } },
      { new: true },
    );
    if (!doc) throw new Error("Entry not found");

    eventBus.safeEmit("journal.voided", {
      orgId: context.orgId,
      entryId: id,
      voidedBy: context.userId,
    });
    return true;
  });
