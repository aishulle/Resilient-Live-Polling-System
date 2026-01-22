import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Poll, PollOption } from '../types/poll';
import './TeacherLiveResults.css';

interface TeacherLiveResultsProps {
  poll: Poll;
  isLive: boolean;
  expectedVoters?: number; 
}

interface AnimatedOption extends PollOption {
  animatedVoteCount: number;
  animatedPercentage: number;
  previousVoteCount: number;
  isNewVote: boolean;
}


const AnimatedNumber: React.FC<{ value: number; duration?: number; className?: string }> = ({
  value,
  duration = 500,
  className = ''
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const [isAnimating, setIsAnimating] = useState(false);
  const previousValue = useRef(value);

  useEffect(() => {
    if (previousValue.current === value) return;

    const startValue = previousValue.current;
    const endValue = value;
    const startTime = performance.now();

    setIsAnimating(true);

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      
      const easeOutCubic = 1 - Math.pow(1 - progress, 3);
      const currentValue = Math.round(startValue + (endValue - startValue) * easeOutCubic);

      setDisplayValue(currentValue);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setIsAnimating(false);
        previousValue.current = value;
      }
    };

    requestAnimationFrame(animate);
  }, [value, duration]);

  return (
    <span className={`${className} ${isAnimating ? 'counting' : ''}`}>
      {displayValue}
    </span>
  );
};

export const TeacherLiveResults: React.FC<TeacherLiveResultsProps> = ({
  poll,
  isLive,
  expectedVoters
}) => {
  const [animatedOptions, setAnimatedOptions] = useState<AnimatedOption[]>([]);
  const [showFinalResults, setShowFinalResults] = useState(false);
  const [totalVotesAnimating, setTotalVotesAnimating] = useState(false);
  const previousPollRef = useRef<Poll | null>(null);
  const previousTotalVotes = useRef(0);

  
  const allVoted = useMemo(() => {
    if (!expectedVoters) return false;
    return (poll?.totalVotes || 0) >= expectedVoters;
  }, [poll?.totalVotes, expectedVoters]);

  
  const winningPercentage = useMemo(() => {
    if (!poll?.options?.length) return 0;
    const maxVotes = Math.max(...poll.options.map(opt => opt.voteCount || 0));
    if (maxVotes === 0 || poll.totalVotes === 0) return 0;
    return Math.round((maxVotes / poll.totalVotes) * 100);
  }, [poll?.options, poll?.totalVotes]);

  const isWinner = useCallback((option: AnimatedOption | PollOption) => {
    if (!poll?.options?.length || poll.totalVotes === 0) return false;
    const maxVotes = Math.max(...poll.options.map(opt => opt.voteCount || 0));
    return maxVotes > 0 && (option.voteCount || 0) === maxVotes;
  }, [poll?.options, poll?.totalVotes]);

  
  useEffect(() => {
    if (!poll?.options?.length) return;

    setAnimatedOptions(prevOptions => {
      return poll.options.map((option, index) => {
        const prevOption = prevOptions[index];
        const prevVoteCount = prevOption?.animatedVoteCount ?? option.voteCount ?? 0;
        const newVoteCount = option.voteCount ?? 0;
        const percentage = poll.totalVotes === 0 ? 0 : Math.round((newVoteCount / poll.totalVotes) * 100);

        return {
          ...option,
          animatedVoteCount: newVoteCount,
          animatedPercentage: percentage,
          previousVoteCount: prevVoteCount,
          isNewVote: newVoteCount > prevVoteCount
        };
      });
    });
  }, [poll?.options, poll?.totalVotes]);

  
  useEffect(() => {
    const hasNewVotes = animatedOptions.some(opt => opt.isNewVote);
    if (hasNewVotes) {
      const timeout = setTimeout(() => {
        setAnimatedOptions(prev => prev.map(opt => ({ ...opt, isNewVote: false })));
      }, 1000);
      return () => clearTimeout(timeout);
    }
  }, [animatedOptions]);

  
  useEffect(() => {
    if ((poll?.totalVotes || 0) !== previousTotalVotes.current) {
      if (previousTotalVotes.current > 0) {
        setTotalVotesAnimating(true);
        setTimeout(() => setTotalVotesAnimating(false), 600);
      }
      previousTotalVotes.current = poll?.totalVotes || 0;
    }
  }, [poll?.totalVotes]);

  
  useEffect(() => {
    const currentStatus = poll?.status;

    if (currentStatus === 'ENDED') {
      setShowFinalResults(true);
    }

    previousPollRef.current = poll;
  }, [poll?.status]);

  if (!poll) return null;

  return (
    <div className={`teacher-live-results ${showFinalResults ? 'final-results' : ''}`}>
      {/* Live Indicator */}
      {isLive && (
        <div className="live-indicator-container">
          <div className="live-indicator">
            <div className="live-dot"></div>
            <span className="live-text">LIVE</span>
          </div>
          {allVoted && (
            <div className="all-voted-badge">
              All students voted!
            </div>
          )}
        </div>
      )}

      {/* Final Results Header */}
      {showFinalResults && !isLive && (
        <div className="final-results-header">
          <div className="final-badge">
            <span>FINAL RESULTS</span>
          </div>
        </div>
      )}

      {/* Total Votes Display */}
      <div className={`total-votes-display ${totalVotesAnimating ? 'pulse' : ''}`}>
        <span className="votes-label">
          {isLive ? 'Votes Coming In' : 'Total Votes'}
        </span>
        <div className="votes-count-container">
          <AnimatedNumber
            value={poll?.totalVotes || 0}
            className="votes-count"
            duration={400}
          />
          {isLive && (
            <div className="votes-wave">
              <span className="wave-dot"></span>
              <span className="wave-dot"></span>
              <span className="wave-dot"></span>
            </div>
          )}
        </div>
      </div>

      {/* Results with Animated Bars */}
      <div className="results-container">
        {animatedOptions.map((option, index) => {
          const percentage = option.animatedPercentage;
          const voteChange = (option.voteCount || 0) - (option.previousVoteCount || 0);
          const isOptionWinner = !isLive && isWinner(option);

          return (
            <div
              key={option.id}
              className={`result-option ${option.isNewVote ? 'vote-increase' : ''} ${isOptionWinner ? 'winner' : ''}`}
            >

              <div className="result-bar-container">
                <div
                  className="result-bar-fill"
                  style={{
                    width: percentage > 0 ? `${Math.max(percentage, 8)}%` : '0%',
                    opacity: percentage > 0 ? 1 : 0,
                  }}
                >
                  {/* Shimmer effect for live bars */}
                  {isLive && percentage > 0 && (
                    <div className="bar-shimmer"></div>
                  )}
                </div>

                <div className="result-content">
                  <div className="option-icon">
                    {index + 1}
                  </div>
                  <span className="option-text">{option.text}</span>

                  {/* Vote change indicator */}
                  {option.isNewVote && voteChange > 0 && (
                    <div className="vote-change-indicator">
                      +{voteChange}
                    </div>
                  )}
                </div>

                <div className="result-stats">
                  <AnimatedNumber
                    value={percentage}
                    className={`vote-percentage ${percentage === winningPercentage && percentage > 0 ? 'leading' : ''}`}
                    duration={300}
                  />
                  <span className="percent-sign">%</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
