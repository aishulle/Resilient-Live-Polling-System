import { Server as SocketIOServer, Socket } from 'socket.io';
import { PollService } from '../services/pollService';
import { VoteService } from '../services/voteService';
import { SessionService } from '../services/sessionService';

export interface SocketData {
  sessionId?: string;
  role?: 'student' | 'teacher';
  displayName?: string;
}

export interface ServerToClientEvents {
  'session:registered': (data: { sessionId: string; role: string; displayName: string }) => void;
  'poll:state': (data: any) => void;
  'poll:started': (data: any) => void;
  'poll:updated': (data: any) => void;
  'poll:ended': (data: any) => void;
  'poll:timer': (data: { pollId: string; remainingSeconds: number; isTimerActive: boolean }) => void;
  'poll:vote:success': (data: any) => void;
  'poll:vote:error': (data: any) => void;
  'error': (data: { message: string }) => void;
}

export interface ClientToServerEvents {
  'session:register': (data: { sessionId: string; displayName: string; role: 'student' | 'teacher' }) => void;
  'poll:getCurrent': (data: { sessionId?: string }) => void;
  'poll:vote': (data: { pollId: string; sessionId: string; optionId: string }) => void;
}

export class SocketHandlers {
  private pollTimers: Map<string, NodeJS.Timeout> = new Map();
  private timerBroadcastIntervals: Map<string, NodeJS.Timeout> = new Map();

  constructor(
    private io: SocketIOServer<ClientToServerEvents, ServerToClientEvents, {}, SocketData>,
    private pollService: PollService,
    private voteService: VoteService,
    private sessionService: SessionService,
  ) {}

  handleConnection(socket: Socket<SocketData, ServerToClientEvents, ClientToServerEvents>): void {
    console.log(`Socket connected: ${socket.id}`);

    // Handle session registration
    (socket as any).on('session:register', async (data: { sessionId: string; displayName: string; role: 'student' | 'teacher' }) => {
      console.log('Received session:register request:', data);
      try {
        await this.sessionService.registerSession({
          sessionId: data.sessionId,
          displayName: data.displayName,
        });

        // Store session data on socket
        socket.data.sessionId = data.sessionId;
        socket.data.role = data.role;
        socket.data.displayName = data.displayName;

        // Join appropriate rooms
        if (data.role === 'teacher') {
          socket.join('teacher');
        } else {
          socket.join('students');
        }

        console.log(`Session registered: ${data.sessionId} (${data.role})`);

        // Send current poll state if available
        const pollState = await this.pollService.getCurrentPoll(data.sessionId);
        if (pollState.activePoll) {
          (socket as any).emit('poll:state', pollState);
        }

        (socket as any).emit('session:registered', { sessionId: data.sessionId, role: data.role, displayName: data.displayName });
      } catch (error) {
        console.error('Session registration error:', error);
        (socket as any).emit('error', { message: 'Failed to register session' });
      }
    });

    // Handle getting current poll
    (socket as any).on('poll:getCurrent', async (data: { sessionId?: string }) => {
      try {
        const pollState = await this.pollService.getCurrentPoll(data.sessionId);
        (socket as any).emit('poll:state', pollState);
      } catch (error) {
        console.error('Get current poll error:', error);
        (socket as any).emit('error', { message: 'Failed to get current poll' });
      }
    });

    // Handle voting (optional - can also use REST)
    (socket as any).on('poll:vote', async (data: { pollId: string; sessionId: string; optionId: string }) => {
      try {
        const voteResult = await this.voteService.submitVote({
          pollId: data.pollId,
          sessionId: data.sessionId,
          optionId: data.optionId,
        });

        // Emit updated aggregates to all clients
        this.io.emit('poll:updated', {
          pollId: data.pollId,
          aggregates: voteResult.aggregates,
          totalVotes: voteResult.aggregates.reduce((sum, agg) => sum + agg.count, 0),
        });

        // Don't end poll early just because all voted - let timer expire naturally
        // This ensures fair timing for all participants

        (socket as any).emit('poll:vote:success', {
          ok: true,
          aggregates: voteResult.aggregates,
          hasVoted: voteResult.hasVoted,
        });
      } catch (error) {
        console.error('Vote error:', error);
        if (error instanceof Error && error.message === 'ALREADY_VOTED') {
          (socket as any).emit('poll:vote:error', { error: 'Already voted' });
        } else {
          (socket as any).emit('poll:vote:error', { error: 'Failed to submit vote' });
        }
      }
    });

    // Handle disconnection
    socket.on('disconnect', async () => {
      console.log(`Socket disconnected: ${socket.id}`);
      
      if (socket.data.sessionId) {
        try {
          await this.sessionService.markSessionDisconnected(socket.data.sessionId);
        } catch (error) {
          console.error('Error marking session as disconnected:', error);
        }
      }
    });
  }

  // Method to emit poll started event
  async emitPollStarted(pollId: string): Promise<void> {
    try {
      const pollState = await this.pollService.getCurrentPoll();
      
      this.io.emit('poll:started', {
        poll: pollState.activePoll,
        serverTime: pollState.serverTime,
        remainingSeconds: pollState.remainingSeconds,
        aggregates: pollState.aggregates,
      });

      // Set up timer to end poll
      if (pollState.activePoll && pollState.remainingSeconds > 0) {
        console.log(`Setting up timer for poll ${pollId} to end in ${pollState.remainingSeconds} seconds`);
        
        // Set up timer broadcast interval - broadcast remaining time every second
        let remainingTime = pollState.remainingSeconds;
        const broadcastInterval = setInterval(async () => {
          try {
            // Broadcast current remaining time
            console.log(`Broadcasting timer update for poll ${pollId}: ${remainingTime}s remaining`);
            
            this.io.emit('poll:timer', {
              pollId,
              remainingSeconds: Math.max(0, remainingTime),
              isTimerActive: remainingTime > 0
            });

            // Decrement after broadcasting
            remainingTime--;

            // When timer reaches 0, end poll immediately
            if (remainingTime <= 0) {
              clearInterval(broadcastInterval);
              this.timerBroadcastIntervals.delete(pollId);
              
              console.log(`Timer reached 0 for poll ${pollId} - ending poll now`);
              await this.pollService.endPoll(pollId);
              const finalAggregates = await this.voteService.getVoteAggregates(pollId);

              // Broadcast final timer state (0) before ending
              this.io.emit('poll:timer', {
                pollId,
                remainingSeconds: 0,
                isTimerActive: false
              });

              console.log(`Emitting poll:ended event for poll ${pollId}`);
              this.io.emit('poll:ended', {
                pollId,
                aggregates: finalAggregates,
                endedAt: new Date().toISOString(),
              });

              this.pollTimers.delete(pollId);
              console.log(`Poll ${pollId} ended successfully`);
            }
          } catch (error) {
            console.error('Error in timer broadcast:', error);
            clearInterval(broadcastInterval);
            this.timerBroadcastIntervals.delete(pollId);
          }
        }, 1000); // Broadcast every second

        this.timerBroadcastIntervals.set(pollId, broadcastInterval);
        
        // Also set up the original timer as a backup
        const timer = setTimeout(async () => {
          try {
            // Clear the broadcast interval if it's still running
            const interval = this.timerBroadcastIntervals.get(pollId);
            if (interval) {
              clearInterval(interval);
              this.timerBroadcastIntervals.delete(pollId);
            }
            
            console.log(`Backup timer expired for poll ${pollId} - ending poll now`);
            await this.pollService.endPoll(pollId);
            const finalAggregates = await this.voteService.getVoteAggregates(pollId);

            console.log(`Emitting poll:ended event for poll ${pollId}`);
            this.io.emit('poll:ended', {
              pollId,
              aggregates: finalAggregates,
              endedAt: new Date().toISOString(),
            });

            this.pollTimers.delete(pollId);
            console.log(`Poll ${pollId} ended successfully`);
          } catch (error) {
            console.error('Error ending poll on backup timer:', error);
          }
        }, pollState.remainingSeconds * 1000);

        this.pollTimers.set(pollId, timer);
      }
    } catch (error) {
      console.error('Error emitting poll started:', error);
    }
  }

  // Method to emit poll updated event
  async emitPollUpdated(pollId: string): Promise<void> {
    try {
      const aggregates = await this.voteService.getVoteAggregates(pollId);
      const totalVotes = aggregates.reduce((sum, agg) => sum + agg.count, 0);

      this.io.emit('poll:updated', {
        pollId,
        aggregates,
        totalVotes,
      });
    } catch (error) {
      console.error('Error emitting poll updated:', error);
    }
  }

  // Method to emit poll ended event
  async emitPollEnded(pollId: string): Promise<void> {
    try {
      console.log(`emitPollEnded called for poll ${pollId}`);
      // Clear any existing timer
      const timer = this.pollTimers.get(pollId);
      if (timer) {
        console.log(`Clearing existing timer for poll ${pollId}`);
        clearTimeout(timer);
        this.pollTimers.delete(pollId);
      }

      const aggregates = await this.voteService.getVoteAggregates(pollId);

      console.log(`Broadcasting poll:ended event to all clients for poll ${pollId}`);
      this.io.emit('poll:ended', {
        pollId,
        aggregates,
        endedAt: new Date().toISOString(),
      });
      console.log(`poll:ended event emitted successfully for poll ${pollId}`);
    } catch (error) {
      console.error('Error emitting poll ended:', error);
    }
  }

  // Clean up all timers
  cleanup(): void {
    this.pollTimers.forEach(timer => clearTimeout(timer));
    this.pollTimers.clear();
    
    // Clean up timer broadcast intervals
    this.timerBroadcastIntervals.forEach(interval => clearInterval(interval));
    this.timerBroadcastIntervals.clear();
  }
}
