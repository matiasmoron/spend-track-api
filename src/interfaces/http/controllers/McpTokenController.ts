import { NextFunction, Response } from 'express';
import { AppError } from '../../../application/errors';
import { createMcpToken } from '../../../application/use-cases/mcpToken/CreateMcpToken';
import { listMcpTokens } from '../../../application/use-cases/mcpToken/ListMcpTokens';
import { revokeMcpToken } from '../../../application/use-cases/mcpToken/RevokeMcpToken';
import { mcpTokenRepository } from '../../../config/di';
import { CreateMcpTokenDTO } from '../../validators/mcpToken/CreateMcpTokenDTO';
import { AuthenticatedRequest } from '../types/AuthenticatedRequest';
import { BaseResponse } from '../utils/BaseResponse';
import { validateDTO } from '../utils/validateDTO';

export class McpTokenController {
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = await validateDTO(CreateMcpTokenDTO, req.body);
      const result = await createMcpToken(
        { userId: req.user.id, name: dto.name, expiresInDays: dto.expiresInDays },
        { mcpTokenRepository }
      );
      BaseResponse.success(res, result, 201);
    } catch (error) {
      next(error);
    }
  }

  async list(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await listMcpTokens({ userId: req.user.id }, { mcpTokenRepository });
      BaseResponse.success(res, result);
    } catch (error) {
      next(error);
    }
  }

  async revoke(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const tokenId = Number(req.params.id);
      if (!Number.isInteger(tokenId)) throw new AppError('Invalid token id', 400);

      await revokeMcpToken({ userId: req.user.id, tokenId }, { mcpTokenRepository });
      BaseResponse.success(res, { message: 'Token revoked' });
    } catch (error) {
      next(error);
    }
  }
}
