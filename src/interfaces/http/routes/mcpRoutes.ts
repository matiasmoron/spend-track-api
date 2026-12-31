import { toNodeHandler } from '@modelcontextprotocol/node';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { Router, Request, Response, NextFunction } from 'express';
import { buildMcpServer } from '../../mcp/server';
import { authenticateMcp } from '../middlewares/authenticateMcp';

// Stateless: a fresh server per request, built for the user that owns the token.
const handler = toNodeHandler(
  createMcpHandler((ctx) => buildMcpServer(ctx.authInfo.extra.userId as number))
);

const router = Router();

router.all('/', authenticateMcp, (req: Request, res: Response, next: NextFunction) => {
  // express.json() already consumed the stream, so the parsed body is handed over.
  handler(req, res, req.method === 'POST' ? req.body : undefined).catch(next);
});

export default router;
