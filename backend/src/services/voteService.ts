import { VoteRepository } from '../repositories/voteRepository';
import { PollRepository } from '../repositories/pollRepository';
import { PollParticipantRepository } from '../repositories/pollParticipantRepository';
import { StudentSessionRepository } from '../repositories/studentSessionRepository';
import { PollStatus } from '@prisma/client';

export interface VoteData {
  pollId: string;
  optionId: string;
  sessionId: string;
}

export interface VoteResult {
  ok: boolean;
  aggregates: Array<{
    optionId: string;
    optionText: string;
    optionIndex: number;
    count: number;
    percentage: number;
  }>;
  hasVoted: boolean;
  shouldEndPoll: boolean;
}

export class VoteService {
  constructor(
    private voteRepository: VoteRepository,
    private pollRepository: PollRepository,
    private participantRepository: PollParticipantRepository,
    private sessionRepository: StudentSessionRepository,
  ) {}

  async submitVote(data: VoteData): Promise<VoteResult> {
    // Validate poll exists and is active
    const poll = await this.pollRepository.getPollById(data.pollId);
    if (!poll) {
      throw new Error('Poll not found');
    }

    if (poll.status !== PollStatus.ACTIVE) {
      throw new Error('Poll is not active');
    }

    // Check if poll has ended
    if (poll.endTime && new Date() >= poll.endTime) {
      throw new Error('Poll has ended');
    }

    // Validate option belongs to poll
    const optionExists = poll.options.some(option => option.id === data.optionId);
    if (!optionExists) {
      throw new Error('Invalid option for this poll');
    }

    console.log('VoteService.submitVote called with:', { pollId: data.pollId, sessionId: data.sessionId, optionId: data.optionId, optionExists });

    // Check if already voted
    const hasVoted = await this.voteRepository.hasVoted(data.pollId, data.sessionId);
    if (hasVoted) {
      throw new Error('ALREADY_VOTED');
    }

    // Ensure the session exists before creating the vote
    // This handles cases where the user might have disconnected and reconnected
    // or is voting via HTTP without establishing a socket connection first
    try {
      await this.sessionRepository.upsertSession({
        sessionId: data.sessionId,
        displayName: `User_${data.sessionId.substring(0, 8)}`, // Default name if not connected via socket
      });
    } catch (error) {
      console.error('Failed to upsert session:', error);
      throw new Error('Failed to register session. Please try again.');
    }

    try {
      // Create vote
      await this.voteRepository.createVote({
        pollId: data.pollId,
        sessionId: data.sessionId,
        optionId: data.optionId,
      });
    } catch (error) {
      // Handle any database constraint errors
      if (error instanceof Error) {
        if (error.message.includes('Foreign key constraint')) {
          throw new Error('Session not found. Please refresh the page and reconnect.');
        }
        if (error.message.includes('Unique constraint')) {
          throw new Error('ALREADY_VOTED');
        }
      }
      throw error;
    }

    // Get updated aggregates
    const aggregates = await this.voteRepository.getVoteAggregates(data.pollId);

    // Check if poll should end (all participants voted)
    const shouldEndPoll = await this.participantRepository.hasAllParticipantsVoted(data.pollId);

    console.log('VoteService result:', { hasVoted, shouldEndPoll, aggregates });

    return {
      ok: true,
      aggregates,
      hasVoted,
      shouldEndPoll,
    };
  }

  async getVoteAggregates(pollId: string): Promise<Array<{
    optionId: string;
    optionText: string;
    optionIndex: number;
    count: number;
    percentage: number;
  }>> {
    return await this.voteRepository.getVoteAggregates(pollId);
  }

  async hasVoted(pollId: string, sessionId: string): Promise<boolean> {
    return await this.voteRepository.hasVoted(pollId, sessionId);
  }
}
