export const toCents = (amount: number | string): number => Math.round(Number(amount) * 100);
export const fromCents = (cents: number): number => cents / 100;

/**
 * Splits an amount in equal parts without losing cents: the first users take the
 * leftover ones (100 between 3 => 33.34, 33.33, 33.33).
 */
export const splitEqually = (total: number, userIds: number[]) => {
  const cents = toCents(total);
  const base = Math.floor(cents / userIds.length);
  const leftover = cents - base * userIds.length;

  return userIds.map((userId, index) => ({
    userId,
    amount: fromCents(base + (index < leftover ? 1 : 0)),
  }));
};
