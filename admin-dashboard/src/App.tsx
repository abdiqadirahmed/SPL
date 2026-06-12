import { useState } from 'react';
import { Layout } from './components/Layout';
import { Overview } from './pages/Overview';
import { Matches } from './pages/Matches';
import { Standings } from './pages/Standings';
import { Teams } from './pages/Teams';
import { Players } from './pages/Players';
import { Security } from './pages/Security';
import { Seasons } from './pages/Seasons';
import { Login } from './pages/Login';
import { useAuth } from './hooks/useAuth';
import { AuthProvider } from './context/AuthContext';

function DashboardContent() {
  const { isLoggedIn, isLoading } = useAuth();
  const [currentPage, setCurrentPage] = useState('overview');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0F071D] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!isLoggedIn) {
    return <Login />;
  }

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
      {currentPage === 'overview' && <Overview />}
      {currentPage === 'matches' && <Matches />}
      {currentPage === 'standings' && <Standings />}
      {currentPage === 'teams' && <Teams />}
      {currentPage === 'players' && <Players />}
      {currentPage === 'seasons' && <Seasons />}
      {currentPage === 'security' && <Security />}
    </Layout>
  );
}

function App() {
  return (
    <AuthProvider>
      <DashboardContent />
    </AuthProvider>
  );
}

export default App;
