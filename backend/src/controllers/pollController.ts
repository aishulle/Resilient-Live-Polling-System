import { Request, Response } from 'express';
import { PollService } from '../services/pollService';
import { VoteService } from '../services/voteService';
import { SocketHandlers } from '../sockets/socketHandlers';

export class PollController {
  constructor(
    private pollService: PollService,
    private voteService: VoteService,
    private socketHandlers?: SocketHandlers,
  ) {}

  async createPoll(req: Request, res: Response): Promise<void> {
    try {
      const { question, options, durationSeconds } = req.body;

      const poll = await this.pollService.createPoll({
        question,
        options,
        durationSeconds,
      });

      const pollState = await this.pollService.getCurrentPoll();

      // Emit poll started event to all connected clients
      if (this.socketHandlers) {
        await this.socketHandlers.emitPollStarted(poll.id);
      }

      res.status(201).json({
        poll,
        remainingSeconds: pollState.remainingSeconds,
        aggregates: pollState.aggregates,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Cannot create new poll while another poll is active or not completed') {
          res.status(409).json({ error: error.message });
          return;
        }
        if (error.message.includes('Duration') || error.message.includes('options')) {
          res.status(400).json({ error: error.message });
          return;
        }
      }
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getCurrentPoll(req: Request, res: Response): Promise<void> {
    try {
      const { sessionId } = req.query;

      const pollState = await this.pollService.getCurrentPoll(
        sessionId as string | undefined
      );

      res.json(pollState);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async vote(req: Request, res: Response): Promise<void> {
    try {
      const { pollId } = req.params;
      const { sessionId, optionId } = req.body;

      if (!pollId) {
        res.status(400).json({ error: 'Poll ID is required' });
        return;
      }

      const voteResult = await this.voteService.submitVote({
        pollId,
        sessionId,
        optionId,
      });

      // Emit poll updated event to all clients
      if (this.socketHandlers && pollId) {
        await this.socketHandlers.emitPollUpdated(pollId);
      }

      // If poll should end, end it
      if (voteResult.shouldEndPoll && pollId) {
        await this.pollService.endPoll(pollId);

        // Emit poll ended event
        if (this.socketHandlers) {
          await this.socketHandlers.emitPollEnded(pollId);
        }
      }

      res.json({
        ok: true,
        aggregates: voteResult.aggregates,
        hasVoted: voteResult.hasVoted,
        pollEnded: voteResult.shouldEndPoll,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'ALREADY_VOTED') {
          res.status(409).json({ error: 'Already voted' });
          return;
        }
        if (error.message.includes('not found') || error.message.includes('not active') || error.message.includes('ended')) {
          res.status(400).json({ error: error.message });
          return;
        }
      }
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async endPoll(req: Request, res: Response): Promise<void> {
    try {
      const { pollId } = req.params;

      if (!pollId) {
        res.status(400).json({ error: 'Poll ID is required' });
        return;
      }

      await this.pollService.endPoll(pollId);

      const aggregates = await this.voteService.getVoteAggregates(pollId);

      // Emit poll ended event to all clients
      if (this.socketHandlers) {
        await this.socketHandlers.emitPollEnded(pollId);
      }

      res.json({
        ok: true,
        pollId,
        aggregates,
        endedAt: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('not found') || error.message.includes('not active')) {
          res.status(400).json({ error: error.message });
          return;
        }
      }
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  async getPollHistory(req: Request, res: Response): Promise<void> {
    try {
      const limit = parseInt(req.query['limit'] as string) || 20;
      const offset = parseInt(req.query['offset'] as string) || 0;

      const polls = await this.pollService.getPollHistory(limit, offset);

      // Get aggregates for each poll
      const pollsWithAggregates = await Promise.all(
        polls.map(async (poll) => {
          const aggregates = await this.voteService.getVoteAggregates(poll.id);
          return {
            ...poll,
            aggregates,
          };
        })
      );

      res.json(pollsWithAggregates);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}
