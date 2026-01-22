import React from 'react';
import { Poll } from '../types/poll';
import './TeacherHistory.css';

interface TeacherHistoryProps {
  polls: Poll[];
  onSelectPoll?: (poll: Poll) => void;
}

interface OptionRowProps {
  index: number;
  text: string;
  voteCount: number;
  totalVotes: number;
  isLeading: boolean;
}

const OptionRow: React.FC<OptionRowProps> = ({ index, text, voteCount, totalVotes, isLeading }) => {
  const percentage = totalVotes === 0 ? 0 : Math.round((voteCount / totalVotes) * 100);
  const hasVotes = percentage > 0;

  return (
    <div className={`history-option-row ${isLeading ? 'leading' : ''}`}>
      
      <div
        className="history-progress-fill"
        style={{ width: `${percentage}%` }}
        aria-hidden="true"
      />

      
      <div className="history-row-content">
        
        <div className={`history-option-badge ${hasVotes ? 'has-votes' : ''}`}>
          {index + 1}
        </div>

        
        <span className="history-option-text">{text}</span>

        
        <span className="history-percentage">{percentage}%</span>
      </div>
    </div>
  );
};

interface ResultCardProps {
  poll: Poll;
  questionNumber: number;
}

const ResultCard: React.FC<ResultCardProps> = ({ poll, questionNumber }) => {
  
  const maxVotes = Math.max(...poll.options.map(opt => opt.voteCount));

  return (
    <div className="history-question-block">
      
      <div className="history-question-label">Question {questionNumber}</div>

      
      <div className="history-results-card">
        <div className="history-card-header">
          <p className="history-question-text">{poll.question}</p>
        </div>

        {/* Options result section */}
        <div className="history-options-list">
          {poll.options.map((option, index) => (
            <OptionRow
              key={option.id}
              index={index}
              text={option.text}
              voteCount={option.voteCount}
              totalVotes={poll.totalVotes}
              isLeading={option.voteCount === maxVotes && maxVotes > 0}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export const TeacherHistory: React.FC<TeacherHistoryProps> = ({ polls }) => {
  // Show ended polls in reverse chronological order
  const endedPolls = polls.filter(p => p.status === 'ENDED').reverse();

  return (
    <div className="poll-history-page">
      {/* Page title - centered, large, bold */}
      <h1 className="poll-history-title">View Poll History</h1>

      {/* Content area - centered with max width */}
      <div className="poll-history-content">
        {endedPolls.length === 0 ? (
          <div className="no-history-message">No poll history available yet</div>
        ) : (
          endedPolls.map((poll, index) => (
            <ResultCard
              key={poll.id}
              poll={poll}
              questionNumber={index + 1}
            />
          ))
        )}
      </div>
    </div>
  );
};
