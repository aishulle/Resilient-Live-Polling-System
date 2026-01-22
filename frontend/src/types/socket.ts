export type ServerToClientEvents = {
  'session:register': (data: { sessionId: string; role: 'student' | 'teacher' }) => void;
  'poll:state': (data: { activePoll: any; serverTime: string; remainingSeconds: number; aggregates: any[] }) => void;
  'poll:started': (data: { poll: any; serverTime: string; remainingSeconds: number; aggregates: any[] }) => void;
  'poll:updated': (data: { pollId: string; aggregates: any[]; totalVotes: number }) => void;
  'poll:ended': (data: { pollId: string; aggregates: any[]; endedAt: string }) => void;
  'poll:vote:success': (data: { ok: boolean; aggregates: any[]; hasVoted: boolean }) => void;
  'poll:vote:error': (data: { error: string }) => void;
  'error': (error: { message: string }) => void;
};

export type ClientToServerEvents = {
  'session:register': (data: { sessionId: string; displayName: string; role: 'student' | 'teacher' }) => void;
  'poll:getCurrent': (data?: { sessionId?: string }) => void;
  'poll:vote': (data: { pollId: string; sessionId: string; optionId: string }) => void;
};
