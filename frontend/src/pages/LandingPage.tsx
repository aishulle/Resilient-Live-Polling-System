import React from 'react';
import { RoleSelect } from '../components/RoleSelect';
import { usePoll } from '../context/PollContext';
import './LandingPage.css';

export const LandingPage: React.FC = () => {
  const { connectAsTeacher } = usePoll();

  const handleRoleSelect = async (role: 'STUDENT' | 'TEACHER') => {
    if (role === 'STUDENT') {
      window.location.hash = '/student';
    } else {
      await connectAsTeacher();
      window.location.hash = '/teacher';
    }
  };

  return (
    <div className="landing-page">
      <header className="landing-header">
        {/* <h1>Polling System</h1> */}
        {/* <ConnectionStatus isConnected={socketConnected} error={error} /> */}
      </header>
      
      <main className="landing-main">
        <RoleSelect onSelectRole={handleRoleSelect} />
      </main>
      
      <footer className="landing-footer">
        <p>Welcome to the Real-time Polling System</p>
      </footer>
    </div>
  );
};
