import { useEffect, useState } from 'react';

export const useServerSyncedTimer = (
  remainingSeconds: number | undefined,
  _startedAt: string | undefined,
  _durationSeconds: number | undefined,
  onTimerEnd?: () => void
) => {
  const [localRemainingSeconds, setLocalRemainingSeconds] = useState<number>(0);
  const [isTimerActive, setIsTimerActive] = useState(false);

  // Simply use the server-provided value - no client-side calculation
  useEffect(() => {
    if (remainingSeconds !== undefined && remainingSeconds >= 0) {
      setLocalRemainingSeconds(remainingSeconds);
      setIsTimerActive(remainingSeconds > 0);
      
      // Trigger callback when timer reaches 0
      if (remainingSeconds === 0 && onTimerEnd) {
        onTimerEnd();
      }
    } else {
      setLocalRemainingSeconds(0);
      setIsTimerActive(false);
    }
  }, [remainingSeconds, onTimerEnd]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return {
    remainingSeconds: localRemainingSeconds,
    isTimerActive,
    formattedTime: formatTime(localRemainingSeconds),
  };
};
