import { Repository } from 'typeorm';
import { McpToken } from '../../../domain/entities/mcp/McpToken';
import { McpTokenRepository } from '../../../domain/repositories/mcp/McpTokenRepository';
import { AppDataSource } from '../DataSource';
import { McpTokenModel } from '../models/McpTokenModel';

export class McpTokenRepositoryImpl implements McpTokenRepository {
  private ormRepo: Repository<McpTokenModel>;

  constructor() {
    this.ormRepo = AppDataSource.getRepository(McpTokenModel);
  }

  async create(token: McpToken): Promise<McpToken> {
    const saved = await this.ormRepo.save({
      userId: token.userId,
      name: token.name,
      tokenHash: token.tokenHash,
      expiresAt: token.expiresAt,
    });
    return new McpToken(saved);
  }

  async findByHash(tokenHash: string): Promise<McpToken | null> {
    const record = await this.ormRepo.findOne({ where: { tokenHash } });
    return record ? new McpToken(record) : null;
  }

  async findById(id: number): Promise<McpToken | null> {
    const record = await this.ormRepo.findOne({ where: { id } });
    return record ? new McpToken(record) : null;
  }

  async findByUserId(userId: number): Promise<McpToken[]> {
    const records = await this.ormRepo.find({ where: { userId }, order: { createdAt: 'DESC' } });
    return records.map((record) => new McpToken(record));
  }

  async revoke(id: number, revokedAt: Date): Promise<void> {
    await this.ormRepo.update(id, { revokedAt });
  }

  async touchLastUsed(id: number, usedAt: Date): Promise<void> {
    await this.ormRepo.update(id, { lastUsedAt: usedAt });
  }
}
