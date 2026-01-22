import { Router } from 'express';
import { SessionController } from '../controllers/sessionController';
import { SessionService } from '../services/sessionService';
import { StudentSessionRepository } from '../repositories/studentSessionRepository';
import { validateRequest } from '../middleware/validation';
import { registerSessionSchema } from '../validation/schemas';

const router = Router();
const sessionRepository = new StudentSessionRepository();
const sessionService = new SessionService(sessionRepository);
const sessionController = new SessionController(sessionService);

router.post('/register', validateRequest(registerSessionSchema), sessionController.registerSession.bind(sessionController));

export default router;
