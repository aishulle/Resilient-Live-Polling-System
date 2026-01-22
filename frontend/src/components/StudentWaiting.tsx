import React from 'react';
import './StudentWaiting.css';

interface StudentWaitingProps {
  displayName: string;
}

export const StudentWaiting: React.FC<StudentWaitingProps> = ({ displayName: _displayName })=> {
  return (
    <div className="student-waiting">
      <div className="waiting-container">
        
        <div className="waiting-pill">
          <span className="waiting-pill-icon">✦</span>
          <span className="waiting-pill-text">Intervue Poll</span>
        </div>

        
        <div className="waiting-animation">
          <div className="loading-spinner" />
        </div>

        
        <p className="waiting-main-text">Wait for the teacher to ask questions..</p>

      </div>

      
      <button className="floating-chat" aria-label="Chat">
        💬
      </button>
    </div>
  );
};
