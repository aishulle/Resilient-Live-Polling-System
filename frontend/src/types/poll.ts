export type PollStatus = 'PENDING' | 'ACTIVE' | 'ENDED';

export type PollRole = 'student' | 'teacher';

export interface PollOption {
  id: string;
  text: string;
  voteCount: number;
}

export interface Poll {
  id: string;
  question: string;
  options: PollOption[];
  status: PollStatus;
  durationSeconds: number;
  startedAt?: string;
  endedAt?: string;
  remainingSeconds?: number;
  totalVotes: number;
  hasVoted: boolean;
}

export interface CreatePollRequest {
  question: string;
  options: string[];
  durationSeconds: number;
  correctAnswerIndex?: number;
}

export interface VoteRequest {
  pollId: string;
  optionId: string;
}

export interface StudentJoinRequest {
  displayName: string;
}

export interface PollState {
  activePoll: Poll | null;
  role: PollRole | null;
  sessionId: string | null;
  displayName: string | null;
  socketConnected: boolean;
  error: string | null;
}

export interface PollContextType extends PollState {
  connectAsStudent: (name: string) => Promise<void>;
  connectAsTeacher: () => Promise<void>;
  createPoll: (data: CreatePollRequest) => Promise<void>;
  vote: (optionId: string) => Promise<void>;
  refreshState: () => Promise<void>;
  clearError: () => void;
}
