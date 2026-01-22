import React, { useState, useEffect } from 'react';
import { Poll } from '../types/poll';
import { useServerSyncedTimer } from '../hooks/useServerSyncedTimer';
import './PollQuestion.css';

interface PollQuestionProps {
  poll: Poll;
  questionNumber?: number;
  onVote?: (optionId: string) => void;
}

export const PollQuestion: React.FC<PollQuestionProps> = ({
  poll,
  questionNumber = 1,
  onVote
}) => {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);

  
  useEffect(() => {
    setSelectedOption(null);
    setIsSubmitting(false);
    setJustSubmitted(false);
  }, [poll.id]);

  
  const { formattedTime, remainingSeconds } = useServerSyncedTimer(
    poll.remainingSeconds,
    poll.startedAt,
    poll.durationSeconds,
    undefined
  );

  const handleOptionSelect = (optionId: string) => {
    if (!poll.hasVoted) {
      setSelectedOption(optionId);
    }
  };

  const handleSubmit = async () => {
    if (!selectedOption || !onVote || poll.hasVoted || isSubmitting) return;

    if (remainingSeconds <= 0) {
      console.log('Cannot submit vote: time expired');
      return;
    }

    setIsSubmitting(true);
    try {
      await onVote(selectedOption);
      setIsSubmitting(false);
      setJustSubmitted(true);
    } catch (error) {
      console.error('Vote submission failed:', error);
      setIsSubmitting(false);
      setJustSubmitted(false);
    }
  };

  
  const getPercentage = (voteCount: number): number => {
    if (poll.totalVotes === 0) return 0;
    return Math.round((voteCount / poll.totalVotes) * 100);
  };

  
  if (poll.status === 'ENDED' || poll.hasVoted) {
    return (
      <div className="poll-question-page">
        {/*Question Number + Timer */}
        <div className="poll-header-row">
          <span className="question-number">Question {questionNumber}</span>
          <div className="timer-badge">
            <svg className="clock-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span className="timer-text">{formattedTime}</span>
          </div>
        </div>

        {/* Dark header bar with question */}
        <div className="question-header results-question-header">
          <p className="question-text">{poll.question}</p>
        </div>

        {/* Results Card with purple outline */}
        <div className="results-card">
          {poll.options.map((option, index) => {
            const percentage = getPercentage(option.voteCount);
            return (
              <div key={option.id} className="result-row">
                <div
                  className="result-progress-bar"
                  style={{ width: `${percentage}%` }}
                ></div>
                <div className="result-content">
                  <div className="option-badge selected">{index + 1}</div>
                  <span className="option-text">{option.text}</span>
                  <span className="result-percentage">{percentage}%</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Waiting message */}
        <p className="waiting-message">Wait for the teacher to ask a new question..</p>

        {/* Floating Help/Chat Button */}
        <button className="fab-button" aria-label="Help">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className="poll-question-page">
      {/* Header Row: Question Number + Timer */}
      <div className="poll-header-row">
        <span className="question-number">Question {questionNumber}</span>
        <div className="timer-badge">
          <svg className="clock-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <polyline points="12 6 12 12 16 14"></polyline>
          </svg>
          <span className="timer-text">{formattedTime}</span>
        </div>
      </div>

      {/* Main Poll Card with purple outline */}
      <div className="poll-card">
        {/* Dark header bar with question */}
        <div className="question-header">
          <p className="question-text">{poll.question}</p>
        </div>

        {/* Options area */}
        <div className="options-area">
          {poll.options.map((option, index) => (
            <div
              key={option.id}
              className={`option-row ${selectedOption === option.id ? 'selected' : ''}`}
              onClick={() => handleOptionSelect(option.id)}
              tabIndex={0}
              role="radio"
              aria-checked={selectedOption === option.id}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleOptionSelect(option.id);
                }
              }}
            >
              <div className={`option-badge ${selectedOption === option.id ? 'selected' : ''}`}>
                {index + 1}
              </div>
              <span className="option-text">{option.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Submit Button - right aligned */}
      <div className="submit-row">
        <button
          className={`submit-button ${justSubmitted ? 'submitted' : ''}`}
          onClick={handleSubmit}
          disabled={!selectedOption || isSubmitting || justSubmitted || remainingSeconds <= 0}
        >
          {justSubmitted ? '✓ Submitted!' : (isSubmitting ? 'Submitting...' : 'Submit')}
        </button>
      </div>

      {/* Floating Help/Chat Button */}
      <button className="fab-button" aria-label="Help">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
      </button>
    </div>
  );
};
