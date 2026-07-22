import {
  getAccountsFn,
  createAccountFn,
  updateAccountFn,
  deleteAccountFn,
  getJournalEntriesFn,
  getJournalLinesFn,
  getAllPostedLinesFn,
  createJournalEntryFn,
  updateJournalEntryFn,
  deleteJournalEntryFn,
  postJournalEntryFn,
  voidJournalEntryFn,
} from "./server-functions/accounting";

export type AccountType =
  | "asset"
  | "liability"
  | "equity"
  | "revenue"
  | "expense"
  | "cost_of_goods";

export type JournalStatus = "draft" | "posted" | "void";

export type Account = {
  id: string;
  organization_id: string;
  code: string;
  name: string;
  type: AccountType;
  parent_id: string | null;
  description: string | null;
  is_active: boolean;
  created_at: string;
};

export type JournalEntry = {
  id: string;
  organization_id: string;
  entry_no: string;
  entry_date: string;
  memo: string | null;
  reference: string | null;
  status: JournalStatus;
  posted_at: string | null;
  created_at: string;
  total_debit?: number;
  total_credit?: number;
  source_type?: string | null;
  is_automatic?: boolean;
};

export type JournalLine = {
  id?: string;
  entry_id?: string;
  account_id: string;
  description: string | null;
  debit: number;
  credit: number;
  line_order: number;
};

export type PostedLine = JournalLine & {
  currency: string;
  journal_entries: {
    entry_no: string;
    entry_date: string;
    memo: string | null;
    reference: string | null;
  };
};

// ─── Account Service ──────────────────────────────────────────────────────────
export const AccountService = {
  list: async (_orgId: string): Promise<Account[]> => {
    const docs = await getAccountsFn();
    return docs.map((d: Record<string, unknown>) => ({
      id: d.id as string,
      organization_id: d.organizationId as string,
      code: d.code as string,
      name: d.name as string,
      type: d.type as AccountType,
      parent_id: (d.parentId ?? null) as string | null,
      description: (d.description ?? null) as string | null,
      is_active: (d.isActive ?? true) as boolean,
      created_at: (d.createdAt as Date | string | undefined)?.toString() ?? "",
    }));
  },

  create: async (_orgId: string, v: Partial<Account>): Promise<void> => {
    await createAccountFn({
      data: {
        code: v.code,
        name: v.name,
        type: v.type,
        parentId: v.parent_id ?? null,
        description: v.description ?? null,
        isActive: v.is_active ?? true,
        normalBalance: ["asset", "expense", "cost_of_goods"].includes(v.type!)
          ? "debit"
          : "credit",
      },
    });
  },

  update: async (id: string, v: Partial<Account>): Promise<void> => {
    await updateAccountFn({
      data: {
        id,
        updates: {
          code: v.code,
          name: v.name,
          type: v.type,
          parentId: v.parent_id ?? null,
          description: v.description ?? null,
          isActive: v.is_active,
        },
      },
    });
  },

  remove: async (id: string): Promise<void> => {
    await deleteAccountFn({ data: id });
  },
};

// ─── Journal Service ──────────────────────────────────────────────────────────
export const JournalService = {
  list: async (_orgId: string): Promise<JournalEntry[]> => {
    const docs = await getJournalEntriesFn();
    return docs.map((d: Record<string, unknown>) => ({
      id: d.id as string,
      organization_id: d.organizationId as string,
      entry_no: d.entryNumber as string,
      entry_date: d.entryDate instanceof Date
        ? d.entryDate.toISOString().slice(0, 10)
        : String(d.entryDate ?? ""),
      memo: (d.memo ?? null) as string | null,
      reference: (d.reference ?? null) as string | null,
      status: d.status as JournalStatus,
      posted_at: (d.postedAt ?? null) as string | null,
      created_at: (d.createdAt as Date | string | undefined)?.toString() ?? "",
      total_debit: (d.totalDebit ?? 0) as number,
      total_credit: (d.totalCredit ?? 0) as number,
      source_type: (d.sourceType ?? null) as string | null,
      is_automatic: (d.isAutomatic ?? false) as boolean,
    }));
  },

  getWithLines: async (id: string): Promise<{ entry: JournalEntry; lines: JournalLine[] }> => {
    const docs = await getJournalEntriesFn();
    const entryDoc = docs.find((d: Record<string, unknown>) => d.id === id);
    if (!entryDoc) throw new Error("Journal Entry not found");

    const linesDoc = await getJournalLinesFn({ data: id });

    const entry: JournalEntry = {
      id: entryDoc.id as string,
      organization_id: entryDoc.organizationId as string,
      entry_no: entryDoc.entryNumber as string,
      entry_date: entryDoc.entryDate instanceof Date
        ? entryDoc.entryDate.toISOString().slice(0, 10)
        : String(entryDoc.entryDate ?? ""),
      memo: (entryDoc.memo ?? null) as string | null,
      reference: (entryDoc.reference ?? null) as string | null,
      status: entryDoc.status as JournalStatus,
      posted_at: (entryDoc.postedAt ?? null) as string | null,
      created_at: (entryDoc.createdAt as Date | string | undefined)?.toString() ?? "",
      total_debit: (entryDoc.totalDebit ?? 0) as number,
      total_credit: (entryDoc.totalCredit ?? 0) as number,
      source_type: (entryDoc.sourceType ?? null) as string | null,
      is_automatic: (entryDoc.isAutomatic ?? false) as boolean,
    };

    const lines: JournalLine[] = linesDoc.map((l: Record<string, unknown>) => ({
      id: l.id as string,
      entry_id: l.entryId as string,
      account_id: l.accountId as string,
      description: (l.description ?? null) as string | null,
      debit: (l.debit ?? 0) as number,
      credit: (l.credit ?? 0) as number,
      line_order: (l.lineOrder ?? 0) as number,
    }));

    return { entry, lines };
  },

  /** Fetch ALL posted lines with their parent entry metadata, optionally date-filtered */
  allPostedLines: async (
    _orgId: string,
    opts?: { from?: string; to?: string },
  ): Promise<PostedLine[]> => {
    return getAllPostedLinesFn({ data: { from: opts?.from, to: opts?.to } }) as Promise<PostedLine[]>;
  },

  create: async (_orgId: string, v: Partial<JournalEntry>, lines: JournalLine[]): Promise<string> => {
    validateBalanced(lines);
    const result = await createJournalEntryFn({
      data: {
        entry: {
          entryDate: v.entry_date,
          memo: v.memo ?? null,
          reference: v.reference ?? null,
        },
        lines: lines.map((l) => ({
          accountId: l.account_id,
          description: l.description ?? null,
          debit: l.debit,
          credit: l.credit,
        })),
      },
    });
    return (result as Record<string, unknown>).id as string;
  },

  post: async (id: string): Promise<void> => {
    await postJournalEntryFn({ data: id });
  },

  update: async (id: string, v: Partial<JournalEntry>, lines: JournalLine[]): Promise<void> => {
    validateBalanced(lines);
    await updateJournalEntryFn({
      data: {
        id,
        entry: {
          entryDate: v.entry_date,
          memo: v.memo ?? null,
          reference: v.reference ?? null,
        },
        lines: lines.map((l) => ({
          accountId: l.account_id,
          description: l.description ?? null,
          debit: l.debit,
          credit: l.credit,
        })),
      },
    });
  },

  setStatus: async (id: string, status: JournalStatus): Promise<void> => {
    if (status === "void") {
      await voidJournalEntryFn({ data: id });
    } else if (status === "posted") {
      await postJournalEntryFn({ data: id });
    }
  },

  remove: async (id: string): Promise<void> => {
    await deleteJournalEntryFn({ data: id });
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function validateBalanced(lines: JournalLine[]): void {
  if (!lines.length) return;
  const d = lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
  const c = lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);
  if (Math.abs(d - c) > 0.001)
    throw new Error(`Entry is unbalanced: debits ${d.toFixed(2)} ≠ credits ${c.toFixed(2)}`);
}

export const ACCOUNT_TYPE_NORMAL: Record<AccountType, "debit" | "credit"> = {
  asset: "debit",
  expense: "debit",
  cost_of_goods: "debit",
  liability: "credit",
  equity: "credit",
  revenue: "credit",
};

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  asset: "Asset",
  liability: "Liability",
  equity: "Equity",
  revenue: "Revenue",
  expense: "Expense",
  cost_of_goods: "Cost of Goods",
};
