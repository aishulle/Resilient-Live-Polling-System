import React from 'react';
import { Poll } from '../types/poll';
import './PollResults.css';

interface PollResultsProps {
  poll: Poll;
  questionNumber?: number;
  onViewHistory?: () => void;
  onCreateNewPoll?: () => void;
  compact?: boolean; 
}

export const PollResults: React.FC<PollResultsProps> = ({ poll, questionNumber = 1, onViewHistory, onCreateNewPoll, compact = false }) => {
  const getPercentage = (votes: number): number => {
    if (poll.totalVotes === 0) return 0;
    return Math.round((votes / poll.totalVotes) * 100);
  };


  return (
    <div className={compact ? "poll-results-compact" : "poll-results-page"}>
      {!compact && (
        
        <button className="view-history-button" onClick={onViewHistory}>
          <span className="eye-icon">👁</span>
          View Poll History
        </button>
      )}

      
      {/* Header Row - Question label */}
      {compact && (
        <div className="poll-header">
          <span className="question-number">Question {questionNumber || 1}</span>
        </div>
      )}

      
      <div className={compact ? "poll-card" : "poll-results-card"}>
        <div className="question-container">
          <p className="question-text">{poll.question}</p>
        </div>

        
        <div className="options-area">
        <div className="results-container">
          {poll.options.map((option, index) => {
            const percentage = getPercentage(option.voteCount);
            
            return (
              <div 
                key={option.id} 
                className="result-option"
              >
                <div className="result-bar-container">
                  <div className="result-content">
                    <div className="option-icon" style={{ 
                      color: percentage > 0 ? '#333' : '#7c5cdb',
                      backgroundColor: '#fff',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                      transition: 'all 0.3s ease'
                    }}>{index + 1}</div>
                    <span className="option-text" style={{ 
                      color: percentage > 0 ? '#333' : '#333',
                      transition: 'color 0.3s ease'
                    }}>{option.text}</span>
                  </div>
                  <div 
                    className="result-bar-fill"
                    style={{ 
                      width: `${percentage}%`,
                      opacity: percentage > 0 ? 1 : 0,
                      transition: 'width 0.6s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease',
                      minWidth: percentage > 0 ? '80px' : '0px'
                    }}
                  ></div>
                  <div className="result-stats">
                    <span className={`vote-percentage ${percentage === Math.max(...poll.options.map(opt => getPercentage(opt.voteCount))) && percentage > 0 ? 'leading' : ''}`}>
                      {percentage}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        </div>
      </div>

      {!compact && (
        <button className="new-poll-button" onClick={onCreateNewPoll}>
          + Ask a new question
        </button>
      )}
    </div>
  );
};
