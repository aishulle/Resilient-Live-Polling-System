import { Router } from 'express';
import { PollController } from '../controllers/pollController';
import { PollService } from '../services/pollService';
import { VoteService } from '../services/voteService';
import { PollRepository } from '../repositories/pollRepository';
import { VoteRepository } from '../repositories/voteRepository';
import { PollParticipantRepository } from '../repositories/pollParticipantRepository';
import { StudentSessionRepository } from '../repositories/studentSessionRepository';
import { validateRequest, validateQuery } from '../middleware/validation';
import { createPollSchema, voteSchema, getCurrentPollSchema, pollHistorySchema } from '../validation/schemas';
import { SocketHandlers } from '../sockets/socketHandlers';

export const createPollRoutes = (socketHandlers?: SocketHandlers): Router => {
  const router = Router();

  // Initialize repositories
  const pollRepository = new PollRepository();
  const voteRepository = new VoteRepository();
  const participantRepository = new PollParticipantRepository();
  const sessionRepository = new StudentSessionRepository();

  // Initialize services
  const pollService = new PollService(pollRepository, voteRepository, participantRepository, sessionRepository);
  const voteService = new VoteService(voteRepository, pollRepository, participantRepository, sessionRepository);

  // Initialize controller with socket handlers
  const pollController = new PollController(pollService, voteService, socketHandlers);

  // Routes
  router.post('/', validateRequest(createPollSchema), pollController.createPoll.bind(pollController));
  router.get('/current', validateQuery(getCurrentPollSchema), pollController.getCurrentPoll.bind(pollController));
  router.post('/:pollId/vote', validateRequest(voteSchema), pollController.vote.bind(pollController));
  router.post('/:pollId/end', pollController.endPoll.bind(pollController));
  router.get('/history', validateQuery(pollHistorySchema), pollController.getPollHistory.bind(pollController));

  return router;
};

// Default export for backward compatibility (without socket handlers)
export default createPollRoutes();
