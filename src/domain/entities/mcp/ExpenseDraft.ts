import { Currency } from '../../value-objects';

export interface DraftExpenseItem {
  description: string;
  total: number;
  currency: Currency;
  paidBy: { userId: number; amount: number }[];
  splits: { userId: number; amount: number }[];
  createdAt: string; // ISO date, stored as JSON
  clientRequestId: string;
}

export interface ExpenseDraftProps {
  id: string;
  userId: number;
  groupId: number;
  expenses: DraftExpenseItem[];
  expiresAt: Date;
}

/** Expenses shown to the user in a preview and waiting for confirmation. */
export class ExpenseDraft {
  readonly id: string;
  readonly userId: number;
  readonly groupId: number;
  readonly expenses: DraftExpenseItem[];
  readonly expiresAt: Date;

  constructor(props: ExpenseDraftProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.groupId = props.groupId;
    this.expenses = props.expenses;
    this.expiresAt = props.expiresAt;
  }
}
