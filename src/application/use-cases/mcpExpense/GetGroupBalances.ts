import { getExpensesByGroup } from '@/application/use-cases/expense/GetExpensesByGroup';
import { getGroupMembers } from '@/application/use-cases/group/GetGroupMembers';
import { fromCents, toCents } from '@/application/use-cases/mcpExpense/money';
import { getPaymentsByGroup } from '@/application/use-cases/payment/GetPaymentsByGroup';
import { ExpenseParticipantRepository } from '@/domain/repositories/expense/ExpenseParticipantRepository';
import { ExpenseRepository } from '@/domain/repositories/expense/ExpenseRepository';
import { UserGroupRepository } from '@/domain/repositories/group/UserGroupRepository';
import { PaymentRepository } from '@/domain/repositories/payment/PaymentRepository';
import { Currency } from '@/domain/value-objects';

/** Fewest-transfers settlement: the biggest debtor pays the biggest creditor, and so on. */
export function settleDebts(netCents: Map<number, number>) {
  const sorted = (sign: 1 | -1) =>
    [...netCents]
      .filter(([, cents]) => cents * sign > 0)
      .map(([userId, cents]) => ({ userId, cents: cents * sign }))
      .sort((a, b) => b.cents - a.cents || a.userId - b.userId);

  const creditors = sorted(1);
  const debtors = sorted(-1);
  const transfers: { fromUserId: number; toUserId: number; cents: number }[] = [];

  let c = 0;
  let d = 0;
  while (c < creditors.length && d < debtors.length) {
    const cents = Math.min(creditors[c].cents, debtors[d].cents);
    transfers.push({ fromUserId: debtors[d].userId, toUserId: creditors[c].userId, cents });
    creditors[c].cents -= cents;
    debtors[d].cents -= cents;
    if (creditors[c].cents === 0) c++;
    if (debtors[d].cents === 0) d++;
  }

  return transfers;
}

/** Net balance of every member and who should pay whom, separately per currency. */
export async function getGroupBalances(
  input: { userId: number; groupId: number },
  deps: {
    userGroupRepository: UserGroupRepository;
    expenseRepository: ExpenseRepository;
    expenseParticipantRepository: ExpenseParticipantRepository;
    paymentRepository: PaymentRepository;
  }
) {
  const members = await getGroupMembers(input, {
    userGroupRepository: deps.userGroupRepository,
  });
  const [expenses, payments] = await Promise.all([
    getExpensesByGroup({ groupId: input.groupId }, deps),
    getPaymentsByGroup({ groupId: input.groupId }, deps),
  ]);

  // Positive net = the group owes this user; negative = this user owes.
  const nets = new Map<Currency, Map<number, number>>();
  const add = (currency: Currency, userId: number, amount: number) => {
    const net = nets.get(currency) ?? new Map<number, number>();
    net.set(userId, (net.get(userId) ?? 0) + toCents(amount));
    nets.set(currency, net);
  };

  expenses.forEach((e) => e.participants.forEach((p) => add(e.currency, p.userId, p.amount)));
  payments.forEach((p) => {
    add(p.currency, p.fromUserId, Number(p.amount));
    add(p.currency, p.toUserId, -Number(p.amount));
  });

  const names = new Map(members.map((m) => [m.userId, m.name]));
  const who = (userId: number) => ({
    userId,
    name: names.get(userId) ?? `user ${userId}`,
    isCurrentUser: userId === input.userId,
  });

  return [...nets].map(([currency, net]) => ({
    currency,
    balances: [...net]
      .filter(([, cents]) => cents !== 0)
      .map(([userId, cents]) => ({ ...who(userId), net: fromCents(cents) })),
    transfers: settleDebts(net).map((t) => ({
      from: who(t.fromUserId),
      to: who(t.toUserId),
      amount: fromCents(t.cents),
    })),
  }));
}
