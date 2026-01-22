import { prisma } from '../database';
import { StudentSession } from '@prisma/client';

export class StudentSessionRepository {
  async upsertSession(data: {
    sessionId: string;
    displayName: string;
  }): Promise<StudentSession> {
    return await prisma.studentSession.upsert({
      where: {
        sessionId: data.sessionId,
      },
      update: {
        displayName: data.displayName,
        connected: true,
        lastSeenAt: new Date(),
      },
      create: {
        sessionId: data.sessionId,
        displayName: data.displayName,
        connected: true,
        lastSeenAt: new Date(),
      },
    });
  }

  async markSessionConnected(sessionId: string): Promise<StudentSession> {
    return await prisma.studentSession.update({
      where: { sessionId },
      data: {
        connected: true,
        lastSeenAt: new Date(),
      },
    });
  }

  async markSessionDisconnected(sessionId: string): Promise<StudentSession> {
    return await prisma.studentSession.update({
      where: { sessionId },
      data: {
        connected: false,
        lastSeenAt: new Date(),
      },
    });
  }

  async getConnectedStudents(): Promise<StudentSession[]> {
    const thirtySecondsAgo = new Date(Date.now() - 30 * 1000);
    
    return await prisma.studentSession.findMany({
      where: {
        OR: [
          {
            connected: true,
          },
          {
            lastSeenAt: {
              gte: thirtySecondsAgo,
            },
          },
        ],
      },
    });
  }

  async getSessionById(sessionId: string): Promise<StudentSession | null> {
    return await prisma.studentSession.findUnique({
      where: { sessionId },
    });
  }

  async cleanupOldSessions(): Promise<void> {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    
    await prisma.studentSession.deleteMany({
      where: {
        AND: [
          {
            connected: false,
          },
          {
            lastSeenAt: {
              lt: oneHourAgo,
            },
          },
        ],
      },
    });
  }
}
