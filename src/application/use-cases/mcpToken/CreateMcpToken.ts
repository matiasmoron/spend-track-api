import { randomBytes } from 'crypto';
import { hashToken } from '@/application/use-cases/mcpToken/hashToken';
import { McpToken } from '@/domain/entities/mcp/McpToken';
import { McpTokenRepository } from '@/domain/repositories/mcp/McpTokenRepository';

export const MCP_TOKEN_PREFIX = 'spt_';
const DEFAULT_EXPIRATION_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

export async function createMcpToken(
  input: { userId: number; name?: string; expiresInDays?: number },
  deps: { mcpTokenRepository: McpTokenRepository }
) {
  const token = `${MCP_TOKEN_PREFIX}${randomBytes(32).toString('base64url')}`;
  const days = input.expiresInDays ?? DEFAULT_EXPIRATION_DAYS;

  const saved = await deps.mcpTokenRepository.create(
    new McpToken({
      userId: input.userId,
      name: input.name ?? 'Claude',
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + days * DAY_MS),
    })
  );

  // The plain token is only returned here: the database keeps just its hash.
  return { id: saved.id, name: saved.name, token, expiresAt: saved.expiresAt };
}
