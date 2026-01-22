import { useEffect, useState } from 'react';

export interface SessionData {
  sessionId: string;
  displayName: string;
  role: 'student' | 'teacher';
}

export const useSession = () => {
  const [session, setSession] = useState<SessionData | null>(null);

  const saveSession = (data: SessionData) => {
    sessionStorage.setItem('pollSession', JSON.stringify(data));
    setSession(data);
  };

  const loadSession = (): SessionData | null => {
    const stored = sessionStorage.getItem('pollSession');
    if (stored) {
      try {
        const data = JSON.parse(stored) as SessionData;
        setSession(data);
        return data;
      } catch {
        clearSession();
      }
    }
    return null;
  };

  const clearSession = () => {
    sessionStorage.removeItem('pollSession');
    setSession(null);
  };

  useEffect(() => {
    loadSession();
  }, []);

  return {
    session,
    saveSession,
    loadSession,
    clearSession,
  };
};
