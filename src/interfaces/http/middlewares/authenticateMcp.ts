import { Request, Response, NextFunction } from 'express';
import { AppError } from '../../../application/errors';
import { authenticateMcpToken } from '../../../application/use-cases/mcpToken/AuthenticateMcpToken';
import { mcpTokenRepository } from '../../../config/di';

export async function authenticateMcp(req: Request, res: Response, next: NextFunction) {
  try {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) throw new AppError('No token provided', 401);

    const { userId } = await authenticateMcpToken({ token }, { mcpTokenRepository });

    // The MCP SDK forwards req.auth to the server factory as authInfo.
    Object.assign(req, { auth: { token, clientId: 'mcp', scopes: [], extra: { userId } } });
    next();
  } catch (error) {
    if (error instanceof AppError && error.statusCode === 401) {
      res.setHeader('WWW-Authenticate', 'Bearer');
    }
    next(error);
  }
}
