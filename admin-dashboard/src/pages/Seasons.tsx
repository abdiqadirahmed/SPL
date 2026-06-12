import { useState, useEffect } from 'react';
import { Trophy, Save, RotateCcw, Archive, Info, CheckCircle, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import type { LeagueSettings } from '../types';

export function Seasons() {
  const { user } = useAuth();
  const isSuper = user?.role === 'super';
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [settings, setSettings] = useState<LeagueSettings>({
    leagueName: 'Premier League',
    currentSeason: '2026/2027',
    totalWeeks: 38,
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    // 1. Load from localStorage first for instant UI
    const local = localStorage.getItem('league_settings_fallback');
    if (local) {
      try {
        setSettings(JSON.parse(local));
      } catch {
        console.warn('Failed to parse local settings');
      }
    }

    // 2. Try to fetch from Supabase to sync
    try {
      const { data, error } = await supabase.from('league_settings').select('*').eq('id', 1).single();
      if (!error && data) {
        const cloudSettings = {
          leagueName: data.league_name || 'Premier League',
          currentSeason: data.current_season || '2026/2027',
          totalWeeks: data.total_weeks || 38,
        };
        setSettings(cloudSettings);
        localStorage.setItem('league_settings_fallback', JSON.stringify(cloudSettings));
      }
    } catch {
      console.warn('Supabase sync failed, using local settings');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    // 1. Save to localStorage immediately for instant persistence
    localStorage.setItem('league_settings_fallback', JSON.stringify(settings));

    // 2. Try to sync to Supabase
    try {
      const { error } = await supabase
        .from('league_settings')
        .upsert({ 
          id: 1, 
          league_name: settings.leagueName,
          current_season: settings.currentSeason, 
          total_weeks: settings.totalWeeks 
        });

      if (error) {
        console.warn('Supabase save failed:', error.message);
        // Show a warning but don't treat it as a fatal error if it's just a missing table
        if (error.code === '42P01' || error.message.includes('schema cache')) {
           setSaved(true);
           setError('Warning: Saved locally only. League settings table not found in Supabase.');
           setTimeout(() => setSaved(false), 5000);
           return;
        }
        throw error;
      };
      
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      console.error('Failed to sync settings:', err);
      // Still show saved because local save succeeded
      setSaved(true);
      const message = err instanceof Error ? err.message : 'Connection error';
      setError('Saved locally, but sync failed: ' + message);
      setTimeout(() => setSaved(false), 5000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h2 style={styles.title}>Season Management</h2>
        <p style={styles.subtitle}>Configure league details, active season, and archive historical data</p>
      </header>

      <div style={styles.contentGrid}>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card"
          style={styles.mainCard}
        >
          <div style={styles.cardHeader}>
             <Trophy size={20} color="var(--primary)" />
             <h3 style={styles.cardTitle}>League Configuration</h3>
          </div>
          
          <form onSubmit={handleSave} style={styles.form}>
            <div style={styles.inputGroup}>
              <label style={styles.label}>League Name</label>
              <input 
                style={styles.input}
                value={settings.leagueName}
                onChange={(e) => setSettings({...settings, leagueName: e.target.value})}
                placeholder="e.g. Premier League"
                disabled={!isSuper}
              />
            </div>

            <div style={styles.row}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Current Season</label>
                <input 
                  style={styles.input}
                  value={settings.currentSeason}
                  onChange={(e) => setSettings({...settings, currentSeason: e.target.value})}
                  placeholder="e.g. 2024/2025"
                  disabled={!isSuper}
                />
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Total Weeks</label>
                <input 
                  type="number"
                  style={styles.input}
                  value={settings.totalWeeks}
                  onChange={(e) => setSettings({...settings, totalWeeks: parseInt(e.target.value) || 0})}
                  min="1"
                  max="50"
                  disabled={!isSuper}
                />
              </div>
            </div>

            <div style={styles.infoBox}>
              <Info size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: '2px' }} />
              <p style={styles.infoText}>
                These settings define the identity and structure of your league. 
                Changing the **Total Weeks** will affect how the standings and 
                fixtures are calculated for the current season.
              </p>
            </div>

            <div style={styles.actions}>
              <button 
                type="submit" 
                disabled={saving || !isSuper} 
                style={{ 
                  ...styles.saveBtn, 
                  opacity: isSuper ? 1 : 0.5, 
                  cursor: isSuper && !saving ? 'pointer' : 'not-allowed' 
                }}
              >
                <Save size={18} />
                <span>{saving ? 'Saving...' : 'Save Settings'}</span>
              </button>
            </div>

            <AnimatePresence>
              {saved && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  style={styles.successMsg}
                >
                  <CheckCircle size={16} /> Configuration updated successfully!
                </motion.div>
              )}
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  style={styles.errorMsg}
                >
                  <AlertCircle size={16} /> {error}
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </motion.div>

        <div style={styles.sideColumn}>
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="card"
            style={styles.toolCard}
          >
            <div style={styles.toolHeader}>
              <Archive size={18} color="var(--primary)" />
              <h4 style={styles.toolTitle}>Season Archiving</h4>
            </div>
            <p style={styles.toolDesc}>
              Finalize the current season. This will move all current standings and 
              match results to the history archives and clear the board for a new season.
            </p>
            <button 
              style={{ ...styles.actionBtn, borderColor: 'var(--primary)', color: 'var(--primary)', opacity: isSuper ? 1 : 0.5 }}
              disabled={!isSuper}
            >
              End & Archive Season
            </button>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="card"
            style={{ ...styles.toolCard, borderLeft: '4px solid #EF4444' }}
          >
            <div style={styles.toolHeader}>
              <RotateCcw size={18} color="#EF4444" />
              <h4 style={{ ...styles.toolTitle, color: '#EF4444' }}>Danger Zone</h4>
            </div>
            <p style={styles.toolDesc}>
              Hard reset current progress. This deletes all matches and player stats 
              for the current season. Use with extreme caution.
            </p>
            <button 
              style={{ ...styles.actionBtn, borderColor: '#EF4444', color: '#EF4444', opacity: isSuper ? 1 : 0.5 }}
              disabled={!isSuper}
            >
              Reset Current Matchweek
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '24px',
  },
  header: {
    marginBottom: '8px',
  },
  title: {
    fontSize: '24px',
    fontWeight: '800',
    color: 'var(--text-main)',
    letterSpacing: '-0.5px',
  },
  subtitle: {
    fontSize: '14px',
    color: 'var(--text-muted)',
    marginTop: '4px',
  },
  contentGrid: {
    display: 'grid',
    gridTemplateColumns: '1.2fr 1fr',
    gap: '24px',
  },
  mainCard: {
    padding: '32px',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '28px',
  },
  cardTitle: {
    fontSize: '18px',
    fontWeight: '800',
    color: 'var(--text-main)',
  },
  form: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '20px',
  },
  row: {
    display: 'grid',
    gridTemplateColumns: '1.5fr 1fr',
    gap: '20px',
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
  },
  label: {
    fontSize: '13px',
    fontWeight: '700',
    color: 'var(--text-muted)',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.5px',
  },
  input: {
    width: '100%',
    padding: '12px 16px',
    borderRadius: '10px',
    border: '1px solid var(--border)',
    fontSize: '14px',
    backgroundColor: '#F9FAFB',
    outline: 'none',
    transition: 'border-color 0.2s',
  },
  infoBox: {
    display: 'flex',
    gap: '12px',
    padding: '16px',
    backgroundColor: 'var(--bg-lavender)',
    borderRadius: '12px',
    marginTop: '8px',
  },
  infoText: {
    fontSize: '13px',
    color: 'var(--text-main)',
    lineHeight: '1.5',
    margin: 0,
  },
  actions: {
    marginTop: '12px',
  },
  saveBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    padding: '14px 24px',
    borderRadius: '12px',
    backgroundColor: 'var(--primary)',
    color: '#FFF',
    fontWeight: '700',
    fontSize: '14px',
    border: 'none',
    boxShadow: '0 4px 12px rgba(168, 85, 247, 0.25)',
  },
  successMsg: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px',
    backgroundColor: '#F0FDF4',
    border: '1px solid #BBF7D0',
    borderRadius: '10px',
    color: '#16A34A',
    fontSize: '13px',
    fontWeight: '600',
    overflow: 'hidden',
  },
  errorMsg: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px',
    backgroundColor: '#FEF2F2',
    border: '1px solid #FECACA',
    borderRadius: '10px',
    color: '#DC2626',
    fontSize: '13px',
    fontWeight: '600',
    overflow: 'hidden',
  },
  sideColumn: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '24px',
  },
  toolCard: {
    padding: '24px',
  },
  toolHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '12px',
  },
  toolTitle: {
    fontSize: '15px',
    fontWeight: '800',
    color: 'var(--text-main)',
    margin: 0,
  },
  toolDesc: {
    fontSize: '13px',
    color: 'var(--text-muted)',
    lineHeight: '1.5',
    marginBottom: '20px',
  },
  actionBtn: {
    width: '100%',
    padding: '10px',
    borderRadius: '10px',
    backgroundColor: 'transparent',
    border: '1px solid',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.2s',
  }
};
