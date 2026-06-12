import React, { useState } from 'react';
import { LogOut, Menu } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { useAuth } from '../hooks/useAuth';

interface LayoutProps {
  children: React.ReactNode;
  currentPage: string;
  onNavigate: (page: string) => void;
}

export function Layout({ children, currentPage, onNavigate }: LayoutProps) {
  const { user, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleNavigate = (page: string) => {
    onNavigate(page);
    setIsSidebarOpen(false);
  };
  
  const getPageTitle = () => {
    switch(currentPage) {
        case 'overview': return 'Dashboard Overview';
        case 'matches': return 'Match Management';
        case 'standings': return 'League Standings';
        case 'teams': return 'Teams & Players';
        case 'security': return 'Security Console';
        default: return 'Admin Panel';
    }
  };

  return (
    <div className="app-container">
      <Sidebar currentPage={currentPage} onNavigate={handleNavigate} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      <main className="main-content">
        <header className="top-header">
            <div className="header-left">
                <button className="mobile-menu-btn" onClick={() => setIsSidebarOpen(true)}>
                    <Menu size={24} />
                </button>
                <div style={styles.headerTitleContainer}>
                    <h2 style={styles.pageTitle}>{getPageTitle()}</h2>
                    <p style={styles.pageSubtitle}>Welcome back, {user?.name || 'Admin'}</p>
                </div>
            </div>
            <div style={styles.headerActions}>
                <div style={styles.roleBadge} className="role-badge">
                  {user?.role === 'super' ? 'Super Access' : 'Limited Access'}
                </div>
                <button onClick={logout} style={styles.logoutButton} title="Logout">
                  <LogOut size={20} />
                </button>
                <div style={styles.avatar}>
                  {user?.role === 'super' ? 'SA' : 'LA'}
                </div>
            </div>
        </header>
        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  );
}

const styles = {
  headerTitleContainer: {
    display: 'flex',
    flexDirection: 'column' as const,
  },
  pageTitle: {
    fontSize: '20px',
    fontWeight: '800',
    color: 'var(--text-main)',
    letterSpacing: '-0.5px',
  },
  pageSubtitle: {
    fontSize: '13px',
    fontWeight: '500',
    color: 'var(--text-muted)',
    marginTop: '2px',
  },
  headerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  roleBadge: {
    padding: '4px 12px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: '700',
    textTransform: 'uppercase' as const,
    backgroundColor: 'var(--bg-lavender)',
    color: 'var(--primary)',
    border: '1px solid rgba(124, 58, 237, 0.2)',
  },
  logoutButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    backgroundColor: 'transparent',
    border: '1px solid var(--border)',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  avatar: {
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    backgroundColor: 'var(--primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--bg-white)',
    fontWeight: '700',
    fontSize: '14px',
    boxShadow: '0 4px 12px rgba(124, 58, 237, 0.2)',
  }
};
