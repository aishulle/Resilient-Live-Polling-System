import { StudentSessionRepository } from '../repositories/studentSessionRepository';
import { StudentSession } from '@prisma/client';

export interface RegisterSessionData {
  sessionId: string;
  displayName: string;
}

export class SessionService {
  constructor(private sessionRepository: StudentSessionRepository) {}

  async registerSession(data: RegisterSessionData): Promise<StudentSession> {
    // Validate sessionId
    if (!data.sessionId || data.sessionId.trim().length === 0) {
      throw new Error('Session ID is required');
    }

    // Validate displayName
    if (!data.displayName || data.displayName.trim().length === 0) {
      throw new Error('Display name is required');
    }

    if (data.displayName.length > 50) {
      throw new Error('Display name must be 50 characters or less');
    }

    return await this.sessionRepository.upsertSession({
      sessionId: data.sessionId,
      displayName: data.displayName.trim(),
    });
  }

  async markSessionConnected(sessionId: string): Promise<StudentSession> {
    return await this.sessionRepository.markSessionConnected(sessionId);
  }

  async markSessionDisconnected(sessionId: string): Promise<StudentSession> {
    return await this.sessionRepository.markSessionDisconnected(sessionId);
  }

  async getConnectedStudents(): Promise<StudentSession[]> {
    return await this.sessionRepository.getConnectedStudents();
  }

  async getSessionById(sessionId: string): Promise<StudentSession | null> {
    return await this.sessionRepository.getSessionById(sessionId);
  }

  async cleanupOldSessions(): Promise<void> {
    await this.sessionRepository.cleanupOldSessions();
  }
}
