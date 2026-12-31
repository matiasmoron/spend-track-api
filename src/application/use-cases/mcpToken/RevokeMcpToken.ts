import { AppError } from '@/application/errors/AppError';
import { McpTokenRepository } from '@/domain/repositories/mcp/McpTokenRepository';

export async function revokeMcpToken(
  input: { userId: number; tokenId: number },
  deps: { mcpTokenRepository: McpTokenRepository }
): Promise<void> {
  const token = await deps.mcpTokenRepository.findById(input.tokenId);

  // Same answer for "does not exist" and "belongs to someone else", to not leak ids.
  if (!token || token.userId !== input.userId) {
    throw new AppError('Token not found', 404);
  }

  await deps.mcpTokenRepository.revoke(input.tokenId, new Date());
}
