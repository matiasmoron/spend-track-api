import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';
import type { DraftExpenseItem } from '../../../domain/entities/mcp/ExpenseDraft';

@Entity('expense_drafts')
export class ExpenseDraftModel {
  @PrimaryColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'group_id' })
  groupId: number;

  @Column({ type: 'jsonb' })
  expenses: DraftExpenseItem[];

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
