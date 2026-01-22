import { PollService } from '../../services/pollService';
import { PollRepository } from '../../repositories/pollRepository';
import { VoteRepository } from '../../repositories/voteRepository';
import { PollParticipantRepository } from '../../repositories/pollParticipantRepository';
import { StudentSessionRepository } from '../../repositories/studentSessionRepository';
import { PollStatus } from '@prisma/client';

// Mock repositories
const mockPollRepository = {
  createPoll: jest.fn(),
  getActivePoll: jest.fn(),
  getPollById: jest.fn(),
  updatePollStatus: jest.fn(),
  getPollHistory: jest.fn(),
  canCreateNewPoll: jest.fn(),
  recoverActivePolls: jest.fn(),
} as unknown as PollRepository;

const mockVoteRepository = {
  getVoteAggregates: jest.fn(),
  hasVoted: jest.fn(),
} as unknown as VoteRepository;

const mockParticipantRepository = {
  createParticipants: jest.fn(),
  hasAllParticipantsVoted: jest.fn(),
} as unknown as PollParticipantRepository;

const mockSessionRepository = {
  getConnectedStudents: jest.fn(),
} as unknown as StudentSessionRepository;

describe('PollService', () => {
  let pollService: PollService;

  beforeEach(() => {
    jest.clearAllMocks();
    pollService = new PollService(
      mockPollRepository,
      mockVoteRepository,
      mockParticipantRepository,
      mockSessionRepository
    );
  });

  describe('createPoll', () => {
    it('should create a poll successfully', async () => {
      // Arrange
      const pollData = {
        question: 'Test question?',
        options: ['Option 1', 'Option 2'],
        durationSeconds: 30,
      };

      const mockPoll = {
        id: 'poll-1',
        question: pollData.question,
        durationSeconds: pollData.durationSeconds,
        status: PollStatus.ACTIVE,
        startTime: new Date(),
        endTime: new Date(),
        options: [
          { id: 'opt-1', text: 'Option 1', index: 0 },
          { id: 'opt-2', text: 'Option 2', index: 1 },
        ],
      };

      (mockPollRepository.canCreateNewPoll as jest.Mock).mockResolvedValue(true);
      (mockPollRepository.createPoll as jest.Mock).mockResolvedValue(mockPoll);
      (mockSessionRepository.getConnectedStudents as jest.Mock).mockResolvedValue([
        { sessionId: 'session-1' },
        { sessionId: 'session-2' },
      ]);

      // Act
      const result = await pollService.createPoll(pollData);

      // Assert
      expect(mockPollRepository.canCreateNewPoll).toHaveBeenCalled();
      expect(mockPollRepository.createPoll).toHaveBeenCalledWith({
        question: pollData.question,
        durationSeconds: pollData.durationSeconds,
        options: [
          { text: 'Option 1', index: 0 },
          { text: 'Option 2', index: 1 },
        ],
      });
      expect(mockParticipantRepository.createParticipants).toHaveBeenCalledWith(
        'poll-1',
        ['session-1', 'session-2']
      );
      expect(result).toEqual(mockPoll);
    });

    it('should throw error if duration exceeds 60 seconds', async () => {
      const pollData = {
        question: 'Test question?',
        options: ['Option 1', 'Option 2'],
        durationSeconds: 61,
      };

      await expect(pollService.createPoll(pollData)).rejects.toThrow(
        'Duration cannot exceed 60 seconds'
      );
    });

    it('should throw error if too few options', async () => {
      const pollData = {
        question: 'Test question?',
        options: ['Option 1'],
        durationSeconds: 30,
      };

      await expect(pollService.createPoll(pollData)).rejects.toThrow(
        'Poll must have between 2 and 6 options'
      );
    });

    it('should throw error if cannot create new poll', async () => {
      const pollData = {
        question: 'Test question?',
        options: ['Option 1', 'Option 2'],
        durationSeconds: 30,
      };

      (mockPollRepository.canCreateNewPoll as jest.Mock).mockResolvedValue(false);

      await expect(pollService.createPoll(pollData)).rejects.toThrow(
        'Cannot create new poll while another poll is active or not completed'
      );
    });
  });

  describe('getCurrentPoll', () => {
    it('should return null when no active poll', async () => {
      (mockPollRepository.getActivePoll as jest.Mock).mockResolvedValue(null);

      const result = await pollService.getCurrentPoll();

      expect(result.activePoll).toBeNull();
      expect(result.remainingSeconds).toBe(0);
      expect(result.aggregates).toEqual([]);
      expect(result.status).toBe('NONE');
    });

    it('should return poll state with remaining time', async () => {
      const mockPoll = {
        id: 'poll-1',
        question: 'Test question?',
        durationSeconds: 60,
        status: PollStatus.ACTIVE,
        startTime: new Date(Date.now() - 30000), // 30 seconds ago
        endTime: new Date(Date.now() + 30000), // 30 seconds from now
        options: [
          { id: 'opt-1', text: 'Option 1', index: 0 },
          { id: 'opt-2', text: 'Option 2', index: 1 },
        ],
      };

      const mockAggregates = [
        { optionId: 'opt-1', optionText: 'Option 1', optionIndex: 0, count: 5, percentage: 50 },
        { optionId: 'opt-2', optionText: 'Option 2', optionIndex: 1, count: 5, percentage: 50 },
      ];

      (mockPollRepository.getActivePoll as jest.Mock).mockResolvedValue(mockPoll);
      (mockVoteRepository.getVoteAggregates as jest.Mock).mockResolvedValue(mockAggregates);
      (mockVoteRepository.hasVoted as jest.Mock).mockResolvedValue(false);

      const result = await pollService.getCurrentPoll('session-1');

      expect(result.activePoll).toEqual(mockPoll);
      expect(result.remainingSeconds).toBeGreaterThan(25); // Should be around 30 seconds
      expect(result.remainingSeconds).toBeLessThan(35);
      expect(result.aggregates).toEqual(mockAggregates);
      expect(result.hasVoted).toBe(false);
      expect(result.status).toBe('ACTIVE');
    });
  });

  describe('calculateRemainingTime', () => {
    it('should calculate correct remaining time', async () => {
      const endTime = new Date(Date.now() + 30000); // 30 seconds from now
      const mockPoll = {
        id: 'poll-1',
        endTime,
        options: [],
      };

      (mockPollRepository.getActivePoll as jest.Mock).mockResolvedValue(mockPoll);
      (mockVoteRepository.getVoteAggregates as jest.Mock).mockResolvedValue([]);

      const result = await pollService.getCurrentPoll();

      expect(result.remainingSeconds).toBeGreaterThan(25);
      expect(result.remainingSeconds).toBeLessThan(35);
    });

    it('should return 0 if poll has ended', async () => {
      const endTime = new Date(Date.now() - 10000); // 10 seconds ago
      const mockPoll = {
        id: 'poll-1',
        endTime,
        options: [],
      };

      (mockPollRepository.getActivePoll as jest.Mock).mockResolvedValue(mockPoll);
      (mockVoteRepository.getVoteAggregates as jest.Mock).mockResolvedValue([]);

      const result = await pollService.getCurrentPoll();

      expect(result.remainingSeconds).toBe(0);
    });
  });
});
