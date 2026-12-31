import { confirmExpenses } from '@/application/use-cases/mcpExpense/ConfirmExpenses';
import { settleDebts } from '@/application/use-cases/mcpExpense/GetGroupBalances';
import {
  PreviewExpenseInput,
  previewExpenses,
} from '@/application/use-cases/mcpExpense/PreviewExpenses';
import { splitEqually } from '@/application/use-cases/mcpExpense/money';
import { ExpenseDraft } from '@/domain/entities/mcp/ExpenseDraft';
import { Currency } from '@/domain/value-objects';

const members = [1, 2, 3].map((userId) => ({ userId, userName: `u${userId}`, isGuest: false }));

const buildDeps = () => ({
  userGroupRepository: { findByGroupId: jest.fn().mockResolvedValue(members) } as any,
  expenseDraftRepository: { create: jest.fn(), findById: jest.fn(), deleteExpired: jest.fn() },
  expenseRepository: { create: jest.fn() } as any,
});

const dinner: PreviewExpenseInput = {
  description: 'Dinner',
  total: 100,
  currency: Currency.ARS,
  date: '2026-12-30',
  paidBy: [{ userId: 1 }],
  splitEquallyBetween: [1, 2, 3],
};

const preview = (expense: PreviewExpenseInput, deps = buildDeps()) =>
  previewExpenses({ userId: 1, groupId: 9, expenses: [expense] }, deps);

describe('splitEqually', () => {
  it('does not lose cents', () => {
    expect(splitEqually(100, [1, 2, 3]).map((s) => s.amount)).toEqual([33.34, 33.33, 33.33]);
  });
});

describe('previewExpenses', () => {
  it('stores a draft without creating expenses', async () => {
    const deps = buildDeps();

    const result = await preview(dinner, deps);

    expect(result.expenses[0].paidBy).toEqual([{ userId: 1, name: 'u1', amount: 100 }]);
    expect(result.expenses[0].date).toBe('2026-12-30');
    expect(deps.expenseDraftRepository.create).toHaveBeenCalled();
    expect(deps.expenseRepository.create).not.toHaveBeenCalled();
  });

  it.each<[string, Partial<PreviewExpenseInput>]>([
    ['a user outside the group', { splitEquallyBetween: [1, 99] }],
    ['a repeated user', { splitEquallyBetween: [1, 1] }],
    [
      'splits that do not add up',
      { splitEquallyBetween: undefined, splits: [{ userId: 2, amount: 1 }] },
    ],
    ['both kinds of split', { splits: [{ userId: 2, amount: 100 }] }],
    ['an impossible date', { date: '2026-02-30' }],
    ['more than two decimals', { total: 10.005 }],
  ])('rejects %s', async (_label, override) => {
    await expect(preview({ ...dinner, ...override })).rejects.toMatchObject({ statusCode: 400 });
  });
});

describe('confirmExpenses', () => {
  const draft = new ExpenseDraft({
    id: 'd1',
    userId: 1,
    groupId: 9,
    expiresAt: new Date(Date.now() + 60_000),
    expenses: [
      {
        description: 'Dinner',
        total: 10,
        currency: Currency.ARS,
        paidBy: [{ userId: 1, amount: 10 }],
        splits: [{ userId: 2, amount: 10 }],
        createdAt: '2026-12-30T12:00:00.000Z',
        clientRequestId: 'request-1',
      },
    ],
  });

  it('creates the expenses with the ids generated in the preview', async () => {
    const deps = buildDeps();
    deps.expenseDraftRepository.findById.mockResolvedValue(draft);
    deps.expenseRepository.create.mockResolvedValue({ id: 5 });

    const result = await confirmExpenses({ userId: 1, draftId: 'd1' }, deps);

    expect(result.created).toHaveLength(1);
    expect(deps.expenseRepository.create.mock.calls[0][0].clientRequestId).toBe('request-1');
  });

  it('does not confirm a draft that belongs to another user', async () => {
    const deps = buildDeps();
    deps.expenseDraftRepository.findById.mockResolvedValue(draft);

    await expect(confirmExpenses({ userId: 2, draftId: 'd1' }, deps)).rejects.toMatchObject({
      statusCode: 404,
    });
  });
});

describe('settleDebts', () => {
  it('tells who pays whom', () => {
    const transfers = settleDebts(
      new Map([
        [1, -1000],
        [2, 3000],
        [3, -2000],
      ])
    );

    expect(transfers).toEqual([
      { fromUserId: 3, toUserId: 2, cents: 2000 },
      { fromUserId: 1, toUserId: 2, cents: 1000 },
    ]);
  });
});
