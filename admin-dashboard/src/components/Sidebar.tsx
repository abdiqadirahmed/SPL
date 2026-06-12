import { Calendar, LayoutDashboard, LogOut, Settings, Trophy, UserCircle2, Users, Layers } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const menuItems = [
  { icon: LayoutDashboard, label: 'Overview', id: 'overview' },
  { icon: Layers, label: 'Seasons', id: 'seasons' },
  { icon: Trophy, label: 'Standings', id: 'standings' },
  { icon: Calendar, label: 'Matches', id: 'matches' },
  { icon: Users, label: 'Teams', id: 'teams' },
  { icon: UserCircle2, label: 'Players', id: 'players' },
  { icon: Settings, label: 'Security Console', id: 'security' },
];

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  isOpen?: boolean;
  onClose?: () => void;
}

export function Sidebar({ currentPage, onNavigate, isOpen = false, onClose }: SidebarProps) {
  const { user } = useAuth();
  const isSuper = user?.role === 'super';

  const filteredItems = menuItems.filter(item => {
    if (item.id === 'seasons' || item.id === 'security') return isSuper;
    return true;
  });

  return (
    <>
      <div 
        className={`sidebar-overlay ${isOpen ? 'open' : ''}`} 
        onClick={onClose}
      />
      <aside className={`desktop-sidebar ${isOpen ? 'open' : ''}`}>
      <div style={styles.logoContainer}>
        <div style={styles.logoCircle}>
          <span style={styles.logoText}>SPL</span>
        </div>
        <h1 style={styles.brandName}>Admin Panel</h1>
      </div>

      <nav style={styles.nav}>
        {filteredItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            style={{
              ...styles.navItem,
              backgroundColor: currentPage === item.id ? 'var(--bg-lavender)' : 'transparent'
            }}
          >
            <item.icon
              size={20}
              color={currentPage === item.id ? 'var(--primary)' : 'var(--text-muted)'}
            />
            <span style={{
              ...styles.navLabel,
              color: currentPage === item.id ? 'var(--primary)' : 'var(--text-muted)'
            }}>{item.label}</span>
          </button>
        ))}
      </nav>

      <div style={styles.footer}>
        <button style={styles.logoutBtn}>
          <LogOut size={20} color="#EF4444" />
          <span style={{ ...styles.navLabel, color: '#EF4444' }}>Sign Out</span>
        </button>
      </div>
    </aside>
    </>
  );
}

const styles = {
  logoContainer: {
    padding: '32px 24px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  logoCircle: {
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    backgroundColor: 'var(--primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: '14px',
  },
  brandName: {
    fontSize: '18px',
    fontWeight: '800',
    color: 'var(--text-main)',
    letterSpacing: '-0.5px',
  },
  nav: {
    flex: 1,
    padding: '0 12px',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '4px',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 16px',
    borderRadius: '12px',
    transition: 'all 0.2s ease',
    width: '100%',
    textAlign: 'left' as const,
  },
  navLabel: {
    fontSize: '14px',
    fontWeight: '600',
    color: 'var(--text-muted)',
  },
  footer: {
    padding: '24px',
    borderTop: '1px solid var(--border)',
  },
  logoutBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    width: '100%',
  }
};
