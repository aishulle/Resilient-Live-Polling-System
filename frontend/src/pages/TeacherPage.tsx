import React, { useState, useEffect } from 'react';
import { usePoll } from '../context/PollContext';
import { TeacherCreatePoll } from '../components/TeacherCreatePoll';
import { TeacherHistory } from '../components/TeacherHistory';
import { TeacherLiveResults } from '../components/TeacherLiveResults';
import { useServerSyncedTimer } from '../hooks/useServerSyncedTimer';
import { CreatePollRequest, Poll } from '../types/poll';
import { getApiUrl } from '../config/api';
import './TeacherPage.css';

export const TeacherPage: React.FC = () => {
  const {
    activePoll,
    createPoll,
    refreshState
  } = usePoll();

  const [view, setView] = useState<'create' | 'history' | 'active'>('create');
  const [selectedPoll, setSelectedPoll] = useState<Poll | null>(null);
  const [pollHistory, setPollHistory] = useState<Poll[]>([]);

  
  const currentPoll = activePoll || selectedPoll;

  
  useEffect(() => {
    if (activePoll) {
      setSelectedPoll(activePoll);
    }
  }, [activePoll]);

  
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await fetch(getApiUrl('/api/polls/history?limit=50'));
        if (response.ok) {
          const historyData = await response.json();

          
          const transformedHistory = historyData.map((poll: any) => ({
            id: poll.id,
            question: poll.question,
            status: poll.status,
            durationSeconds: poll.durationSeconds,
            startedAt: poll.startedAt,
            endedAt: poll.endedAt,
            remainingSeconds: 0,
            hasVoted: false,
            options: poll.aggregates?.map((agg: any) => ({
              id: agg.optionId,
              text: agg.optionText,
              voteCount: agg.count
            })) || [],
            totalVotes: poll.aggregates?.reduce((sum: number, agg: any) => sum + agg.count, 0) || 0,
          }));

          setPollHistory(transformedHistory);
        }
      } catch (error) {
        console.error('Failed to fetch poll history:', error);
      }
    };

    if (view === 'history') {
      fetchHistory();
    }
  }, [view]);

  const { formattedTime, isTimerActive } = useServerSyncedTimer(
    currentPoll?.remainingSeconds,
    currentPoll?.startedAt,
    currentPoll?.durationSeconds,
    refreshState
  );

  const handleCreatePoll = async (data: CreatePollRequest) => {
    await createPoll(data);
    setView('active');
  };

  const handleSelectPoll = (poll: Poll) => {
    setSelectedPoll(poll);
    setView('active');
  };

  return (
    <div className="teacher-page">
      {/* View History Button */}
      {view !== 'create' && (
        <button
          className="view-history-button-top"
          onClick={() => setView('history')}
          aria-label="View poll history"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
            <circle cx="12" cy="12" r="3"/>
          </svg>
          View Poll history
        </button>
      )}

      <main className="teacher-main">
        {view === 'create' && (
          <TeacherCreatePoll
            onCreatePoll={handleCreatePoll}
            isLoading={false}
          />
        )}

        {view === 'active' && currentPoll && (
          <div className="active-poll-container">
            {/* Timer Display  */}
            {currentPoll.status === 'ACTIVE' && (
              <div className="poll-timer-top-right">
                <svg className="timer-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <polyline points="12 6 12 12 16 14"/>
                </svg>
                <span className="timer-text">{isTimerActive ? formattedTime : '0:00'}</span>
              </div>
            )}

            {/* Question Header */}
            <div className="teacher-question-section">
              <h3 className="section-label">Question</h3>
              <div className="question-box">
                {currentPoll.question}
              </div>
            </div>

            {/* Live Results */}
            <TeacherLiveResults 
              poll={currentPoll}
              isLive={currentPoll.status === 'ACTIVE'}
            />

            {/* Action Buttons */}
            <div className="teacher-actions">
              {currentPoll.status === 'ENDED' && (
                <button
                  className="action-button primary"
                  onClick={() => setView('create')}
                >
                  + Ask a new question
                </button>
              )}
            </div>
          </div>
        )}

        {view === 'active' && !currentPoll && (
          <div className="no-active-poll">
            <h2>No Active Poll</h2>
            <p>Create a new poll to get started.</p>
          </div>
        )}

        {view === 'history' && (
          <TeacherHistory
            polls={pollHistory}
            onSelectPoll={handleSelectPoll}
          />
        )}
      </main>
    </div>
  );
};
