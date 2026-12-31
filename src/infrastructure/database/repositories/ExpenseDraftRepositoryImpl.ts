import { LessThan, Repository } from 'typeorm';
import { ExpenseDraft } from '../../../domain/entities/mcp/ExpenseDraft';
import { ExpenseDraftRepository } from '../../../domain/repositories/mcp/ExpenseDraftRepository';
import { AppDataSource } from '../DataSource';
import { ExpenseDraftModel } from '../models/ExpenseDraftModel';

export class ExpenseDraftRepositoryImpl implements ExpenseDraftRepository {
  private ormRepo: Repository<ExpenseDraftModel>;

  constructor() {
    this.ormRepo = AppDataSource.getRepository(ExpenseDraftModel);
  }

  async create(draft: ExpenseDraft): Promise<void> {
    await this.ormRepo.insert({
      id: draft.id,
      userId: draft.userId,
      groupId: draft.groupId,
      expenses: draft.expenses,
      expiresAt: draft.expiresAt,
    });
  }

  async findById(id: string): Promise<ExpenseDraft | null> {
    const record = await this.ormRepo.findOne({ where: { id } });
    return record ? new ExpenseDraft(record) : null;
  }

  async deleteExpired(userId: number, now: Date): Promise<void> {
    await this.ormRepo.delete({ userId, expiresAt: LessThan(now) });
  }
}
