import { useEffect, useState } from 'react';
import { Trophy, Users, Calendar, Activity } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import type { Match } from '../types';

export function Overview() {
  const [stats, setStats] = useState([
    { label: 'Total Teams', value: '...', icon: Users, color: '#A855F7' },
    { label: 'Active Matches', value: '...', icon: Calendar, color: '#22D3EE' },
    { label: 'Registered Players', value: '...', icon: Users, color: '#A855F7' },
    { label: 'League Status', value: 'Active', icon: Trophy, color: '#10B981' },
  ]);
  const [recentMatches, setRecentMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch Counts
      const [teamsCount, playersCount, matchesCount, recent] = await Promise.all([
        supabase.from('teams').select('*', { count: 'exact', head: true }),
        supabase.from('players').select('*', { count: 'exact', head: true }),
        supabase.from('matches').select('*', { count: 'exact', head: true }).eq('is_completed', true),
        supabase.from('matches').select('*, home_team:teams!home_team_id(name), away_team:teams!away_team_id(name)').eq('is_completed', true).order('created_at', { ascending: false }).limit(5)
      ]);

      setStats([
        { label: 'Total Teams', value: teamsCount.count?.toString() || '0', icon: Users, color: '#A855F7' },
        { label: 'Active Matches', value: matchesCount.count?.toString() || '0', icon: Calendar, color: '#22D3EE' },
        { label: 'Registered Players', value: playersCount.count?.toString() || '0', icon: Users, color: '#A855F7' },
        { label: 'League Status', value: 'Active', icon: Trophy, color: '#10B981' },
      ]);

      setRecentMatches(recent.data || []);
    } catch (e) {
      console.error('Error fetching dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      {loading ? (
        <div style={{...styles.statValue, fontSize: '14px'}}>Loading metrics...</div>
      ) : (
        <div style={styles.statsGrid}>
          {stats.map((stat, i) => (
            <motion.div 
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="card"
              style={styles.statCard}
            >
              <div style={{ ...styles.iconBox, backgroundColor: `${stat.color}15` }}>
                <stat.icon size={24} color={stat.color} />
              </div>
              <div>
                <p style={styles.statLabel}>{stat.label}</p>
                <h3 style={styles.statValue}>{stat.value}</h3>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <div style={styles.mainGrid}>
        <motion.div 
           initial={{ opacity: 0, x: -20 }}
           animate={{ opacity: 1, x: 0 }}
           transition={{ delay: 0.4 }}
           className="card" 
           style={styles.activityCard}
        >
          <div style={styles.cardHeader}>
            <Activity size={20} color="var(--primary)" />
            <h3 style={styles.cardTitle}>Recent Activity</h3>
          </div>
          <div style={styles.activityList}>
            {recentMatches.length > 0 ? recentMatches.map((match, i) => (
              <div key={i} style={styles.activityItem}>
                <div style={styles.activityDot} />
                <div style={styles.activityContent}>
                  <p style={styles.activityText}>
                    Match score updated: <b>{match.home_team?.name} {match.home_score} - {match.away_score} {match.away_team?.name}</b>
                  </p>
                  <p style={styles.activityTime}>Matchweek {match.matchweek}</p>
                </div>
              </div>
            )) : (
              <p style={styles.activityTime}>No recent activity found.</p>
            )}
          </div>
        </motion.div>

        <motion.div 
           initial={{ opacity: 0, x: 20 }}
           animate={{ opacity: 1, x: 0 }}
           transition={{ delay: 0.5 }}
           className="card" 
           style={styles.quickActionsCard}
        >
          <h3 style={styles.cardTitle}>Quick Actions</h3>
          <div style={styles.actionGrid}>
            <button style={styles.actionBtn}>Post New Result</button>
            <button style={styles.actionBtn}>Schedule Match</button>
            <button style={styles.actionBtn}>Add Team</button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '32px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '24px',
  },
  statCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
  },
  iconBox: {
    width: '56px',
    height: '56px',
    borderRadius: '16px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    fontSize: '14px',
    fontWeight: '600',
    color: 'var(--text-muted)',
  },
  statValue: {
    fontSize: '24px',
    fontWeight: '800',
    color: 'var(--text-main)',
    marginTop: '4px',
  },
  mainGrid: {
    display: 'grid',
    gridTemplateColumns: '1.6fr 1fr',
    gap: '24px',
  },
  activityCard: {
    minHeight: '400px',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '24px',
  },
  cardTitle: {
    fontSize: '18px',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  activityList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '16px',
  },
  activityItem: {
    display: 'flex',
    gap: '16px',
    padding: '16px',
    borderRadius: '12px',
    backgroundColor: 'var(--bg-lavender)',
  },
  activityDot: {
    width: '10px',
    height: '10px',
    borderRadius: '5px',
    backgroundColor: 'var(--primary)',
    marginTop: '5px',
  },
  activityContent: {
    flex: 1,
  },
  activityText: {
    fontSize: '14px',
    color: 'var(--text-main)',
  },
  activityTime: {
    fontSize: '12px',
    color: 'var(--text-muted)',
    marginTop: '4px',
  },
  quickActionsCard: {
    height: 'fit-content',
  },
  actionGrid: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '12px',
    marginTop: '20px',
  },
  actionBtn: {
    width: '100%',
    padding: '14px',
    borderRadius: '12px',
    backgroundColor: 'var(--primary)',
    color: '#FFF',
    fontWeight: '700',
    fontSize: '14px',
    textAlign: 'center' as const,
    boxShadow: '0 4px 12px rgba(168, 85, 247, 0.2)',
  }
};
