import { prisma } from '../database';
import { PollParticipant, Prisma } from '@prisma/client';

export class PollParticipantRepository {
  async createParticipants(pollId: string, sessionIds: string[]): Promise<Prisma.BatchPayload> {
    const participants = sessionIds.map(sessionId => ({
      pollId,
      sessionId,
    }));

    return await prisma.pollParticipant.createMany({
      data: participants,
    });
  }

  async getParticipantsByPoll(pollId: string): Promise<PollParticipant[]> {
    return await prisma.pollParticipant.findMany({
      where: {
        pollId,
      },
    });
  }

  async hasAllParticipantsVoted(pollId: string): Promise<boolean> {
    const participants = await this.getParticipantsByPoll(pollId);
    
    if (participants.length === 0) {
      return false;
    }

    const votedSessionIds = await prisma.vote.findMany({
      where: {
        pollId,
      },
      select: {
        sessionId: true,
      },
      distinct: ['sessionId'],
    });

    return participants.every(participant => 
      votedSessionIds.some(vote => vote.sessionId === participant.sessionId)
    );
  }

  async getParticipantCount(pollId: string): Promise<number> {
    return await prisma.pollParticipant.count({
      where: {
        pollId,
      },
    });
  }

  async getVotedParticipantCount(pollId: string): Promise<number> {
    const votedSessionIds = await prisma.vote.findMany({
      where: {
        pollId,
      },
      select: {
        sessionId: true,
      },
      distinct: ['sessionId'],
    });

    return votedSessionIds.length;
  }
}
