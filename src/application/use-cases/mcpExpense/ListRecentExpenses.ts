import { getGroupMembers } from '@/application/use-cases/group/GetGroupMembers';
import { ExpenseParticipantRepository } from '@/domain/repositories/expense/ExpenseParticipantRepository';
import { ExpenseRepository } from '@/domain/repositories/expense/ExpenseRepository';
import { UserGroupRepository } from '@/domain/repositories/group/UserGroupRepository';

export async function listRecentExpenses(
  input: { userId: number; groupId: number; limit: number },
  deps: {
    userGroupRepository: UserGroupRepository;
    expenseRepository: ExpenseRepository;
    expenseParticipantRepository: ExpenseParticipantRepository;
  }
) {
  const { userId, groupId, limit } = input;
  // Also checks that the user belongs to the group.
  const members = await getGroupMembers(
    { groupId, userId },
    { userGroupRepository: deps.userGroupRepository }
  );
  const names = new Map(members.map((m) => [m.userId, m.name]));

  const expenses = (await deps.expenseRepository.findByGroupId(groupId)).slice(0, limit);
  const participants = await deps.expenseParticipantRepository.findByExpenseIds(
    expenses.map((e) => e.id)
  );

  return expenses.map((expense) => {
    const own = participants.filter((p) => p.expenseId === expense.id);
    const toShare = (p: { userId: number; amount: number }) => ({
      name: names.get(p.userId) ?? `user ${p.userId}`,
      amount: Math.abs(Number(p.amount)),
    });

    return {
      id: expense.id,
      description: expense.description,
      total: Number(expense.total),
      currency: expense.currency,
      // A cached repository returns dates as strings.
      date: new Date(expense.createdAt).toISOString().slice(0, 10),
      paidBy: own.filter((p) => Number(p.amount) > 0).map(toShare),
      splits: own.filter((p) => Number(p.amount) < 0).map(toShare),
    };
  });
}
