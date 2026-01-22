import React from 'react';
import './PollTimer.css';

interface PollTimerProps {
  remainingSeconds: number;
  isTimerActive: boolean;
  formattedTime: string;
}

export const PollTimer: React.FC<PollTimerProps> = ({ 
  remainingSeconds, 
  isTimerActive, 
  formattedTime 
}) => {
  const getTimerClass = () => {
    if (!isTimerActive) return 'timer-inactive';
    if (remainingSeconds <= 10) return 'timer-critical';
    if (remainingSeconds <= 30) return 'timer-warning';
    return 'timer-normal';
  };

  return (
    <div className="poll-timer-container">
      <div className={`timer-display ${getTimerClass()}`}>
        <span className="timer-label">Time Remaining:</span>
        <span className="timer-value">{formattedTime}</span>
      </div>
      {!isTimerActive && remainingSeconds === 0 && (
        <div className="timer-ended">Poll has ended</div>
      )}
    </div>
  );
};
