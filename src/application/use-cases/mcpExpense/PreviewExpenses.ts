import { randomUUID } from 'crypto';
import { AppError } from '@/application/errors/AppError';
import { getGroupMembers } from '@/application/use-cases/group/GetGroupMembers';
import { splitEqually, toCents } from '@/application/use-cases/mcpExpense/money';
import { DraftExpenseItem, ExpenseDraft } from '@/domain/entities/mcp/ExpenseDraft';
import { UserGroupRepository } from '@/domain/repositories/group/UserGroupRepository';
import { ExpenseDraftRepository } from '@/domain/repositories/mcp/ExpenseDraftRepository';
import { Currency } from '@/domain/value-objects/Currency';

const DRAFT_TTL_MS = 60 * 60 * 1000;
const MAX_AMOUNT = 99_999_999.99; // column type is decimal(10,2)

type Share = { userId: number; amount: number };

export interface PreviewExpenseInput {
  description: string;
  total: number;
  currency: Currency;
  /** A single payer may omit the amount: they paid the whole total. */
  paidBy: { userId: number; amount?: number }[];
  /** Exactly one of splitEquallyBetween / splits. */
  splitEquallyBetween?: number[];
  splits?: Share[];
  date?: string; // YYYY-MM-DD
}

const hasDuplicates = (ids: number[]) => new Set(ids).size !== ids.length;

const isValidAmount = (amount: number) =>
  amount > 0 && amount <= MAX_AMOUNT && Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-6;

function parseDate(date?: string): string {
  if (!date) return new Date().toISOString();

  // Noon UTC keeps the same calendar day in any American or European time zone.
  const parsed = new Date(`${date}T12:00:00.000Z`);
  const isRealDay = !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date);
  if (!isRealDay) throw new AppError(`Invalid date "${date}", expected YYYY-MM-DD`, 400);

  return parsed.toISOString();
}

function buildItem(input: PreviewExpenseInput, memberIds: Set<number>): DraftExpenseItem {
  const description = input.description.trim();
  const fail = (reason: string): never => {
    throw new AppError(`Expense "${description}": ${reason}`, 400);
  };

  if (description.length < 2) fail('description must be at least 2 characters');
  if (!isValidAmount(input.total)) fail('total must be positive, with at most 2 decimals');
  if (!input.paidBy.length) fail('it needs to say who paid');
  if (!input.splitEquallyBetween?.length === !input.splits?.length) {
    fail('send either splitEquallyBetween or splits, not both');
  }

  const paidBy = input.paidBy.map((p) => ({
    userId: p.userId,
    amount: p.amount ?? (input.paidBy.length === 1 ? input.total : fail('missing paid amount')),
  }));

  const splits = input.splits?.length
    ? input.splits
    : splitEqually(input.total, input.splitEquallyBetween);

  for (const [label, shares] of [
    ['paidBy', paidBy],
    ['splits', splits],
  ] as const) {
    const ids = shares.map((s) => s.userId);
    if (hasDuplicates(ids)) fail(`repeated user in ${label}`);
    if (ids.some((id) => !memberIds.has(id))) fail(`some users in ${label} are not in the group`);
    if (shares.some((s) => !isValidAmount(s.amount))) fail(`invalid amount in ${label}`);
    const sum = shares.reduce((acc, s) => acc + toCents(s.amount), 0);
    if (sum !== toCents(input.total)) fail(`${label} does not add up to the total`);
  }

  return {
    description,
    total: input.total,
    currency: input.currency,
    paidBy,
    splits,
    createdAt: parseDate(input.date),
    clientRequestId: randomUUID(),
  };
}

/** Validates the expenses and stores them as a draft. Nothing is added to the group yet. */
export async function previewExpenses(
  input: { userId: number; groupId: number; expenses: PreviewExpenseInput[] },
  deps: {
    userGroupRepository: UserGroupRepository;
    expenseDraftRepository: ExpenseDraftRepository;
  }
) {
  const { userId, groupId } = input;
  const members = await getGroupMembers(
    { groupId, userId },
    { userGroupRepository: deps.userGroupRepository }
  );
  const names = new Map(members.map((m) => [m.userId, m.name]));
  const items = input.expenses.map((e) => buildItem(e, new Set(names.keys())));

  const now = new Date();
  const draft = new ExpenseDraft({
    id: randomUUID(),
    userId,
    groupId,
    expenses: items,
    expiresAt: new Date(now.getTime() + DRAFT_TTL_MS),
  });

  await deps.expenseDraftRepository.deleteExpired(userId, now);
  await deps.expenseDraftRepository.create(draft);

  const named = (shares: Share[]) =>
    shares.map((s) => ({ userId: s.userId, name: names.get(s.userId), amount: s.amount }));

  return {
    draftId: draft.id,
    expiresAt: draft.expiresAt,
    expenses: items.map((item) => ({
      description: item.description,
      total: item.total,
      currency: item.currency,
      date: item.createdAt.slice(0, 10),
      paidBy: named(item.paidBy),
      splits: named(item.splits),
    })),
  };
}
