import { authenticateMcpToken } from '@/application/use-cases/mcpToken/AuthenticateMcpToken';
import { createMcpToken } from '@/application/use-cases/mcpToken/CreateMcpToken';
import { revokeMcpToken } from '@/application/use-cases/mcpToken/RevokeMcpToken';
import { hashToken } from '@/application/use-cases/mcpToken/hashToken';
import { McpToken } from '@/domain/entities/mcp/McpToken';

const buildRepo = () => ({
  create: jest.fn(async (t: McpToken) => new McpToken({ ...t, id: 1 })),
  findByHash: jest.fn(),
  findByUserId: jest.fn(),
  findById: jest.fn(),
  revoke: jest.fn(),
  touchLastUsed: jest.fn(),
});

const stored = (props: Partial<McpToken> = {}) =>
  new McpToken({
    id: 1,
    userId: 7,
    name: 'Claude',
    tokenHash: 'hash',
    expiresAt: new Date(Date.now() + 60_000),
    ...props,
  });

describe('MCP tokens', () => {
  it('returns the plain token once and stores only its hash', async () => {
    const mcpTokenRepository = buildRepo();

    const { token } = await createMcpToken({ userId: 7 }, { mcpTokenRepository });

    expect(token.startsWith('spt_')).toBe(true);
    expect(mcpTokenRepository.create.mock.calls[0][0].tokenHash).toBe(hashToken(token));
  });

  it('authenticates a valid token and records its use', async () => {
    const mcpTokenRepository = buildRepo();
    mcpTokenRepository.findByHash.mockResolvedValue(stored());

    const result = await authenticateMcpToken({ token: 'spt_abc' }, { mcpTokenRepository });

    expect(result).toEqual({ userId: 7 });
    expect(mcpTokenRepository.touchLastUsed).toHaveBeenCalled();
  });

  it.each([
    ['unknown', null],
    ['expired', stored({ expiresAt: new Date(Date.now() - 1) })],
    ['revoked', stored({ revokedAt: new Date() })],
  ])('rejects an %s token', async (_label, value) => {
    const mcpTokenRepository = buildRepo();
    mcpTokenRepository.findByHash.mockResolvedValue(value);

    await expect(
      authenticateMcpToken({ token: 'spt_abc' }, { mcpTokenRepository })
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it('does not revoke a token that belongs to another user', async () => {
    const mcpTokenRepository = buildRepo();
    mcpTokenRepository.findById.mockResolvedValue(stored());

    await expect(
      revokeMcpToken({ userId: 8, tokenId: 1 }, { mcpTokenRepository })
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(mcpTokenRepository.revoke).not.toHaveBeenCalled();
  });
});
