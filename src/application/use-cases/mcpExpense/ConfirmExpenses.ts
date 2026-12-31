import { AppError } from '@/application/errors/AppError';
import { createExpense } from '@/application/use-cases/expense/CreateExpense';
import { ExpenseRepository } from '@/domain/repositories/expense/ExpenseRepository';
import { UserGroupRepository } from '@/domain/repositories/group/UserGroupRepository';
import { ExpenseDraftRepository } from '@/domain/repositories/mcp/ExpenseDraftRepository';

/**
 * Saves the expenses of a previewed draft. Safe to retry: each one keeps the
 * clientRequestId generated in the preview, so it is never stored twice.
 */
export async function confirmExpenses(
  input: { userId: number; draftId: string },
  deps: {
    expenseRepository: ExpenseRepository;
    userGroupRepository: UserGroupRepository;
    expenseDraftRepository: ExpenseDraftRepository;
  }
) {
  const draft = await deps.expenseDraftRepository.findById(input.draftId);

  if (!draft || draft.userId !== input.userId || draft.expiresAt <= new Date()) {
    throw new AppError('Draft not found or expired, run the preview again', 404);
  }

  const created: { id: number; description: string; total: number; currency: string }[] = [];
  const failed: { description: string; reason: string }[] = [];

  // One transaction per expense: a failure does not undo the others and is reported.
  for (const item of draft.expenses) {
    try {
      const expense = await createExpense(
        {
          ...item,
          groupId: draft.groupId,
          userId: input.userId,
          createdAt: new Date(item.createdAt),
        },
        deps
      );
      const { id } = expense;
      created.push({
        id,
        description: item.description,
        total: item.total,
        currency: item.currency,
      });
    } catch (error) {
      if (!(error instanceof AppError)) console.error(error);
      const reason = error instanceof AppError ? error.message : 'Could not save the expense';
      failed.push({ description: item.description, reason });
    }
  }

  return { created, failed };
}
