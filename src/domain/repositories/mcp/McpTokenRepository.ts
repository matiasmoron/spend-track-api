import { McpToken } from '../../entities/mcp/McpToken';

export interface McpTokenRepository {
  create(_token: McpToken): Promise<McpToken>;
  findByHash(_tokenHash: string): Promise<McpToken | null>;
  findByUserId(_userId: number): Promise<McpToken[]>;
  findById(_id: number): Promise<McpToken | null>;
  revoke(_id: number, _revokedAt: Date): Promise<void>;
  touchLastUsed(_id: number, _usedAt: Date): Promise<void>;
}
