import { Router } from 'express';
import sessionRoutes from './sessions';
import { createPollRoutes } from './polls';
import healthRoutes from './health';
import { SocketHandlers } from '../sockets/socketHandlers';

export const createRoutes = (socketHandlers?: SocketHandlers): Router => {
  const router = Router();

  router.use('/sessions', sessionRoutes);
  router.use('/polls', createPollRoutes(socketHandlers));
  router.use('/health', healthRoutes);

  return router;
};

// Default export for backward compatibility
const router = Router();
router.use('/sessions', sessionRoutes);
router.use('/polls', createPollRoutes());
router.use('/health', healthRoutes);

export default router;
