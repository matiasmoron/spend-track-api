import { AppError } from '@/application/errors/AppError';
import { MCP_TOKEN_PREFIX } from '@/application/use-cases/mcpToken/CreateMcpToken';
import { hashToken } from '@/application/use-cases/mcpToken/hashToken';
import { McpTokenRepository } from '@/domain/repositories/mcp/McpTokenRepository';

export async function authenticateMcpToken(
  input: { token: string },
  deps: { mcpTokenRepository: McpTokenRepository }
): Promise<{ userId: number }> {
  if (!input.token.startsWith(MCP_TOKEN_PREFIX)) {
    throw new AppError('Invalid token', 401);
  }

  const stored = await deps.mcpTokenRepository.findByHash(hashToken(input.token));
  const now = new Date();

  if (!stored || stored.revokedAt || stored.expiresAt <= now) {
    throw new AppError('Invalid token', 401);
  }

  await deps.mcpTokenRepository.touchLastUsed(stored.id, now);

  return { userId: stored.userId };
}
