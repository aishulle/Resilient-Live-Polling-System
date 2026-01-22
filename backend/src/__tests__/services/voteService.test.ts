import { VoteService } from '../../services/voteService';
import { VoteRepository } from '../../repositories/voteRepository';
import { PollRepository } from '../../repositories/pollRepository';
import { PollParticipantRepository } from '../../repositories/pollParticipantRepository';
import { StudentSessionRepository } from '../../repositories/studentSessionRepository';
import { PollStatus } from '@prisma/client';

// Mock repositories
const mockVoteRepository = {
  createVote: jest.fn(),
  hasVoted: jest.fn(),
  getVoteAggregates: jest.fn(),
} as unknown as VoteRepository;

const mockPollRepository = {
  getPollById: jest.fn(),
} as unknown as PollRepository;

const mockParticipantRepository = {
  hasAllParticipantsVoted: jest.fn(),
} as unknown as PollParticipantRepository;

const mockSessionRepository = {
  upsertSession: jest.fn(),
} as unknown as StudentSessionRepository;

describe('VoteService', () => {
  let voteService: VoteService;

  beforeEach(() => {
    jest.clearAllMocks();
    voteService = new VoteService(
      mockVoteRepository,
      mockPollRepository,
      mockParticipantRepository,
      mockSessionRepository
    );
  });

  describe('submitVote', () => {
    it('should submit vote successfully', async () => {
      // Arrange
      const voteData = {
        pollId: 'poll-1',
        sessionId: 'session-1',
        optionId: 'option-1',
      };

      const mockPoll = {
        id: 'poll-1',
        status: PollStatus.ACTIVE,
        endTime: new Date(Date.now() + 30000), // 30 seconds from now
        options: [
          { id: 'option-1', text: 'Option 1', index: 0 },
          { id: 'option-2', text: 'Option 2', index: 1 },
        ],
      };

      const mockVote = {
        id: 'vote-1',
        pollId: voteData.pollId,
        optionId: voteData.optionId,
        sessionId: voteData.sessionId,
        createdAt: new Date(),
        option: { id: 'option-1', text: 'Option 1', index: 0 },
      };

      const mockAggregates = [
        { optionId: 'option-1', optionText: 'Option 1', optionIndex: 0, count: 1, percentage: 100 },
        { optionId: 'option-2', optionText: 'Option 2', optionIndex: 1, count: 0, percentage: 0 },
      ];

      (mockPollRepository.getPollById as jest.Mock).mockResolvedValue(mockPoll);
      (mockVoteRepository.hasVoted as jest.Mock).mockResolvedValue(false);
      (mockSessionRepository.upsertSession as jest.Mock).mockResolvedValue({ sessionId: voteData.sessionId });
      (mockVoteRepository.createVote as jest.Mock).mockResolvedValue(mockVote);
      (mockVoteRepository.getVoteAggregates as jest.Mock).mockResolvedValue(mockAggregates);
      (mockParticipantRepository.hasAllParticipantsVoted as jest.Mock).mockResolvedValue(false);

      // Act
      const result = await voteService.submitVote(voteData);

      // Assert
      expect(mockPollRepository.getPollById).toHaveBeenCalledWith('poll-1');
      expect(mockVoteRepository.hasVoted).toHaveBeenCalledWith('poll-1', 'session-1');
      expect(mockSessionRepository.upsertSession).toHaveBeenCalledWith({
        sessionId: voteData.sessionId,
        displayName: expect.stringContaining('User_'),
      });
      expect(mockVoteRepository.createVote).toHaveBeenCalledWith(voteData);
      expect(result.ok).toBe(true);
      expect(result.aggregates).toEqual(mockAggregates);
      expect(result.hasVoted).toBe(true);
      expect(result.shouldEndPoll).toBe(false);
    });

    it('should throw error if poll not found', async () => {
      const voteData = {
        pollId: 'nonexistent-poll',
        sessionId: 'session-1',
        optionId: 'option-1',
      };

      (mockPollRepository.getPollById as jest.Mock).mockResolvedValue(null);

      await expect(voteService.submitVote(voteData)).rejects.toThrow('Poll not found');
    });

    it('should throw error if poll is not active', async () => {
      const voteData = {
        pollId: 'poll-1',
        sessionId: 'session-1',
        optionId: 'option-1',
      };

      const mockPoll = {
        id: 'poll-1',
        status: PollStatus.ENDED,
        options: [],
      };

      (mockPollRepository.getPollById as jest.Mock).mockResolvedValue(mockPoll);

      await expect(voteService.submitVote(voteData)).rejects.toThrow('Poll is not active');
    });

    it('should throw error if poll has ended', async () => {
      const voteData = {
        pollId: 'poll-1',
        sessionId: 'session-1',
        optionId: 'option-1',
      };

      const mockPoll = {
        id: 'poll-1',
        status: PollStatus.ACTIVE,
        endTime: new Date(Date.now() - 10000), // 10 seconds ago
        options: [],
      };

      (mockPollRepository.getPollById as jest.Mock).mockResolvedValue(mockPoll);

      await expect(voteService.submitVote(voteData)).rejects.toThrow('Poll has ended');
    });

    it('should throw error if option does not belong to poll', async () => {
      const voteData = {
        pollId: 'poll-1',
        sessionId: 'session-1',
        optionId: 'invalid-option',
      };

      const mockPoll = {
        id: 'poll-1',
        status: PollStatus.ACTIVE,
        endTime: new Date(Date.now() + 30000),
        options: [
          { id: 'option-1', text: 'Option 1', index: 0 },
          { id: 'option-2', text: 'Option 2', index: 1 },
        ],
      };

      (mockPollRepository.getPollById as jest.Mock).mockResolvedValue(mockPoll);

      await expect(voteService.submitVote(voteData)).rejects.toThrow('Invalid option for this poll');
    });

    it('should throw ALREADY_VOTED error if user has already voted', async () => {
      const voteData = {
        pollId: 'poll-1',
        sessionId: 'session-1',
        optionId: 'option-1',
      };

      const mockPoll = {
        id: 'poll-1',
        status: PollStatus.ACTIVE,
        endTime: new Date(Date.now() + 30000),
        options: [
          { id: 'option-1', text: 'Option 1', index: 0 },
        ],
      };

      (mockPollRepository.getPollById as jest.Mock).mockResolvedValue(mockPoll);
      (mockVoteRepository.hasVoted as jest.Mock).mockResolvedValue(true);

      await expect(voteService.submitVote(voteData)).rejects.toThrow('ALREADY_VOTED');
    });

    it('should end poll if all participants have voted', async () => {
      const voteData = {
        pollId: 'poll-1',
        sessionId: 'session-1',
        optionId: 'option-1',
      };

      const mockPoll = {
        id: 'poll-1',
        status: PollStatus.ACTIVE,
        endTime: new Date(Date.now() + 30000),
        options: [
          { id: 'option-1', text: 'Option 1', index: 0 },
        ],
      };

      const mockAggregates = [
        { optionId: 'option-1', optionText: 'Option 1', optionIndex: 0, count: 1, percentage: 100 },
      ];

      (mockPollRepository.getPollById as jest.Mock).mockResolvedValue(mockPoll);
      (mockVoteRepository.hasVoted as jest.Mock).mockResolvedValue(false);
      (mockSessionRepository.upsertSession as jest.Mock).mockResolvedValue({ sessionId: voteData.sessionId });
      (mockVoteRepository.createVote as jest.Mock).mockResolvedValue({
        id: 'vote-1',
        ...voteData,
      });
      (mockVoteRepository.getVoteAggregates as jest.Mock).mockResolvedValue(mockAggregates);
      (mockParticipantRepository.hasAllParticipantsVoted as jest.Mock).mockResolvedValue(true);

      const result = await voteService.submitVote(voteData);

      expect(result.shouldEndPoll).toBe(true);
    });
  });

  describe('hasVoted', () => {
    it('should return true if user has voted', async () => {
      (mockVoteRepository.hasVoted as jest.Mock).mockResolvedValue(true);

      const result = await voteService.hasVoted('poll-1', 'session-1');

      expect(result).toBe(true);
      expect(mockVoteRepository.hasVoted).toHaveBeenCalledWith('poll-1', 'session-1');
    });

    it('should return false if user has not voted', async () => {
      (mockVoteRepository.hasVoted as jest.Mock).mockResolvedValue(false);

      const result = await voteService.hasVoted('poll-1', 'session-1');

      expect(result).toBe(false);
    });
  });
});
