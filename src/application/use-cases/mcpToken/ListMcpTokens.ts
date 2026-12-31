import { McpTokenRepository } from '@/domain/repositories/mcp/McpTokenRepository';

export async function listMcpTokens(
  input: { userId: number },
  deps: { mcpTokenRepository: McpTokenRepository }
) {
  const tokens = await deps.mcpTokenRepository.findByUserId(input.userId);

  return tokens.map(({ id, name, expiresAt, revokedAt, lastUsedAt, createdAt }) => ({
    id,
    name,
    expiresAt,
    revokedAt,
    lastUsedAt,
    createdAt,
  }));
}
