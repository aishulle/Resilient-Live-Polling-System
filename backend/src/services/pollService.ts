import { PollRepository, PollWithOptions } from '../repositories/pollRepository';
import { VoteRepository } from '../repositories/voteRepository';
import { PollParticipantRepository } from '../repositories/pollParticipantRepository';
import { StudentSessionRepository } from '../repositories/studentSessionRepository';
import { PollStatus } from '@prisma/client';

export interface PollState {
  activePoll: PollWithOptions | null;
  serverTime: string;
  remainingSeconds: number;
  aggregates: Array<{
    optionId: string;
    optionText: string;
    optionIndex: number;
    count: number;
    percentage: number;
  }>;
  hasVoted?: boolean;
  status: string;
}

export interface CreatePollData {
  question: string;
  options: string[];
  durationSeconds: number;
}

export class PollService {
  constructor(
    private pollRepository: PollRepository,
    private voteRepository: VoteRepository,
    private participantRepository: PollParticipantRepository,
    private sessionRepository: StudentSessionRepository,
  ) {}

  async createPoll(data: CreatePollData): Promise<PollWithOptions> {
    console.log('createPoll called with:', data);
    
    // Validate business rules
    if (data.durationSeconds > 60) {
      throw new Error('Duration cannot exceed 60 seconds');
    }

    if (data.options.length < 2 || data.options.length > 6) {
      throw new Error('Poll must have between 2 and 6 options');
    }

    // Check if we can create a new poll
    console.log('Checking if can create new poll...');
    const canCreate = await this.pollRepository.canCreateNewPoll();
    console.log('Can create new poll:', canCreate);
    if (!canCreate) {
      throw new Error('Cannot create new poll while another poll is active or not completed');
    }

    // Create poll with options
    const pollOptions = data.options.map((text, index) => ({
      text,
      index,
    }));

    const poll = await this.pollRepository.createPoll({
      question: data.question,
      durationSeconds: data.durationSeconds,
      options: pollOptions,
    });

    const pollState = await this.getCurrentPoll();
    console.log('Current poll state after creation:', pollState);

    // Snapshot current connected students as participants
    const connectedStudents = await this.sessionRepository.getConnectedStudents();
    if (connectedStudents.length > 0) {
      await this.participantRepository.createParticipants(
        poll.id,
        connectedStudents.map(student => student.sessionId)
      );
    }

    return poll;
  }

  async getCurrentPoll(sessionId?: string): Promise<PollState> {
    const activePoll = await this.pollRepository.getActivePoll();
    const serverTime = new Date().toISOString();

    if (!activePoll) {
      return {
        activePoll: null,
        serverTime,
        remainingSeconds: 0,
        aggregates: [],
        status: 'NONE',
      };
    }

    // Calculate remaining time
    const remainingSeconds = this.calculateRemainingTime(activePoll.endTime!, serverTime);
    console.log('Timer calculation:', { endTime: activePoll.endTime, serverTime, remainingSeconds });
    
    // Don't auto-end polls here - let the timer broadcast handle ending at exactly 0
    // This prevents premature ending while timer is still counting down

    // Get aggregates
    const aggregates = await this.voteRepository.getVoteAggregates(activePoll.id);

    // Check if user has voted
    let hasVoted = false;
    if (sessionId) {
      hasVoted = await this.voteRepository.hasVoted(activePoll.id, sessionId);
    }

    return {
      activePoll,
      serverTime,
      remainingSeconds,
      aggregates,
      hasVoted,
      status: activePoll.status,
    };
  }

  async endPoll(pollId: string): Promise<void> {
    const poll = await this.pollRepository.getPollById(pollId);
    if (!poll) {
      throw new Error('Poll not found');
    }

    if (poll.status !== PollStatus.ACTIVE) {
      throw new Error('Poll is not active');
    }

    await this.pollRepository.updatePollStatus(pollId, PollStatus.ENDED);
  }

  async checkAndEndPollIfComplete(pollId: string): Promise<boolean> {
    const poll = await this.pollRepository.getPollById(pollId);
    if (!poll || poll.status !== PollStatus.ACTIVE) {
      return false;
    }

    // Only check if time has expired - don't end early even if all voted
    const now = new Date();
    if (poll.endTime && now >= poll.endTime) {
      await this.endPoll(pollId);
      return true;
    }

    // Removed early termination when all participants vote
    // Polls should only end when timer expires for fair timing

    return false;
  }

  async recoverActivePolls(): Promise<PollWithOptions[]> {
    return await this.pollRepository.recoverActivePolls();
  }

  async getPollHistory(limit: number = 20, offset: number = 0): Promise<PollWithOptions[]> {
    return await this.pollRepository.getPollHistory(limit, offset);
  }

  private calculateRemainingTime(endTime: Date, serverTime: string): number {
    const end = new Date(endTime);
    const now = new Date(serverTime);
    const remaining = Math.ceil((end.getTime() - now.getTime()) / 1000);
    return Math.max(0, remaining);
  }
}
