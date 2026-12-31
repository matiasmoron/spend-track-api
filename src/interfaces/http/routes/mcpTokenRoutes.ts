import { Router } from 'express';
import { McpTokenController } from '../controllers/McpTokenController';
import { authenticateJWT } from '../middlewares/authenticate';

const router = Router();
const mcpTokenController = new McpTokenController();

router.post('/', authenticateJWT, mcpTokenController.create.bind(mcpTokenController));
router.get('/', authenticateJWT, mcpTokenController.list.bind(mcpTokenController));
router.delete('/:id', authenticateJWT, mcpTokenController.revoke.bind(mcpTokenController));

export default router;
