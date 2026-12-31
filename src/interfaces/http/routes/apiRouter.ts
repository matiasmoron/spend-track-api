import { Router } from 'express';
import expenseRoutes from './expenseRoutes';
import groupRoutes from './groupRoutes';
import healthRouter from './healthRoutes';
import invitationRoute from './invitationRoute';
import mcpRoutes from './mcpRoutes';
import mcpTokenRoutes from './mcpTokenRoutes';
import paymentRoutes from './paymentRoutes';
import userRoutes from './userRoutes';

const apiRouter = Router();

apiRouter.use('/expenses', expenseRoutes);
apiRouter.use('/groups', groupRoutes);
apiRouter.use('/health', healthRouter);
apiRouter.use('/invitations', invitationRoute);
apiRouter.use('/mcp', mcpRoutes);
apiRouter.use('/mcp-tokens', mcpTokenRoutes);
apiRouter.use('/payments', paymentRoutes);
apiRouter.use('/users', userRoutes);

export const apiRouterPrefix = '/api';

export default apiRouter;
