import { prisma } from '../database';
import { Vote, PollOption } from '@prisma/client';

export type VoteWithOption = Vote & {
  option: PollOption;
};

export class VoteRepository {
  async createVote(data: {
    pollId: string;
    optionId: string;
    sessionId: string;
  }): Promise<VoteWithOption> {
    return await prisma.vote.create({
      data: {
        pollId: data.pollId,
        optionId: data.optionId,
        sessionId: data.sessionId,
      },
      include: {
        option: true,
      },
    });
  }

  async hasVoted(pollId: string, sessionId: string): Promise<boolean> {
    const vote = await prisma.vote.findUnique({
      where: {
        pollId_sessionId: {
          pollId,
          sessionId,
        },
      },
    });
    return !!vote;
  }

  async getVotesByPoll(pollId: string): Promise<VoteWithOption[]> {
    return await prisma.vote.findMany({
      where: {
        pollId,
      },
      include: {
        option: true,
      },
    });
  }

  async getVoteCountByOption(pollId: string, optionId: string): Promise<number> {
    return await prisma.vote.count({
      where: {
        pollId,
        optionId,
      },
    });
  }

  async getTotalVotesByPoll(pollId: string): Promise<number> {
    return await prisma.vote.count({
      where: {
        pollId,
      },
    });
  }

  async getVoteAggregates(pollId: string): Promise<Array<{
    optionId: string;
    optionText: string;
    optionIndex: number;
    count: number;
    percentage: number;
  }>> {
    const votes = await this.getVotesByPoll(pollId);
    const totalVotes = votes.length;

    if (totalVotes === 0) {
      // Return all options with 0 votes
      const poll = await prisma.poll.findUnique({
        where: { id: pollId },
        include: { options: true },
      });

      if (!poll) {
        return [];
      }

      return poll.options.map(option => ({
        optionId: option.id,
        optionText: option.text,
        optionIndex: option.index,
        count: 0,
        percentage: 0,
      }));
    }

    const optionCounts = new Map<string, number>();
    
    votes.forEach(vote => {
      const currentCount = optionCounts.get(vote.optionId) || 0;
      optionCounts.set(vote.optionId, currentCount + 1);
    });

    // Get all options for this poll to ensure we return all options even with 0 votes
    const poll = await prisma.poll.findUnique({
      where: { id: pollId },
      include: { options: true },
    });

    if (!poll) {
      return [];
    }

    return poll.options.map(option => {
      const count = optionCounts.get(option.id) || 0;
      const percentage = Math.round((count / totalVotes) * 100);
      
      return {
        optionId: option.id,
        optionText: option.text,
        optionIndex: option.index,
        count,
        percentage,
      };
    });
  }
}
