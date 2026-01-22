import React from 'react';
import './RoleSelect.css';

interface RoleSelectProps {
  onSelectRole: (role: 'STUDENT' | 'TEACHER') => void;
}

export const RoleSelect: React.FC<RoleSelectProps> = ({ onSelectRole }) => {
  const [selectedRole, setSelectedRole] = React.useState<'STUDENT' | 'TEACHER' | null>(null);

  const handleContinue = () => {
    if (selectedRole) onSelectRole(selectedRole);
  };

  return (
    <div className="user-selection-container">
      <div className="logo-container">
        <div className="logo-icon">✨</div>
        <span className="logo-text">Intervue Poll</span>
      </div>

      <h1 className="welcome-title">
        Welcome to the <span className="bold-text">Live Polling</span>{' '}
        <span className="bold-text">System</span>
      </h1>

      <p className="welcome-subtitle">
        Please select the role that best describes you to begin using the live polling system
      </p>

      <div className="role-cards">
        <div
          className={`role-card ${selectedRole === 'STUDENT' ? 'selected' : ''}`}
          onClick={() => setSelectedRole('STUDENT')}
        >
          <h3>I'm a Student</h3>
          <p>Participate in live polls, submit answers, and see real-time results from your classes.</p>
        </div>

        <div
          className={`role-card ${selectedRole === 'TEACHER' ? 'selected' : ''}`}
          onClick={() => setSelectedRole('TEACHER')}
        >
          <h3>I'm a Teacher</h3>
          <p>Create engaging polls, manage sessions, and track student participation in real-time.</p>
        </div>
      </div>

      <button
        className="continue-button"
        onClick={handleContinue}
        disabled={!selectedRole}
      >
        Continue
      </button>
    </div>
  );
};
