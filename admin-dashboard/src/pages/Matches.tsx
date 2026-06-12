import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, MapPin, Plus, X, AlertCircle, Trash2, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';

// ─── Schema-aligned Types ──────────────────────────────────────────
interface MatchPlayer {
  id: string;
  name: string;
  position?: string;
}

interface MatchTeam {
  id: string;
  name: string;
  logo_url?: string;
  players?: MatchPlayer[];
}

interface Match {
  id: string;
  home_team_id: string;
  away_team_id: string;
  home_score: number;
  away_score: number;
  matchweek: number;
  is_completed: boolean;
  match_date: string;
  match_time?: string;
  stadium?: string;
  scorers?: string[];
  assisters?: string[];
  home_team?: MatchTeam;
  away_team?: MatchTeam;
}

interface ScheduleForm {
  id?: string;
  home_team_id: string;
  away_team_id: string;
  home_score: number;
  away_score: number;
  match_date: string;
  match_time: string;
  stadium: string;
  matchweek: number;
  is_completed: boolean;
  scorers: string[];
  assisters: string[];
}

const EMPTY_FORM: ScheduleForm = {
  home_team_id: '',
  away_team_id: '',
  home_score: 0,
  away_score: 0,
  match_date: new Date().toISOString().split('T')[0],
  match_time: '19:00',
  stadium: '',
  matchweek: 1,
  is_completed: false,
  scorers: [],
  assisters: [],
};

export function Matches() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super';

  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<MatchTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState<ScheduleForm>(EMPTY_FORM);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [homeSearch, setHomeSearch] = useState('');
  const [awaySearch, setAwaySearch] = useState('');

  useEffect(() => {
    fetchMatches();
    fetchTeams();
  }, []);

  const fetchMatches = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('matches')
      .select(`
        *,
        home_team:home_team_id(*),
        away_team:away_team_id(*)
      `)
      .order('match_date', { ascending: false });

    if (error) console.error('Error fetching matches:', error.message);
    else setMatches((data as Match[]) || []);
    setLoading(false);
  };

  const fetchTeams = async () => {
    const { data, error } = await supabase
      .from('teams')
      .select('id, name, logo_url, players(id, name, position)')
      .order('name');
    if (error) console.error('Error fetching teams:', error.message);
    else setTeams((data as MatchTeam[]) || []);
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess('');
    setError('');

    if (!form.home_team_id || !form.away_team_id) {
      setError('Please select both teams');
      return;
    }

    if (form.home_team_id === form.away_team_id) {
      setError('A team cannot play against itself');
      return;
    }

    // Check for duplicate matchweek fixtures (skip when editing the same match)
    const conflictingMatch = matches.find(m => {
      if (form.id && m.id === form.id) return false; // allow editing own record
      if (m.matchweek !== form.matchweek) return false;
      return (
        m.home_team_id === form.home_team_id ||
        m.away_team_id === form.home_team_id ||
        m.home_team_id === form.away_team_id ||
        m.away_team_id === form.away_team_id
      );
    });

    if (conflictingMatch) {
      const homeTeamName = teams.find(t => t.id === form.home_team_id)?.name;
      const awayTeamName = teams.find(t => t.id === form.away_team_id)?.name;

      // Determine which team caused the conflict
      const isHomeDuplicate =
        conflictingMatch.home_team_id === form.home_team_id ||
        conflictingMatch.away_team_id === form.home_team_id;
      const conflictTeamName = isHomeDuplicate ? homeTeamName : awayTeamName;

      setError(`"${conflictTeamName}" already has a match in Matchweek ${form.matchweek}.`);
      return;
    }

    // Build payload that exactly matches the DB schema
    const payload = {
      home_team_id: form.home_team_id,
      away_team_id: form.away_team_id,
      home_score: form.home_score,
      away_score: form.away_score,
      match_date: form.match_date,
      match_time: form.match_time || null,
      stadium: form.stadium || null,
      matchweek: form.matchweek,
      is_completed: form.is_completed,
      scorers: form.scorers,
      assisters: form.assisters,
    };

    try {
      if (form.id) {
        const { error } = await supabase.from('matches').update(payload).eq('id', form.id);
        if (error) throw error;
        setSuccess('Match updated successfully!');
      } else {
        const { error } = await supabase.from('matches').insert([payload]);
        if (error) throw error;
        setSuccess('Match scheduled successfully!');
      }

      setTimeout(() => {
        setIsModalOpen(false);
        setForm(EMPTY_FORM);
        fetchMatches();
      }, 1500);
    } catch (err: unknown) {
      console.error('Match submission error:', err);
      const message = err instanceof Error ? err.message : (err as { message?: string })?.message || 'Unknown error';
      setError(message);
    }
  };

  const handleDeleteMatch = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this match?')) return;
    const { error } = await supabase.from('matches').delete().eq('id', id);
    if (error) console.error('Delete error:', error.message);
    else fetchMatches();
  };

  const openEditModal = (match: Match) => {
    setForm({
      id: match.id,
      home_team_id: match.home_team_id,
      away_team_id: match.away_team_id,
      home_score: match.home_score ?? 0,
      away_score: match.away_score ?? 0,
      match_date: match.match_date,
      match_time: match.match_time || '19:00',
      stadium: match.stadium || '',
      matchweek: match.matchweek ?? 1,
      is_completed: match.is_completed ?? false,
      scorers: match.scorers || [],
      assisters: match.assisters || [],
    });
    setHomeSearch('');
    setAwaySearch('');
    setSuccess('');
    setError('');
    setIsModalOpen(true);
  };

  const handleStatChange = (playerId: string, type: 'goal' | 'assist', delta: number) => {
    const key = type === 'goal' ? 'scorers' : 'assisters';
    const list = [...form[key]];
    if (delta > 0) {
      list.push(playerId);
    } else {
      const idx = list.indexOf(playerId);
      if (idx > -1) list.splice(idx, 1);
    }
    setForm({ ...form, [key]: list });
  };

  const clearStats = (playerId: string) => {
    setForm({
      ...form,
      scorers: form.scorers.filter(id => id !== playerId),
      assisters: form.assisters.filter(id => id !== playerId),
    });
  };

  const homeTeam = teams.find(t => t.id === form.home_team_id);
  const awayTeam = teams.find(t => t.id === form.away_team_id);

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div>
          <h2 style={styles.title}>Match Management</h2>
          <p style={styles.subtitle}>Schedule and manage league fixtures</p>
        </div>
        {user && (
          <button style={styles.addBtn} onClick={() => { setForm(EMPTY_FORM); setIsModalOpen(true); }}>
            <Plus size={18} /><span>Schedule Match</span>
          </button>
        )}
      </header>

      {loading ? (
        <div style={styles.emptyState}>Loading matches...</div>
      ) : matches.length === 0 ? (
        <div style={styles.emptyState}>No matches scheduled yet.</div>
      ) : (
        <div style={styles.matchGrid}>
          {matches.map((match) => (
            <div key={match.id} className="card" style={styles.matchCard}>
              <div style={styles.matchHeader}>
                <div style={styles.matchInfo}>
                  <span style={styles.badge}>MW {match.matchweek}</span>
                  {match.is_completed && <CheckCircle2 size={16} color="#10B981" />}
                </div>
                {user && (
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => openEditModal(match)} style={{ ...styles.iconBtn, color: 'var(--primary)', backgroundColor: 'var(--bg-lavender)' }} title="Result & Stats"><Calendar size={14} /></button>
                    {isSuperAdmin && (
                      <button onClick={() => handleDeleteMatch(match.id)} style={{ ...styles.iconBtn, color: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)' }} title="Delete Match"><Trash2 size={14} color="#ef4444" /></button>
                    )}
                  </div>
                )}
              </div>

              <div style={styles.scoreArea}>
                <div style={styles.teamSide}>
                  {match.home_team?.logo_url ? <img src={match.home_team.logo_url} style={styles.logoSmall} alt="" /> : <div style={styles.logoPlaceholderSmall}>{match.home_team?.name?.[0]}</div>}
                  <span style={styles.teamNameSimple}>{match.home_team?.name}</span>
                </div>

                <div style={styles.scoreDisplay}>
                  <span style={styles.scoreText}>{match.home_score}</span>
                  <span style={styles.scoreDivider}>:</span>
                  <span style={styles.scoreText}>{match.away_score}</span>
                </div>

                <div style={styles.teamSide}>
                  {match.away_team?.logo_url ? <img src={match.away_team.logo_url} style={styles.logoSmall} alt="" /> : <div style={styles.logoPlaceholderSmall}>{match.away_team?.name?.[0]}</div>}
                  <span style={styles.teamNameSimple}>{match.away_team?.name}</span>
                </div>
              </div>

              <div style={styles.matchFooter}>
                <div style={styles.footerItem}>
                  <Calendar size={12} />
                  <span>{match.match_date ? new Date(match.match_date).toLocaleDateString() : '—'}</span>
                </div>
                <div style={styles.footerItem}>
                  <Clock size={12} />
                  <span>{match.match_time || '—'}</span>
                </div>
                <div style={styles.footerItem}>
                  <MapPin size={12} />
                  <span>{match.stadium || '—'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {isModalOpen && (
          <div style={styles.backdrop}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              style={styles.modal}
            >
              <div style={styles.modalHeader}>
                <div>
                  <h3 style={styles.modalTitle}>{form.id ? 'Edit Match Result' : 'Schedule New Match'}</h3>
                  <p style={styles.modalSubtitle}>{form.id ? 'Update score and player statistics' : 'Set up a new fixture'}</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} style={styles.closeBtn}><X size={18} /></button>
              </div>

              <form onSubmit={handleScheduleSubmit}>
                <div style={styles.formScrollWrapper}>
                  {/* Teams */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Home Team</label>
                      <select style={styles.select} value={form.home_team_id} onChange={(e) => setForm({ ...form, home_team_id: e.target.value })} required>
                        <option value="">Select Team</option>
                        {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </div>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Away Team</label>
                      <select style={styles.select} value={form.away_team_id} onChange={(e) => setForm({ ...form, away_team_id: e.target.value })} required>
                        <option value="">Select Team</option>
                        {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                    </div>
                  </div>

                  {/* Score + Stats — only when editing */}
                  {form.id && (
                    <div style={{ padding: '12px', backgroundColor: 'rgba(168, 85, 247, 0.05)', borderRadius: '12px', marginBottom: '16px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '12px' }}>
                        <div style={styles.formGroup}>
                          <label style={styles.label}>Home Score</label>
                          <input type="number" style={styles.input} value={form.home_score} onChange={(e) => setForm({ ...form, home_score: parseInt(e.target.value) || 0 })} min="0" />
                        </div>
                        <div style={styles.formGroup}>
                          <label style={styles.label}>Away Score</label>
                          <input type="number" style={styles.input} value={form.away_score} onChange={(e) => setForm({ ...form, away_score: parseInt(e.target.value) || 0 })} min="0" />
                        </div>
                        <div style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input type="checkbox" id="is_completed" checked={form.is_completed} onChange={(e) => setForm({ ...form, is_completed: e.target.checked })} />
                          <label htmlFor="is_completed" style={{ fontSize: '13px', fontWeight: '600' }}>Mark as Completed</label>
                        </div>
                      </div>

                      <h4 style={{ ...styles.label, marginBottom: '8px', color: 'var(--primary)' }}>Goal Scorers & Assisters</h4>
                      <div style={styles.statsGrid}>
                        {/* Home Squad */}
                        <div style={styles.squadCol}>
                          <span style={styles.squadTitle}>{homeTeam?.name || 'Home Team'}</span>
                          <div style={styles.searchWrapper}>
                            <Search size={12} style={styles.searchIcon} />
                            <input type="text" placeholder="Search player..." style={styles.miniSearch} value={homeSearch} onChange={(e) => setHomeSearch(e.target.value)} />
                          </div>
                          <div style={styles.playerList}>
                            {homeTeam?.players?.filter(p => p.name.toLowerCase().includes(homeSearch.toLowerCase())).map(player => (
                              <div key={player.id} style={styles.playerRow}>
                                <span style={styles.playerNameMini}>{player.name}</span>
                                <div style={styles.statBts}>
                                  <button type="button" onClick={() => handleStatChange(player.id, 'goal', 1)} style={{ ...styles.statBtn, ...(form.scorers.includes(player.id) ? styles.statBtnActive : {}) }}>
                                    G {form.scorers.filter(id => id === player.id).length || ''}
                                  </button>
                                  <button type="button" onClick={() => handleStatChange(player.id, 'assist', 1)} style={{ ...styles.statBtn, ...(form.assisters.includes(player.id) ? styles.statBtnActiveA : {}) }}>
                                    A {form.assisters.filter(id => id === player.id).length || ''}
                                  </button>
                                  {(form.scorers.includes(player.id) || form.assisters.includes(player.id)) && (
                                    <button type="button" style={styles.clearBtn} onClick={() => clearStats(player.id)}>×</button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Away Squad */}
                        <div style={styles.squadCol}>
                          <span style={styles.squadTitle}>{awayTeam?.name || 'Away Team'}</span>
                          <div style={styles.searchWrapper}>
                            <Search size={12} style={styles.searchIcon} />
                            <input type="text" placeholder="Search player..." style={styles.miniSearch} value={awaySearch} onChange={(e) => setAwaySearch(e.target.value)} />
                          </div>
                          <div style={styles.playerList}>
                            {awayTeam?.players?.filter(p => p.name.toLowerCase().includes(awaySearch.toLowerCase())).map(player => (
                              <div key={player.id} style={styles.playerRow}>
                                <span style={styles.playerNameMini}>{player.name}</span>
                                <div style={styles.statBts}>
                                  <button type="button" onClick={() => handleStatChange(player.id, 'goal', 1)} style={{ ...styles.statBtn, ...(form.scorers.includes(player.id) ? styles.statBtnActive : {}) }}>
                                    G {form.scorers.filter(id => id === player.id).length || ''}
                                  </button>
                                  <button type="button" onClick={() => handleStatChange(player.id, 'assist', 1)} style={{ ...styles.statBtn, ...(form.assisters.includes(player.id) ? styles.statBtnActiveA : {}) }}>
                                    A {form.assisters.filter(id => id === player.id).length || ''}
                                  </button>
                                  {(form.scorers.includes(player.id) || form.assisters.includes(player.id)) && (
                                    <button type="button" style={styles.clearBtn} onClick={() => clearStats(player.id)}>×</button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Date & Time */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Date</label>
                      <input type="date" style={styles.input} value={form.match_date} onChange={(e) => setForm({ ...form, match_date: e.target.value })} required />
                    </div>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Time</label>
                      <input type="time" style={styles.input} value={form.match_time} onChange={(e) => setForm({ ...form, match_time: e.target.value })} />
                    </div>
                  </div>

                  {/* Matchweek & Stadium */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Matchweek</label>
                      <input type="number" style={styles.input} value={form.matchweek} onChange={(e) => setForm({ ...form, matchweek: parseInt(e.target.value) || 1 })} min="1" required />
                    </div>
                    <div style={styles.formGroup}>
                      <label style={styles.label}>Stadium</label>
                      <input type="text" style={styles.input} value={form.stadium} onChange={(e) => setForm({ ...form, stadium: e.target.value })} placeholder="e.g. Xareed Stadium" />
                    </div>
                  </div>
                </div>

                {error && (
                  <div style={{ ...styles.feedback, backgroundColor: '#FEF2F2', color: '#EF4444', borderColor: '#FEE2E2' }}>
                    <AlertCircle size={16} />
                    <span>{error}</span>
                  </div>
                )}

                {success && (
                  <div style={{ ...styles.feedback, backgroundColor: '#F0FDF4', color: '#16A34A', borderColor: '#DCFCE7' }}>
                    <CheckCircle2 size={16} />
                    <span>{success}</span>
                  </div>
                )}

                <button type="submit" style={{ ...styles.submitBtn, marginTop: '20px' }}>
                  {form.id ? 'Save Changes' : 'Schedule Match'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: { display: 'flex', flexDirection: 'column', gap: '24px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: '24px', fontWeight: '800', color: 'var(--text-main)', letterSpacing: '-0.5px' },
  subtitle: { fontSize: '14px', color: 'var(--text-muted)', marginTop: '4px' },
  addBtn: { display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 20px', borderRadius: '12px', backgroundColor: 'var(--primary)', color: '#FFF', fontWeight: '700', fontSize: '14px', cursor: 'pointer', boxShadow: '0 4px 12px rgba(168,85,247,0.2)' },
  emptyState: { textAlign: 'center', padding: '60px', color: 'var(--text-muted)', fontSize: '15px' },
  matchGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' },
  matchCard: { padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' },
  matchHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  matchInfo: { display: 'flex', alignItems: 'center', gap: '8px' },
  badge: { fontSize: '11px', fontWeight: '700', padding: '3px 8px', borderRadius: '20px', backgroundColor: 'var(--bg-lavender)', color: 'var(--primary)' },
  iconBtn: { width: '30px', height: '30px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: 'none' },
  scoreArea: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' },
  teamSide: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', flex: 1 },
  teamNameSimple: { fontSize: '13px', fontWeight: '700', color: 'var(--text-main)', textAlign: 'center' },
  logoSmall: { width: '44px', height: '44px', borderRadius: '10px', objectFit: 'contain' },
  logoPlaceholderSmall: { width: '44px', height: '44px', borderRadius: '10px', backgroundColor: 'var(--bg-lavender)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', fontWeight: '800' },
  scoreDisplay: { display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '12px', backgroundColor: 'rgba(168,85,247,0.06)' },
  scoreText: { fontSize: '28px', fontWeight: '900', color: 'var(--primary)', lineHeight: 1 },
  scoreDivider: { fontSize: '20px', fontWeight: '700', color: 'var(--text-muted)' },
  matchFooter: { display: 'flex', gap: '12px', flexWrap: 'wrap', borderTop: '1px solid var(--border)', paddingTop: '12px' },
  footerItem: { display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: 'var(--text-muted)' },
  backdrop: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px' },
  modal: { backgroundColor: 'var(--card-bg)', borderRadius: '20px', padding: '28px', width: '100%', maxWidth: '640px', maxHeight: '90vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' },
  modalHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' },
  modalTitle: { fontSize: '20px', fontWeight: '800', color: 'var(--text-main)' },
  modalSubtitle: { fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' },
  closeBtn: { width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'var(--bg-lavender)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' },
  formScrollWrapper: { overflowY: 'auto', flex: 1 },
  formGroup: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '13px', fontWeight: '700', color: 'var(--text-main)' },
  select: { width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid var(--border)', fontSize: '14px', backgroundColor: '#FAFAFF', outline: 'none' },
  input: { width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1.5px solid var(--border)', fontSize: '14px', backgroundColor: '#FAFAFF', outline: 'none', boxSizing: 'border-box' },
  feedback: { display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', borderRadius: '10px', border: '1px solid', fontSize: '13px', marginTop: '12px' },
  submitBtn: { width: '100%', padding: '14px', borderRadius: '12px', backgroundColor: 'var(--primary)', color: '#FFF', fontWeight: '700', fontSize: '15px', cursor: 'pointer', border: 'none' },
  statsGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' },
  squadCol: { display: 'flex', flexDirection: 'column', gap: '8px' },
  squadTitle: { fontSize: '12px', fontWeight: '700', color: 'var(--primary)', textTransform: 'uppercase' },
  searchWrapper: { position: 'relative' },
  searchIcon: { position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' },
  miniSearch: { width: '100%', padding: '6px 8px 6px 24px', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '12px', backgroundColor: '#F9FAFB', boxSizing: 'border-box' },
  playerList: { display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '180px', overflowY: 'auto' },
  playerRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 6px', borderRadius: '6px', backgroundColor: 'rgba(0,0,0,0.02)' },
  playerNameMini: { fontSize: '12px', fontWeight: '600', color: 'var(--text-main)', flex: 1 },
  statBts: { display: 'flex', gap: '4px' },
  statBtn: { padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', border: '1px solid var(--border)', backgroundColor: '#fff', cursor: 'pointer', color: 'var(--text-muted)' },
  statBtnActive: { backgroundColor: 'var(--primary)', color: '#fff', borderColor: 'var(--primary)' },
  statBtnActiveA: { backgroundColor: '#10B981', color: '#fff', borderColor: '#10B981' },
  clearBtn: { padding: '3px 6px', borderRadius: '6px', fontSize: '11px', fontWeight: '700', border: '1px solid #fee2e2', backgroundColor: '#fef2f2', cursor: 'pointer', color: '#ef4444' },
};
