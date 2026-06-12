import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Team } from '../types';

interface TeamStats {
  teamId: string;
  name: string;
  logoUrl?: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export function Standings() {
  const [standings, setStandings] = useState<TeamStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStandings();
  }, []);

  const fetchStandings = async () => {
    try {
      setLoading(true);
      const [teamsRes, matchesRes] = await Promise.all([
        supabase.from('teams').select('*'),
        supabase.from('matches').select('*').eq('is_completed', true)
      ]);

      if (teamsRes.error) throw teamsRes.error;
      if (matchesRes.error) throw matchesRes.error;

      const teams = teamsRes.data || [];
      const matches = matchesRes.error ? [] : (matchesRes.data || []);

      const initialStats = teams.reduce((acc: Record<string, TeamStats>, team: Team) => {
        acc[team.id] = {
          teamId: team.id,
          name: team.name,
          logoUrl: team.logo_url,
          played: 0, won: 0, drawn: 0, lost: 0,
          goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0,
        };
        return acc;
      }, {} as Record<string, TeamStats>);

      matches.forEach((match) => {
        const hStats = initialStats[match.home_team_id];
        const aStats = initialStats[match.away_team_id];
        if (!hStats || !aStats) return;

        hStats.played += 1;
        aStats.played += 1;
        hStats.goalsFor += match.home_score;
        hStats.goalsAgainst += match.away_score;
        aStats.goalsFor += match.away_score;
        aStats.goalsAgainst += match.home_score;

        if (match.home_score > match.away_score) {
          hStats.won += 1; hStats.points += 3;
          aStats.lost += 1;
        } else if (match.home_score < match.away_score) {
          aStats.won += 1; aStats.points += 3;
          hStats.lost += 1;
        } else {
          hStats.drawn += 1; hStats.points += 1;
          aStats.drawn += 1; aStats.points += 1;
        }
      });

      const sorted = (Object.values(initialStats) as TeamStats[]).map((s: TeamStats) => ({
        ...s,
        goalDifference: s.goalsFor - s.goalsAgainst
      })).sort((a: TeamStats, b: TeamStats) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
        return b.goalsFor - a.goalsFor;
      });

      setStandings(sorted);
    } catch {
      console.warn('Supabase sync failed, using local settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h2 style={styles.title}>League Standings</h2>
        <p style={styles.subtitle}>Current table rankings for the 2026/2027 season</p>
      </header>

      <div className="card" style={styles.tableCard}>
        {loading ? (
          <p style={styles.loadingText}>Fetching live table...</p>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr style={styles.theadRow}>
                <th style={{...styles.th, textAlign: 'center'}}>#</th>
                <th style={styles.th}>Team</th>
                <th style={styles.thCenter}>PL</th>
                <th style={styles.thCenter}>W</th>
                <th style={styles.thCenter}>D</th>
                <th style={styles.thCenter}>L</th>
                <th style={styles.thCenter}>GD</th>
                <th style={styles.thCenter}>PTS</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((team, i) => (
                <tr key={team.teamId} style={styles.tr}>
                  <td style={{...styles.td, textAlign: 'center', fontWeight: 'bold'}}>{i + 1}</td>
                  <td style={styles.td}>
                    <div style={styles.teamCell}>
                      {team.logoUrl ? (
                        <img src={team.logoUrl} style={styles.miniLogo} alt="" />
                      ) : (
                        <div style={styles.logoPlaceholder}>{team.name.charAt(0)}</div>
                      )}
                      <span style={styles.teamName}>{team.name}</span>
                    </div>
                  </td>
                  <td style={styles.tdCenter}>{team.played}</td>
                  <td style={styles.tdCenter}>{team.won}</td>
                  <td style={styles.tdCenter}>{team.drawn}</td>
                  <td style={styles.tdCenter}>{team.lost}</td>
                  <td style={styles.tdCenter}>{team.goalDifference > 0 ? `+${team.goalDifference}` : team.goalDifference}</td>
                  <td style={{...styles.tdCenter, fontWeight: 'bold', color: 'var(--primary)'}}>{team.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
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
  tableCard: {
    padding: '0',
    overflow: 'hidden',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
  },
  theadRow: {
    borderBottom: '1px solid var(--border)',
    backgroundColor: '#F9FAFB',
  },
  th: {
    padding: '16px 20px',
    fontSize: '12px',
    fontWeight: '700',
    color: 'var(--text-muted)',
    textTransform: 'uppercase' as const,
    textAlign: 'left' as const,
  },
  thCenter: {
    padding: '16px 20px',
    fontSize: '12px',
    fontWeight: '700',
    color: 'var(--text-muted)',
    textTransform: 'uppercase' as const,
    textAlign: 'center' as const,
  },
  tr: {
    borderBottom: '1px solid var(--border)',
    transition: 'background-color 0.2s',
  },
  td: {
    padding: '16px 20px',
    fontSize: '14px',
    color: 'var(--text-main)',
  },
  tdCenter: {
    padding: '16px 20px',
    fontSize: '14px',
    color: 'var(--text-main)',
    textAlign: 'center' as const,
  },
  teamCell: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  teamName: {
    fontWeight: '600',
  },
  miniLogo: {
    width: '28px',
    height: '28px',
    borderRadius: '6px',
    objectFit: 'contain' as const,
  },
  logoPlaceholder: {
    width: '28px',
    height: '28px',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-lavender)',
    color: 'var(--primary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '12px',
    fontWeight: 'bold',
  },
  loadingText: {
    padding: '40px',
    textAlign: 'center' as const,
    color: 'var(--text-muted)',
    fontSize: '14px',
  }
};
