import React from 'react';
import { usePoll } from '../context/PollContext';
import './StudentOnboarding.css';

interface StudentOnboardingProps {
  onSubmit: (name: string) => Promise<void>;
  isLoading: boolean;
}

export const StudentOnboarding: React.FC<StudentOnboardingProps> = ({ onSubmit, isLoading }) => {
  const { error, clearError } = usePoll();
  const [name, setName] = React.useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      clearError();
      await onSubmit(name.trim());
    }
  };

  return (
    <div className="student-onboarding">
      <div className="onboarding-container">
        
        
        <div className="branding-pill">
          <div className="logo-icon">✨</div>
          <span className="logo-text">Intervue Poll</span>
        </div>
        
        
        
        <h2>Let's <span className="bold-text">Get Started</span></h2>
        
        
        <p className="supporting-description">
          If you’re a student, you’ll be able to <span className="bold-text">submit your answers</span>, participate in live polls, and see how your responses compare with your classmates
        </p>

        <form onSubmit={handleSubmit} className="onboarding-form">
          <div className="form-group">
            <label htmlFor="name">Enter your Name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              disabled={isLoading}
              maxLength={50}
            />
          </div>
          
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}
          
          <button 
            type="submit" 
            disabled={!name.trim() || isLoading}
            className="join-button"
          >
            {isLoading ? 'Joining...' : 'Continue'}
          </button>
        </form>
      </div>
    </div>
  );
};
