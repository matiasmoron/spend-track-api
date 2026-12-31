import cors from 'cors';
import express, { Express } from 'express';
import { AppError } from '../application/errors';
import { BaseResponse } from '../interfaces/http/utils/BaseResponse';

const ALLOWED_ORIGINS = [
  'http://localhost:4200',
  'https://expense-tracker-app-smoky-seven.vercel.app',
];

const app = express();

export function initExpress(): Express {
  app.disable('x-powered-by');

  // The MCP endpoint is called by AI clients (server to server) and authenticates with a
  // bearer token, so the browser origin allowlist and the strict Content-Type check do not apply.
  const isMcpRequest = (path: string) => path === '/api/mcp' || path === '/api/mcp/';

  const corsWithAllowlist = cors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void
    ) => {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  });

  app.use((req, res, next) =>
    isMcpRequest(req.path) ? next() : corsWithAllowlist(req, res, next)
  );

  app.options('*', cors());

  app.use(
    express.json({
      strict: true,
      verify: (_req, _res, buf, _encoding) => {
        try {
          JSON.parse(buf.toString());
        } catch {
          throw new AppError('INVALID_JSON', 400);
        }
      },
    })
  );

  app.use((req, res, next) => {
    if (
      isMcpRequest(req.path) ||
      req.method === 'GET' ||
      (req.method === 'DELETE' && !req.headers['content-length']) ||
      req.headers['content-type'] === 'application/json'
    ) {
      return next();
    }

    return BaseResponse.error(
      res,
      {
        message: 'Content-Type must be application/json',
      },
      400
    );
  });

  return app;
}
