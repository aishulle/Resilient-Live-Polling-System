import { Router } from 'express';
import { SessionController } from '../controllers/sessionController';
import { SessionService } from '../services/sessionService';
import { StudentSessionRepository } from '../repositories/studentSessionRepository';

const router = Router();
const sessionRepository = new StudentSessionRepository();
const sessionService = new SessionService(sessionRepository);
const sessionController = new SessionController(sessionService);

router.get('/', sessionController.getHealth.bind(sessionController));

export default router;
