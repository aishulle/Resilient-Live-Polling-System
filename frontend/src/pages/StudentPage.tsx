import React from 'react';
import { usePoll } from '../context/PollContext';
import { StudentOnboarding } from '../components/StudentOnboarding';
import { PollQuestion } from '../components/PollQuestion';
import { ConnectionStatus } from '../components/ConnectionStatus';
import { StudentWaiting } from '../components/StudentWaiting';
import './StudentPage.css';

export const StudentPage: React.FC = () => {
  const { 
    activePoll, 
    displayName, 
    socketConnected, 
    error, 
    connectAsStudent, 
    vote, 
    refreshState,
    clearError 
  } = usePoll();

  const [isJoining, setIsJoining] = React.useState(false);

  const handleJoinPoll = async (name: string) => {
    setIsJoining(true);
    try {
      await connectAsStudent(name);
      clearError();
      // Request poll state after joining and wait a bit for response
      setTimeout(() => {
        refreshState();
        // Request again after a delay to ensure we get the poll
        setTimeout(() => refreshState(), 1000);
      }, 500);
    } finally {
      setIsJoining(false);
    }
  };

  const handleVote = async (optionId: string) => {
    await vote(optionId);
  };

  const showOnboarding = !displayName;
  const showWaiting = displayName && !activePoll;
  const showPoll = activePoll && displayName;

  // Debug logging
  console.log('StudentPage state:', { displayName, activePoll, showOnboarding, showWaiting, showPoll });

  return (
    <div className={`student-page ${showWaiting ? 'waiting-mode' : ''}`}>
      {!showWaiting && (
        <header className="student-header">
          {/* <h1>Student Portal</h1> */}
          <ConnectionStatus isConnected={socketConnected} error={error} />
          {displayName && <div className="welcome-message">Welcome, {displayName}!</div>}
        </header>
      )}

      <main className={`student-main ${showWaiting ? 'waiting-main' : ''}`}>
        {showOnboarding && (
          <StudentOnboarding 
            onSubmit={handleJoinPoll}
            isLoading={isJoining}
          />
        )}

        {showWaiting && (
          <StudentWaiting displayName={displayName!} />
        )}

        {showPoll && (
          <div className="poll-container">
            <PollQuestion
              poll={activePoll}
              onVote={handleVote}
            />
          </div>
        )}
      </main>
    </div>
  );
};
