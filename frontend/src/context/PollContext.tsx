import React, { createContext, useContext, useEffect } from 'react';
import { useSocket } from '../hooks/useSocket';
import { usePollState } from '../hooks/usePollState';
import { useSession } from '../hooks/useSession';
import { PollContextType } from '../types/poll';
import { CreatePollRequest } from '../types/poll';
import { getApiUrl } from '../config/api';

const PollContext = createContext<PollContextType | undefined>(undefined);

export const usePoll = () => {
  const context = useContext(PollContext);
  if (!context) {
    throw new Error('usePoll must be used within a PollProvider');
  }
  return context;
};

export const PollProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { socket, isConnected } = useSocket();
  const pollState = usePollState();
  const { session, saveSession } = useSession();

  const connectAsStudent = async (name: string) => {
    console.log('connectAsStudent called. Socket connected:', socket?.connected, 'Socket exists:', !!socket);
    
    // Try to connect socket if not connected
    if (!socket || !socket.connected) {
      console.log('Socket not connected, attempting to connect...');
      // The socket should auto-connect, let's wait a bit
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    // Check again after waiting
    if (!socket || !socket.connected) {
      console.error('Socket still not connected after waiting');
      pollState.setErrorState('Socket not connected - please refresh the page');
      return;
    }

    try {
      const sessionId = `student_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      console.log('Attempting to join as student:', { name, sessionId });
      
      socket.emit('session:register', { 
        sessionId, 
        displayName: name, 
        role: 'student' 
      });
      
      console.log('Student join emitted, waiting for response...');
    } catch (error) {
      console.error('Student join error:', error);
      pollState.setErrorState('Failed to join as student');
    }
  };

  const connectAsTeacher = async () => {
    console.log('connectAsTeacher called. Socket connected:', socket?.connected);
    
    if (!socket || !socket.connected) {
      console.error('Socket not connected for teacher');
      pollState.setErrorState('Socket not connected');
      return;
    }

    try {
      const sessionId = `teacher_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      console.log('Attempting to join as teacher:', { sessionId });
      
      socket.emit('session:register', { 
        sessionId, 
        displayName: 'Teacher', 
        role: 'teacher' 
      });
      
      console.log('Teacher join emitted, waiting for response...');
    } catch (error) {
      console.error('Teacher join error:', error);
      pollState.setErrorState('Failed to join as teacher');
    }
  };

  const createPoll = async (data: CreatePollRequest) => {
    console.log('Starting poll creation with data:', data);
    console.log('Socket connected:', socket?.connected);
    
    try {
      console.log('Sending request to backend...');
      const response = await fetch(getApiUrl('/api/polls'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      console.log('Response status:', response.status, response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Backend error:', response.status, errorText);
        pollState.setErrorState(`Failed to create poll: ${errorText}`);
        return;
      }

      const result = await response.json();
      // Backend returns { poll, remainingSeconds, aggregates }
      console.log('Raw backend response:', result);
      console.log('Backend response structure:', {
        hasPoll: !!result.poll,
        pollKeys: result.poll ? Object.keys(result.poll) : [],
        hasRemainingSeconds: 'remainingSeconds' in result,
        remainingSeconds: result.remainingSeconds,
        hasAggregates: 'aggregates' in result,
        aggregates: result.aggregates
      });
      if (result.poll) {
        const frontendPoll = {
          ...result.poll,
          remainingSeconds: result.remainingSeconds || 0,
          options: result.poll.options || result.aggregates?.map((agg: any) => ({
            id: agg.optionId,
            text: agg.optionText,
            voteCount: agg.count
          })) || [],
          totalVotes: result.aggregates?.reduce((sum: number, agg: any) => sum + agg.count, 0) || 0,
          hasVoted: result.hasVoted || false,
        };
        console.log('Created poll with timer:', frontendPoll);
        pollState.updatePoll(frontendPoll);
        console.log('Poll state updated successfully');
      }
    } catch (error) {
      console.error('Frontend error:', error);
      pollState.setErrorState(`Failed to create poll: ${error}`);
    }
  };

  const vote = async (optionId: string) => {
    // Clear any previous errors
    pollState.clearError();

    if (!pollState.activePoll) {
      pollState.setErrorState('No active poll');
      return;
    }

    // Check if user has already voted
    if (pollState.activePoll.hasVoted) {
      pollState.setErrorState('You have already voted in this poll');
      return;
    }

    if (pollState.activePoll.status === 'ENDED') {
      pollState.setErrorState('Cannot vote on ended poll');
      return;
    }

    // CLIENT-SIDE VALIDATION: Prevent voting if time has expired
    // Check remaining time to prevent race conditions
    if (pollState.activePoll.remainingSeconds !== undefined &&
        pollState.activePoll.remainingSeconds <= 0) {
      pollState.setErrorState('Poll time has expired');
      return;
    }

    // Get current poll ID from state to ensure we're voting on the right poll
    const currentPollId = pollState.activePoll?.id;

    console.log('Attempting to vote:', {
      optionId,
      pollId: currentPollId,
      sessionId: pollState.sessionId,
      pollExists: !!currentPollId,
      hasVoted: pollState.activePoll.hasVoted
    });

    if (!currentPollId) {
      pollState.setErrorState('No active poll ID available');
      return;
    }

    try {
      const response = await fetch(getApiUrl(`/api/polls/${currentPollId}/vote`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          optionId,
          sessionId: pollState.sessionId
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to vote' }));
        console.error('Vote failed:', errorData);
        throw new Error(errorData.error || 'Failed to vote');
      }

      await response.json();
      // Clear error on success
      pollState.clearError();
      // Poll will be updated via socket events
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to vote';
      console.error('Vote error:', errorMessage);
      pollState.setErrorState(errorMessage);
      throw error; // Re-throw so the component knows it failed
    }
  };

  const refreshState = async () => {
    if (!socket || !socket.connected) {
      pollState.setErrorState('Socket not connected');
      return;
    }

    try {
      socket.emit('poll:getCurrent', { sessionId: pollState.sessionId || undefined });
    } catch (error) {
      pollState.setErrorState('Failed to refresh state');
    }
  };

  const clearError = () => {
    pollState.clearError();
  };

  // Update connection status
  useEffect(() => {
    pollState.setConnectionStatus(isConnected);
  }, [isConnected]);

  // STATE RECOVERY: Auto-fetch current poll state on mount and reconnection
  // This ensures the UI resumes correctly after page refresh or network reconnection
  useEffect(() => {
    if (!socket || !isConnected) return;

    // If user has a saved session, automatically restore state
    if (session?.sessionId && session?.role) {
      console.log('🔄 Restoring session:', session);

      // Re-register session with server
      socket.emit('session:register', {
        sessionId: session.sessionId,
        displayName: session.displayName,
        role: session.role,
      });

      // Fetch current poll state (server will send via poll:state event)
      // This handles mid-poll page refresh: teacher or student gets current state
      socket.emit('poll:getCurrent', { sessionId: session.sessionId });
    }
  }, [socket, isConnected, session?.sessionId]); // Only run when socket connects

  useEffect(() => {
    if (!socket) return;

    socket.on('session:registered' as any, (data: any) => {
      console.log('Session registered response:', data);
      // Use the displayName from the join request, not from session
      const displayName = data.displayName || session?.displayName;
      pollState.setRoleAndSession(data.role, data.sessionId, displayName);
      saveSession({
        sessionId: data.sessionId,
        displayName: displayName || '',
        role: data.role,
      });
      console.log('Set displayName to:', displayName);
      console.log('Session saved successfully');
    });

    socket.on('poll:state' as any, (data: any) => {
      console.log('Received poll state:', data);
      if (data.activePoll) {
        // Transform backend poll structure to frontend format
        const frontendPoll = {
          ...data.activePoll,
          options: data.activePoll.options || data.aggregates?.map((agg: any) => ({
            id: agg.optionId,
            text: agg.optionText,
            voteCount: agg.count
          })) || [],
          totalVotes: data.aggregates?.reduce((sum: number, agg: any) => sum + agg.count, 0) || 0,
          remainingSeconds: data.remainingSeconds || 0,
          hasVoted: data.hasVoted || false,
        };
        console.log('🔄 Transformed poll for frontend:', frontendPoll);
        pollState.updatePoll(frontendPoll);
      } else {
        // No active poll - clear any existing poll state
        console.log('🚫 No active poll in state, clearing poll state');
        pollState.updatePoll(null);
      }
    });

    socket.on('poll:started' as any, (data: any) => {
      console.log('Poll started event received:', data);
      if (data.poll) {
        const frontendPoll = {
          ...data.poll,
          remainingSeconds: data.remainingSeconds || 0,
          options: data.poll.options || data.aggregates?.map((agg: any) => ({
            id: agg.optionId,
            text: agg.optionText,
            voteCount: agg.count
          })) || [],
          totalVotes: data.aggregates?.reduce((sum: number, agg: any) => sum + agg.count, 0) || 0,
          hasVoted: data.hasVoted || false,
        };
        console.log('Poll started - updating frontend:', frontendPoll);
        pollState.updatePoll(frontendPoll);
      }
    });

    socket.on('poll:updated' as any, (data: any) => {
      // Update poll with new vote counts
      if (pollState.activePoll && pollState.activePoll.id === data.pollId) {
        // Update options with new vote counts from aggregates
        const updatedOptions = data.aggregates?.map((agg: any) => ({
          id: agg.optionId,
          text: agg.optionText,
          voteCount: agg.count
        })) || pollState.activePoll.options;

        const updatedPoll = {
          ...pollState.activePoll,
          options: updatedOptions,
          totalVotes: data.totalVotes,
          // Keep same remainingSeconds - timer should continue
          remainingSeconds: pollState.activePoll.remainingSeconds,
        };
        console.log('Poll updated - updating frontend:', updatedPoll);
        pollState.updatePoll(updatedPoll);
      }
    });

    socket.on('poll:timer' as any, (data: any) => {
      console.log('Timer update received:', data);
      
      // Update the current poll's remaining seconds
      if (pollState.activePoll && pollState.activePoll.id === data.pollId) {
        const updatedPoll = {
          ...pollState.activePoll,
          remainingSeconds: data.remainingSeconds,
        };
        console.log('Updating timer for poll:', updatedPoll);
        pollState.updatePoll(updatedPoll);
      }
    });

    socket.on('poll:ended' as any, (data: any) => {
      console.log('POLL ENDED EVENT RECEIVED:', data);
      console.log('Current active poll:', pollState.activePoll?.id);
      console.log('Event poll ID:', data.pollId);

      if (pollState.activePoll && pollState.activePoll.id === data.pollId) {
        // Update poll options with final aggregates
        const finalOptions = data.aggregates?.map((agg: any) => ({
          id: agg.optionId,
          text: agg.optionText,
          voteCount: agg.count
        })) || pollState.activePoll.options;

        const finalTotalVotes = data.aggregates?.reduce((sum: number, agg: any) => sum + agg.count, 0) || pollState.activePoll.totalVotes;

        const endedPoll = {
          ...pollState.activePoll,
          status: 'ENDED' as const,
          endedAt: data.endedAt,
          options: finalOptions,
          totalVotes: finalTotalVotes,
        };
        console.log('Updating poll to ENDED state:', endedPoll);
        pollState.updatePoll(endedPoll);
      } else {
        console.log('No matching active poll found or poll ID mismatch');
      }
    });

    socket.on('poll:vote:success' as any, () => {
      // Immediately update hasVoted to prevent duplicate votes
      if (pollState.activePoll) {
        pollState.updatePoll({
          ...pollState.activePoll,
          hasVoted: true,
        });
      }
      // Also refresh to get updated vote counts
      refreshState();
    });

    socket.on('poll:vote:error' as any, (error: any) => {
      pollState.setErrorState(error.error);
    });

    socket.on('error' as any, (error: any) => {
      pollState.setErrorState(error.message);
    });

    return () => {
      socket.off('session:registered' as any);
      socket.off('poll:state' as any);
      socket.off('poll:started' as any);
      socket.off('poll:updated' as any);
      socket.off('poll:timer' as any);
      socket.off('poll:ended' as any);
      socket.off('poll:vote:success' as any);
      socket.off('poll:vote:error' as any);
      socket.off('error' as any);
    };
  }, [socket, session, saveSession, pollState, refreshState]);

  const contextValue: PollContextType = {
    ...pollState,
    connectAsStudent,
    connectAsTeacher,
    createPoll,
    vote,
    refreshState,
    clearError,
  };

  return (
    <PollContext.Provider value={contextValue}>
      {children}
    </PollContext.Provider>
  );
};
