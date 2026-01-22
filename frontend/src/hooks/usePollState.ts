import { useState, useCallback } from 'react';
import { Poll, PollRole } from '../types/poll';

export const usePollState = () => {
  const [activePoll, setActivePoll] = useState<Poll | null>(null);
  const [role, setRole] = useState<PollRole | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updatePoll = useCallback((poll: Poll | null) => {
    setActivePoll(poll);
  }, []);

  const setRoleAndSession = useCallback((newRole: PollRole, newSessionId: string, newName?: string) => {
    setRole(newRole);
    setSessionId(newSessionId);
    if (newName) {
      setDisplayName(newName);
    }
  }, []);

  const setConnectionStatus = useCallback((connected: boolean) => {
    setSocketConnected(connected);
  }, []);

  const setErrorState = useCallback((errorMessage: string | null) => {
    setError(errorMessage);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const resetState = useCallback(() => {
    setActivePoll(null);
    setRole(null);
    setSessionId(null);
    setDisplayName(null);
    setError(null);
  }, []);

  return {
    activePoll,
    role,
    sessionId,
    displayName,
    socketConnected,
    error,
    updatePoll,
    setRoleAndSession,
    setConnectionStatus,
    setErrorState,
    clearError,
    resetState,
  };
};
