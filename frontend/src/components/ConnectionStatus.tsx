import React, { useEffect } from 'react';
import { usePoll } from '../context/PollContext';
import './ConnectionStatus.css';

interface ConnectionStatusProps {
  isConnected: boolean;
  error: string | null;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ isConnected, error }) => {
  const { clearError } = usePoll();

  
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        clearError();
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [error, clearError]);

  const getStatusClass = () => {
    if (error) return 'status-error';
    if (isConnected) return 'status-connected';
    return 'status-disconnected';
  };

  const getStatusText = () => {
    if (error) return `Error: ${error}`;
    if (isConnected) return 'Connected';
    return 'Disconnected';
  };

  return (
    <div className="connection-status-container">
      <div className={`status-indicator ${getStatusClass()}`}>
        <span className="status-dot"></span>
        <span className="status-text">{getStatusText()}</span>
      </div>
      {!isConnected && !error && (
        <div className="reconnecting-message">Attempting to reconnect...</div>
      )}
    </div>
  );
};
