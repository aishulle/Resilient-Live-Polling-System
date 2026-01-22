import React, { useState, useEffect } from 'react';
import { Poll } from '../types/poll';
import './PollOptions.css';

interface PollOptionsProps {
  poll: Poll;
  onVote: (optionId: string) => void;
  disabled?: boolean;
}

export const PollOptions: React.FC<PollOptionsProps> = ({ poll, onVote, disabled = false }) => {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);

  
  useEffect(() => {
    if (poll.hasVoted) {
      setSelectedOption(null);
      setIsSubmitting(false);
      setJustSubmitted(false);
    }
  }, [poll.hasVoted, poll.id]);

  const getPercentage = (votes: number): number => {
    if (poll.totalVotes === 0) return 0;
    return Math.round((votes / poll.totalVotes) * 100);
  };

  const isVotingDisabled = disabled || poll.status !== 'ACTIVE' || poll.hasVoted;

  const handleOptionSelect = (optionId: string) => {
    if (!isVotingDisabled) {
      setSelectedOption(optionId);
    }
  };

  const handleSubmitVote = async () => {
    if (!selectedOption || isVotingDisabled || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onVote(selectedOption);
      
      setIsSubmitting(false);
      setJustSubmitted(true);
      
    } catch (error) {
      
      console.error('Vote submission failed:', error);
      setIsSubmitting(false);
      setJustSubmitted(false);
      
      if (error instanceof Error && error.message.includes('Already voted')) {
        
        setJustSubmitted(true);
      }
    }
  };

  return (
    <div className="poll-options-container">
      <div className="options-list">
        {poll.options.map((option) => (
          <div key={option.id} className="poll-option">
            <button
              onClick={() => handleOptionSelect(option.id)}
              disabled={isVotingDisabled}
              className={`option-button ${selectedOption === option.id ? 'selected' : ''}`}
            >
              <span className="option-text">{option.text}</span>
              <span className="option-votes">{option.voteCount} votes</span>
              {poll.status === 'ENDED' && (
                <span className="option-percentage">{getPercentage(option.voteCount)}%</span>
              )}
            </button>
          </div>
        ))}
      </div>
      {!poll.hasVoted && poll.status === 'ACTIVE' && (
        <div className="submit-vote-container">
          <button
            onClick={handleSubmitVote}
            disabled={!selectedOption || isSubmitting || justSubmitted}
            className={`submit-vote-button ${justSubmitted ? 'submitted' : ''}`}
          >
            {justSubmitted ? '✓ Submitted!' : (isSubmitting ? 'Submitting...' : 'Submit Vote')}
          </button>
        </div>
      )}
      {poll.hasVoted && poll.status === 'ACTIVE' && (
        <div className="vote-confirmation">
          Your vote has been recorded!
        </div>
      )}
    </div>
  );
};
