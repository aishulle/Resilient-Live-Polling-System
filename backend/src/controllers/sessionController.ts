import { Request, Response } from 'express';
import { SessionService } from '../services/sessionService';

export class SessionController {
  constructor(private sessionService: SessionService) {}

  async registerSession(req: Request, res: Response): Promise<void> {
    try {
      const { sessionId, displayName } = req.body;

      const session = await this.sessionService.registerSession({
        sessionId,
        displayName,
      });

      res.json({
        sessionId: session.sessionId,
        displayName: session.displayName,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('required') || error.message.includes('Display name')) {
          res.status(400).json({ error: error.message });
          return;
        }
      }
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getHealth(_req: Request, res: Response): Promise<void> {
    try {
      res.json({ ok: true, timestamp: new Date().toISOString() });
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}
