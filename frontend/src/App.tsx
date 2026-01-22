import React, { useEffect, useState } from 'react';
import { PollProvider } from './context/PollContext';
import { LandingPage } from './pages/LandingPage';
import { StudentPage } from './pages/StudentPage';
import { TeacherPage } from './pages/TeacherPage';
import { useSession } from './hooks/useSession';
import './styles/global.css';

type PageType = 'landing' | 'student' | 'teacher';

const AppContent: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<PageType>('landing');
  const { loadSession } = useSession();

  useEffect(() => {
    // Handle routing based on URL hash
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1);
      if (hash === '/student') {
        setCurrentPage('student');
      } else if (hash === '/teacher') {
        setCurrentPage('teacher');
      } else {
        setCurrentPage('landing');
      }
    };

    // Initial routing
    handleHashChange();

    // Restore session and redirect if needed
    const restoredSession = loadSession();
    if (restoredSession) {
      if (restoredSession.role === 'teacher' && currentPage !== 'teacher') {
        setCurrentPage('teacher');
        window.location.hash = '/teacher';
      } else if (restoredSession.role === 'student' && currentPage !== 'student') {
        setCurrentPage('student');
        window.location.hash = '/student';
      }
    }

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [loadSession]);

  const renderPage = () => {
    switch (currentPage) {
      case 'student':
        return <StudentPage />;
      case 'teacher':
        return <TeacherPage />;
      default:
        return <LandingPage />;
    }
  };

  return (
    <div className="app">
      {renderPage()}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <PollProvider>
      <AppContent />
    </PollProvider>
  );
};
