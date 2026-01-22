import { prisma } from '../database';
import { Poll, PollStatus, PollOption, StudentSession } from '@prisma/client';

export type PollWithOptions = Poll & {
  options: PollOption[];
};

export type PollWithDetails = Poll & {
  options: PollOption[];
  votes: Array<{
    id: string;
    sessionId: string;
    optionId: string;
    createdAt: Date;
  }>;
  participants: Array<{
    sessionId: string;
    student: StudentSession;
  }>;
};

export class PollRepository {
  async createPoll(data: {
    question: string;
    durationSeconds: number;
    options: Array<{ text: string; index: number }>;
  }): Promise<PollWithOptions> {
    return await prisma.poll.create({
      data: {
        question: data.question,
        durationSeconds: data.durationSeconds,
        status: PollStatus.ACTIVE,
        startTime: new Date(),
        endTime: new Date(Date.now() + data.durationSeconds * 1000),
        options: {
          create: data.options,
        },
      },
      include: {
        options: true,
      },
    });
  }

  async getActivePoll(): Promise<PollWithOptions | null> {
    return await prisma.poll.findFirst({
      where: {
        status: PollStatus.ACTIVE,
      },
      include: {
        options: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async getPollById(pollId: string): Promise<PollWithDetails | null> {
    return await prisma.poll.findUnique({
      where: { id: pollId },
      include: {
        options: true,
        votes: {
          select: {
            id: true,
            sessionId: true,
            optionId: true,
            createdAt: true,
          },
        },
        participants: {
          include: {
            student: true,
          },
        },
      },
    });
  }

  async updatePollStatus(pollId: string, status: PollStatus): Promise<Poll> {
    return await prisma.poll.update({
      where: { id: pollId },
      data: { 
        status,
        ...(status === PollStatus.ENDED ? { endTime: new Date() } : {}),
      },
    });
  }

  async getPollHistory(limit: number = 20, offset: number = 0): Promise<PollWithOptions[]> {
    return await prisma.poll.findMany({
      where: {
        status: PollStatus.ENDED,
      },
      include: {
        options: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
      skip: offset,
    });
  }

  async canCreateNewPoll(): Promise<boolean> {
    const activePoll = await this.getActivePoll();
    if (activePoll) {
      console.log('Found active poll:', {
        id: activePoll.id,
        status: activePoll.status,
        endTime: activePoll.endTime,
        startTime: activePoll.startTime,
        durationSeconds: activePoll.durationSeconds
      });
      
      // For debugging: Force end any expired active polls
      const now = new Date();
      if (activePoll.endTime && new Date(activePoll.endTime) < now) {
        console.log('Active poll has expired, ending it...');
        await this.updatePollStatus(activePoll.id, PollStatus.ENDED);
        return true;
      }
      
      return false;
    }

    // Allow creating new polls if there's no active poll
    return true;
  }

  async recoverActivePolls(): Promise<PollWithOptions[]> {
    const now = new Date();
    
    // Find polls that are marked ACTIVE but should have ended
    const expiredPolls = await prisma.poll.findMany({
      where: {
        status: PollStatus.ACTIVE,
        endTime: {
          lte: now,
        },
      },
    });

    // Mark them as ENDED
    if (expiredPolls.length > 0) {
      await prisma.poll.updateMany({
        where: {
          id: {
            in: expiredPolls.map(p => p.id),
          },
        },
        data: {
          status: PollStatus.ENDED,
        },
      });
    }

    // Return still-active polls
    return await prisma.poll.findMany({
      where: {
        status: PollStatus.ACTIVE,
        endTime: {
          gt: now,
        },
      },
      include: {
        options: true,
      },
    });
  }
}
