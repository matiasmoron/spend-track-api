import { ExpenseDraft } from '../../entities/mcp/ExpenseDraft';

export interface ExpenseDraftRepository {
  create(_draft: ExpenseDraft): Promise<void>;
  findById(_id: string): Promise<ExpenseDraft | null>;
  deleteExpired(_userId: number, _now: Date): Promise<void>;
}
