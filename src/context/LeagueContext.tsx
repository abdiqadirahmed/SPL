import React, { createContext, useContext, useState, useEffect } from 'react';
import { MOCK_TEAMS, Team, Player } from '../data/mockTeams';
import { generateFixtures, Match } from '../utils/fixtureGenerator';
export type { Match };
// import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const getAsyncStorage = () => {
  if (typeof window === 'undefined') return null;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require('@react-native-async-storage/async-storage').default;
};

const STORAGE_KEYS = {
  TEAMS: '@league_teams',
  MATCHES: '@league_matches',
  CURRENT_WEEK: '@league_current_week',
  PLAYER_STATS: '@league_player_stats',
  SEASON: '@league_season',
  TOTAL_WEEKS: '@league_total_weeks',
  HISTORY: '@league_history',
};

export interface SeasonSnapshot {
  id: string;
  name: string;
  matches: Match[];
  teams: Team[];
  playerStats: PlayerStats[];
  totalMatchweeks: number;
  finalMatchweek: number;
  dateArchived: string;
}

export interface TeamStats {
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface PlayerStats {
  playerId: string;
  goals: number;
  assists: number;
  cleanSheets: number;
  yellowCards: number;
  redCards: number;
}


interface LeagueContextType {
  teams: Team[];
  matches: Match[];
  standings: TeamStats[];
  playerStats: PlayerStats[];
  leagueName: string;
  currentSeason: string;
  totalMatchweeks: number;
  updateLeagueName: (newName: string) => void;
  updateCurrentSeason: (newSeason: string) => void;
  updateTotalMatchweeks: (n: number) => void;
  updateMatchScore: (matchId: string, homeScore: number, awayScore: number, scorers?: string[], assisters?: string[]) => void;
  updateMatchSchedule: (matchId: string, date: string, time: string, stadium: string) => void;
  simulateMatchweek: (matchweek: number) => void;
  resetSeason: () => void;
  currentMatchweek: number;
  isLoading: boolean;
  
  // Season History
  history: SeasonSnapshot[];
  viewedSeasonId: string | null; // null means current
  setViewedSeasonId: (id: string | null) => void;
  archiveCurrentSeason: (newSeasonName: string) => Promise<void>;
  

  // CRUD Methods
  addTeam: (team: Omit<Team, 'id' | 'players'>) => void;
  updateTeam: (team: Team) => void;
  deleteTeam: (id: string) => void;
  addPlayer: (teamId: string, player: Omit<Player, 'id'>) => void;
  updatePlayer: (teamId: string, player: Player) => void;
  deletePlayer: (teamId: string, playerId: string) => void;
  addMatch: (homeTeamId: string, awayTeamId: string, matchweek: number, date: string, time: string, stadium: string) => { success: boolean; message: string };
}

const LeagueContext = createContext<LeagueContextType | undefined>(undefined);

export const useLeague = () => {
  const context = useContext(LeagueContext);
  if (!context) {
    throw new Error('useLeague must be used within a LeagueProvider');
  }
  return context;
};

export const LeagueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [playerStats, setPlayerStats] = useState<PlayerStats[]>([]);
  const [leagueName, setLeagueName] = useState('Premier League');
  const [currentSeason, setCurrentSeason] = useState('2026/2027');
  const [totalMatchweeks, setTotalMatchweeks] = useState<number>(38);
  const [currentMatchweek, setCurrentMatchweek] = useState<number>(1);
  const [history, setHistory] = useState<SeasonSnapshot[]>([]);
  const [viewedSeasonId, setViewedSeasonId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSeason();
    
    if (!isSupabaseConfigured) {
      console.log('Supabase not configured, running in local-only mode.');
      return;
    }

    // Subscribe to real-time changes
    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'matches' },
        () => {
          console.log('Matches updated in Supabase, refreshing...');
          loadSeasonData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'teams' },
        () => {
          console.log('Teams updated in Supabase, refreshing...');
          loadSeasonData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Compute derived player stats from matches & teams
  useEffect(() => {
    if (matches.length === 0 || teams.length === 0) return;

    const statsMap: Record<string, PlayerStats> = {};

    // Initialize all players with 0 stats to ensure they appear even with no stats
    teams.forEach(team => {
      team.players.forEach(player => {
        statsMap[player.id] = {
          playerId: player.id,
          goals: 0,
          assists: 0,
          cleanSheets: 0,
          yellowCards: 0,
          redCards: 0
        };
      });
    });

    matches.filter(m => m.isCompleted).forEach(match => {
      // Goals
      (match.scorers || []).forEach(pidStr => {
        const pid = String(pidStr);
        if (statsMap[pid]) statsMap[pid].goals += 1;
      });

      // Assists
      (match.assisters || []).forEach(pidStr => {
        const pid = String(pidStr);
        if (statsMap[pid]) statsMap[pid].assists += 1;
      });

      // Clean Sheets
      if (match.awayScore === 0) {
        const hTeam = teams.find(t => t.id === match.homeTeamId);
        hTeam?.players.filter(p => p.position === 'GK' || p.position === 'DEF').forEach(p => {
          if (statsMap[p.id]) statsMap[p.id].cleanSheets += 1;
        });
      }
      if (match.homeScore === 0) {
        const aTeam = teams.find(t => t.id === match.awayTeamId);
        aTeam?.players.filter(p => p.position === 'GK' || p.position === 'DEF').forEach(p => {
          if (statsMap[p.id]) statsMap[p.id].cleanSheets += 1;
        });
      }
    });

    setPlayerStats(Object.values(statsMap));
  }, [matches, teams]);


  const loadSeason = async () => {
    await loadSeasonData();
  };

  const loadSeasonData = async () => {
    try {
      setIsLoading(true);
      let supabaseSuccess = false;
      
      // Try Supabase first if configured
      if (isSupabaseConfigured) {
        try {
          // 1. Fetch Teams and Players
          const { data: teamsData, error: teamsError } = await supabase
            .from('teams')
            .select(`
              *,
              players (*)
            `);
          
          if (teamsError) throw teamsError;
          
          if (teamsData && teamsData.length > 0) {
            // Map Supabase DB columns → fan app Team/Player interface
             const mappedTeams = teamsData.map((t: any) => ({
               id: String(t.id),
               name: t.name,
               shortName: t.short_name || t.name.substring(0, 3).toUpperCase(),
               logoColor: t.logo_color || '#A855F7',
               logoUrl: t.logo_url || undefined,
               stadium: t.stadium || 'Home Stadium',
               players: (t.players || []).map((p: any) => ({
                 id: String(p.id),
                 name: p.name,
                 number: p.jersey_number || 0,
                 position: p.position || 'MID',
                 photoUrl: p.photo_url || undefined,
               })),
             }));
            setTeams(mappedTeams);
            await getAsyncStorage()?.setItem(STORAGE_KEYS.TEAMS, JSON.stringify(mappedTeams));
          }

          // 2. Fetch Matches
          const { data: matchesData, error: matchesError } = await supabase
            .from('matches')
            .select('*')
            .order('matchweek', { ascending: true });
          
          if (matchesError) throw matchesError;
          
          if (matchesData && matchesData.length > 0) {
            // Map Supabase snake_case columns → camelCase Match interface
             const mappedMatches = matchesData.map((m: any) => ({
               id: String(m.id),
               homeTeamId: String(m.home_team_id),
               awayTeamId: String(m.away_team_id),
               homeScore: m.home_score,
               awayScore: m.away_score,
               matchweek: m.matchweek,
               isCompleted: m.is_completed,
               date: m.match_date || '',      // ← was m.date (wrong column name)
               time: m.match_time || '',      // ← was m.time (wrong column name)
               stadium: m.stadium || '',
               scorers: (m.scorers || []).map(String),
               assisters: (m.assisters || []).map(String),
             }));
            setMatches(mappedMatches);
            await getAsyncStorage()?.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(mappedMatches));
            
            const completed = mappedMatches.filter((m: any) => m.isCompleted);
            if (completed.length > 0) {
              const highestWeek = Math.max(...completed.map((m: any) => m.matchweek));
              const allInWeekDone = mappedMatches.filter((m: any) => m.matchweek === highestWeek).every((m: any) => m.isCompleted);
              setCurrentMatchweek(allInWeekDone ? Math.min(highestWeek + 1, totalMatchweeks) : highestWeek);
            }
          }

          // 3. Fetch History
          const { data: historyData, error: historyError } = await supabase
            .from('season_history')
            .select('*')
            .order('date_archived', { ascending: false });
          
          if (!historyError && historyData) {
            const mappedHistory = historyData.map((h: any) => h.data);
            setHistory(mappedHistory);
            await getAsyncStorage()?.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(mappedHistory));
          }

          // 4. Fetch League Settings
          const { data: settingsData, error: settingsError } = await supabase
            .from('league_settings')
            .select('*')
            .eq('id', 1)
            .single();

          if (!settingsError && settingsData) {
            if (settingsData.current_season) {
              setCurrentSeason(settingsData.current_season);
              await getAsyncStorage()?.setItem(STORAGE_KEYS.SEASON, settingsData.current_season);
            }
            if (settingsData.total_weeks) {
              setTotalMatchweeks(settingsData.total_weeks);
              await getAsyncStorage()?.setItem(STORAGE_KEYS.TOTAL_WEEKS, settingsData.total_weeks.toString());
            }
          }

          await loadLocalSettings();
          supabaseSuccess = true;

        } catch (supabaseErr) {
          console.warn('Supabase fetch failed, falling back to local storage:', supabaseErr);
        }
      }

      // Fallback to local storage if supabase failed or not configured
      if (!supabaseSuccess) {
        await loadFromLocalStorage();
      }

    } catch (e) {
      console.error('Critical failure in data loading:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const loadLocalSettings = async () => {
    const storage = getAsyncStorage();
    const [storedSeason, storedTotalWeeks] = await Promise.all([
      storage?.getItem(STORAGE_KEYS.SEASON),
      storage?.getItem(STORAGE_KEYS.TOTAL_WEEKS),
    ]);

    if (storedSeason) setCurrentSeason(storedSeason);
    if (storedTotalWeeks) setTotalMatchweeks(parseInt(storedTotalWeeks));
  };

  const loadFromLocalStorage = async () => {
    const storage = getAsyncStorage();
    const [t, m, mw, ps, s, tw, h] = await Promise.all([
      storage?.getItem(STORAGE_KEYS.TEAMS),
      storage?.getItem(STORAGE_KEYS.MATCHES),
      storage?.getItem(STORAGE_KEYS.CURRENT_WEEK),
      storage?.getItem(STORAGE_KEYS.PLAYER_STATS),
      storage?.getItem(STORAGE_KEYS.SEASON),
      storage?.getItem(STORAGE_KEYS.TOTAL_WEEKS),
      storage?.getItem(STORAGE_KEYS.HISTORY),
    ]);

    if (t) setTeams(JSON.parse(t));
    else setTeams(MOCK_TEAMS);

    if (m) setMatches(JSON.parse(m));
    else setMatches(generateFixtures(t ? JSON.parse(t) : MOCK_TEAMS));

    if (mw) setCurrentMatchweek(parseInt(mw));
    if (ps) setPlayerStats(JSON.parse(ps));
    if (s) setCurrentSeason(s);
    if (tw) setTotalMatchweeks(parseInt(tw));
    if (h) setHistory(JSON.parse(h));
  };

  useEffect(() => {
    if (!isLoading) {
      saveSettings();
    }
  }, [currentSeason, totalMatchweeks]);

  const saveSettings = async () => {
    try {
      const storage = getAsyncStorage();
      await Promise.all([
        storage?.setItem(STORAGE_KEYS.SEASON, currentSeason),
        storage?.setItem(STORAGE_KEYS.TOTAL_WEEKS, totalMatchweeks.toString()),
      ]);
    } catch (e) {
      console.error('Failed to save settings data', e);
    }
  };

  const saveSeason = async () => {
    try {
      const storage = getAsyncStorage();
      await Promise.all([
        storage?.setItem(STORAGE_KEYS.TEAMS, JSON.stringify(teams)),
        storage?.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(matches)),
        storage?.setItem(STORAGE_KEYS.CURRENT_WEEK, currentMatchweek.toString()),
        storage?.setItem(STORAGE_KEYS.PLAYER_STATS, JSON.stringify(playerStats)),
        storage?.setItem(STORAGE_KEYS.SEASON, currentSeason),
        storage?.setItem(STORAGE_KEYS.TOTAL_WEEKS, totalMatchweeks.toString()),
        storage?.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history)),
      ]);
    } catch (e) {
      console.error('Failed to save season data', e);
    }
  };

  const addTeam = (team: Omit<Team, 'id' | 'players'>) => {
    const newTeam: Team = {
      ...team,
      id: Date.now().toString(),
      players: [],
    };
    setTeams(prev => [...prev, newTeam]);
    // Note: This won't update current season fixtures automatically to keep it simple
  };

  const updateTeam = (updatedTeam: Team) => {
    setTeams(prev => prev.map(t => t.id === updatedTeam.id ? updatedTeam : t));
  };

  const deleteTeam = (id: string) => {
    setTeams(prev => prev.filter(t => t.id !== id));
    setMatches(prev => prev.filter(m => m.homeTeamId !== id && m.awayTeamId !== id));
  };

  const addPlayer = (teamId: string, player: Omit<Player, 'id'>) => {
    setTeams(prev => prev.map(t => {
      if (t.id === teamId) {
        return {
          ...t,
          players: [...t.players, { ...player, id: `${teamId}-${Date.now()}` }]
        };
      }
      return t;
    }));
  };

  const updatePlayer = (teamId: string, updatedPlayer: Player) => {
    setTeams(prev => prev.map(t => {
      if (t.id === teamId) {
        return {
          ...t,
          players: t.players.map(p => p.id === updatedPlayer.id ? updatedPlayer : p)
        };
      }
      return t;
    }));
  };

  const deletePlayer = (teamId: string, playerId: string) => {
    setTeams(prev => prev.map(t => {
      if (t.id === teamId) {
        return {
          ...t,
          players: t.players.filter(p => p.id !== playerId)
        };
      }
      return t;
    }));
  };

  const updatePlayerStats = (playerId: string, goalInc = 0, assistInc = 0, cleanSheetInc = 0, yellowInc = 0, redInc = 0) => {
    setPlayerStats(prev => {
      const existing = prev.find(s => s.playerId === playerId);
      if (existing) {
        return prev.map(s => s.playerId === playerId ? {
          ...s,
          goals: s.goals + goalInc,
          assists: s.assists + assistInc,
          cleanSheets: s.cleanSheets + cleanSheetInc,
          yellowCards: s.yellowCards + yellowInc,
          redCards: s.redCards + redInc,
        } : s);
      }
      return [...prev, { playerId, goals: goalInc, assists: assistInc, cleanSheets: cleanSheetInc, yellowCards: yellowInc, redCards: redInc }];
    });
  };

  const calculateStandings = (currentMatches: Match[], currentTeams: Team[]): TeamStats[] => {
    const initialStats = currentTeams.reduce((acc, team) => {
      acc[team.id] = {
        teamId: team.id,
        played: 0, won: 0, drawn: 0, lost: 0,
        goalsFor: 0, goalsAgainst: 0, goalDifference: 0, points: 0,
      };
      return acc;
    }, {} as Record<string, TeamStats>);

    currentMatches.filter(m => m.isCompleted).forEach(match => {
      if (match.homeScore === null || match.awayScore === null) return;

      const homeStats = initialStats[match.homeTeamId];
      const awayStats = initialStats[match.awayTeamId];
      if (!homeStats || !awayStats) return;

      homeStats.played += 1;
      awayStats.played += 1;
      homeStats.goalsFor += match.homeScore;
      homeStats.goalsAgainst += match.awayScore;
      awayStats.goalsFor += match.awayScore;
      awayStats.goalsAgainst += match.homeScore;

      if (match.homeScore > match.awayScore) {
        homeStats.won += 1;
        homeStats.points += 3;
        awayStats.lost += 1;
      } else if (match.homeScore < match.awayScore) {
        awayStats.won += 1;
        awayStats.points += 3;
        homeStats.lost += 1;
      } else {
        homeStats.drawn += 1;
        awayStats.drawn += 1;
        homeStats.points += 1;
        awayStats.points += 1;
      }
    });

    Object.values(initialStats).forEach(stat => {
        stat.goalDifference = stat.goalsFor - stat.goalsAgainst;
    });

    return Object.values(initialStats).sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
      if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
      
      const teamA = currentTeams.find(t => t.id === a.teamId)?.name || '';
      const teamB = currentTeams.find(t => t.id === b.teamId)?.name || '';
      return teamA.localeCompare(teamB);
    });
  };

  const addMatch = (homeTeamId: string, awayTeamId: string, matchweek: number, date: string, time: string, stadium: string) => {
    // Validation: Check if either team already has a match in this week
    const homeTeamMatch = matches.find(m => m.matchweek === matchweek && (m.homeTeamId === homeTeamId || m.awayTeamId === homeTeamId));
    const awayTeamMatch = matches.find(m => m.matchweek === matchweek && (m.homeTeamId === awayTeamId || m.awayTeamId === awayTeamId));

    if (homeTeamMatch) {
      const teamName = teams.find(t => t.id === homeTeamId)?.name || 'Team';
      return { success: false, message: `${teamName} has already played or is scheduled for Week ${matchweek}` };
    }

    if (awayTeamMatch) {
      const teamName = teams.find(t => t.id === awayTeamId)?.name || 'Team';
      return { success: false, message: `${teamName} has already played or is scheduled for Week ${matchweek}` };
    }

    if (homeTeamId === awayTeamId) {
      return { success: false, message: "A team cannot play against itself" };
    }

    const newMatch: Match = {
      id: Date.now().toString(),
      homeTeamId,
      awayTeamId,
      homeScore: null,
      awayScore: null,
      matchweek,
      isCompleted: false,
      date,
      time,
      stadium,
    };

    setMatches(prev => [...prev, newMatch].sort((a,b) => a.matchweek - b.matchweek));
    return { success: true, message: "Match created successfully" };
  };

  const updateMatchScore = async (matchId: string, homeScore: number, awayScore: number, scorers?: string[], assisters?: string[]) => {
    // 1. Store previous state for rollback
    const previousMatches = [...matches];

    // 2. Update Local State (Optimistic/Local-only fallback)
    setMatches(prev => prev.map(m => 
      m.id === matchId ? { ...m, homeScore, awayScore, scorers: scorers || [], assisters: assisters || [], isCompleted: true } : m
    ));

    // 3. Update Supabase if configured
    if (isSupabaseConfigured) {
      try {
        const { error: matchError } = await supabase
          .from('matches')
          .update({ 
            home_score: homeScore, 
            away_score: awayScore, 
            scorers: scorers || [], 
            assisters: assisters || [], 
            is_completed: true 
          })
          .eq('id', matchId);

        if (matchError) throw matchError;

        if (scorers) {
          for (const pid of scorers) {
            await supabase.rpc('increment_player_stat', { player_id: pid, col_name: 'goals' });
          }
        }
        if (assisters) {
          for (const pid of assisters) {
            await supabase.rpc('increment_player_stat', { player_id: pid, col_name: 'assists' });
          }
        }

        // Handle clean sheets in Supabase
        const match = previousMatches.find(m => m.id === matchId);
        if (match) {
          if (awayScore === 0) {
            const hTeam = teams.find(t => t.id === match.homeTeamId);
            const keepers = hTeam?.players.filter(p => p.position === 'GK' || p.position === 'DEF') || [];
            for (const p of keepers) {
               await supabase.rpc('increment_player_stat', { player_id: p.id, col_name: 'clean_sheets' });
            }
          }
          if (homeScore === 0) {
            const aTeam = teams.find(t => t.id === match.awayTeamId);
            const keepers = aTeam?.players.filter(p => p.position === 'GK' || p.position === 'DEF') || [];
            for (const p of keepers) {
               await supabase.rpc('increment_player_stat', { player_id: p.id, col_name: 'clean_sheets' });
            }
          }
        }
      } catch (e) {
        console.warn('Failed to update match score in Supabase, reverting optimistic update:', e);
        setMatches(previousMatches);
        return;
      }
    }

    // 4. Update Local Storage for offline persistence
    await saveSeason();
  };

  const updateLeagueName = (newName: string) => {
    setLeagueName(newName);
  };

  const updateCurrentSeason = (newSeason: string) => {
    setCurrentSeason(newSeason);
  };

  const updateTotalMatchweeks = (n: number) => {
    const clamped = Math.max(1, Math.min(n, 76));
    setTotalMatchweeks(clamped);
  };

  const updateMatchSchedule = (matchId: string, date: string, time: string, stadium: string) => {
    setMatches(prev => prev.map(m => 
      m.id === matchId ? { ...m, date, time, stadium } : m
    ));
  };

  const simulateMatchweek = (matchweek: number) => {
    setMatches(prev => {
        const nextMatches = prev.map(m => {
            if (m.matchweek === matchweek && !m.isCompleted) {
                const simScore = () => Math.floor(Math.random() * Math.random() * 5); 
                const hScore = simScore();
                const aScore = simScore();
                
                const hScorers: string[] = [];
                const hAssisters: string[] = [];
                const aScorers: string[] = [];
                const aAssisters: string[] = [];

                // Attribute goals and assists
                const attributeGoals = (teamId: string, count: number, scorersList: string[], assistersList: string[]) => {
                  const team = teams.find(t => t.id === teamId);
                  if (team && team.players.length > 0) {
                    for (let i = 0; i < count; i++) {
                      // Scorer
                      const scorer = team.players[Math.floor(Math.random() * team.players.length)];
                      scorersList.push(scorer.id);
                      updatePlayerStats(scorer.id, 1, 0, 0, 0, 0);
                      
                      // Assist (70% chance)
                      if (Math.random() > 0.3) {
                        const potentialAssisters = team.players.filter(p => p.id !== scorer.id);
                        if (potentialAssisters.length > 0) {
                          const assister = potentialAssisters[Math.floor(Math.random() * potentialAssisters.length)];
                          assistersList.push(assister.id);
                          updatePlayerStats(assister.id, 0, 1, 0, 0, 0);
                        }
                      }
                    }
                  }
                };

                // Attribute clean sheets
                const attributeCleanSheets = (homeId: string, hScore: number, awayId: string, aScore: number) => {
                  if (aScore === 0) {
                    const hTeam = teams.find(t => t.id === homeId);
                    const gk = hTeam?.players.find(p => p.position === 'GK');
                    if (gk) updatePlayerStats(gk.id, 0, 0, 1, 0, 0);
                  }
                  if (hScore === 0) {
                    const aTeam = teams.find(t => t.id === awayId);
                    const gk = aTeam?.players.find(p => p.position === 'GK');
                    if (gk) updatePlayerStats(gk.id, 0, 0, 1, 0, 0);
                  }
                };

                // Attribute random cards (rare)
                const attributeCards = (teamId: string) => {
                  const team = teams.find(t => t.id === teamId);
                  if (team && team.players.length > 0) {
                    if (Math.random() > 0.7) {
                      const p = team.players[Math.floor(Math.random() * team.players.length)];
                      updatePlayerStats(p.id, 0, 0, 0, 1, 0);
                      if (Math.random() > 0.9) updatePlayerStats(p.id, 0, 0, 0, 0, 1);
                    }
                  }
                };

                attributeGoals(m.homeTeamId, hScore, hScorers, hAssisters);
                attributeGoals(m.awayTeamId, aScore, aScorers, aAssisters);
                attributeCleanSheets(m.homeTeamId, hScore, m.awayTeamId, aScore);
                attributeCards(m.homeTeamId);
                attributeCards(m.awayTeamId);

                return { 
                  ...m, 
                  homeScore: hScore, 
                  awayScore: aScore, 
                  scorers: [...hScorers, ...aScorers],
                  assisters: [...hAssisters, ...aAssisters],
                  isCompleted: true 
                };
            }
            return m;
        });

        const currentWkMatches = nextMatches.filter(m => m.matchweek === matchweek);
        if (currentWkMatches.every(m => m.isCompleted)) {
             setCurrentMatchweek(Math.min(matchweek + 1, totalMatchweeks));
        }
        return nextMatches;
    });
  };

  const resetSeason = async () => {
    try {
      await getAsyncStorage()?.multiRemove([STORAGE_KEYS.MATCHES, STORAGE_KEYS.CURRENT_WEEK, STORAGE_KEYS.PLAYER_STATS]);
      setMatches(generateFixtures(teams));
      setCurrentMatchweek(1);
      setPlayerStats([]);
    } catch (e) {
      console.error('Failed to reset season', e);
    }
  };

  const archiveCurrentSeason = async (newSeasonName: string) => {

    try {
      const snapshot: SeasonSnapshot = {
          id: `season-${Date.now()}`,
          name: currentSeason,
          matches,
          teams,
          playerStats,
          totalMatchweeks,
          finalMatchweek: currentMatchweek,
          dateArchived: new Date().toISOString(),
      };

      if (isSupabaseConfigured) {
        const { error } = await supabase
          .from('season_history')
          .insert({
            name: currentSeason,
            data: snapshot
          });

        if (error) throw error;
      }

      // Local update
      setHistory(prev => [snapshot, ...prev]);
      setCurrentSeason(newSeasonName);
      
      // Clear data for new season (simplified)
      setMatches(generateFixtures(teams));
      setCurrentMatchweek(1);
      setPlayerStats([]);

      if (isSupabaseConfigured) {
        await loadSeasonData(); // Refresh UI from cloud
      } else {
        await saveSeason(); // Persist locally
      }

    } catch (e) {
      console.error('Failed to archive season:', e);
    }
  };

  const getStandingsData = () => {
    if (viewedSeasonId) {
        const archived = history.find(s => s.id === viewedSeasonId);
        if (archived) return calculateStandings(archived.matches, archived.teams);
    }
    return calculateStandings(matches, teams);
  };

  const getFixturesData = () => {
    if (viewedSeasonId) {
        const archived = history.find(s => s.id === viewedSeasonId);
        if (archived) return archived.matches;
    }
    return matches;
  };

  const getPlayerStatsData = () => {
    if (viewedSeasonId) {
        const archived = history.find(s => s.id === viewedSeasonId);
        if (archived) return archived.playerStats;
    }
    return playerStats;
  };

  const getActiveTeams = () => {
      if (viewedSeasonId) {
          const archived = history.find(s => s.id === viewedSeasonId);
          if (archived) return archived.teams;
      }
      return teams;
  };

  const standings = getStandingsData();
  const currentViewedMatches = getFixturesData();
  const currentViewedPlayerStats = getPlayerStatsData();
  const currentViewedTeams = getActiveTeams();

  return (
    <LeagueContext.Provider value={{ 
        teams, 
        matches, 
        standings, 
        playerStats,
        updateMatchScore, 
        simulateMatchweek,
        resetSeason,
        currentMatchweek,
        isLoading,
        addTeam,
        updateTeam,
        deleteTeam,
        addPlayer,
        updatePlayer,
        deletePlayer,
        addMatch,
        updateMatchSchedule,
        leagueName,
        currentSeason,
        totalMatchweeks,
        updateLeagueName,
        updateCurrentSeason,
        updateTotalMatchweeks,
        history,
        viewedSeasonId,
        setViewedSeasonId,
        archiveCurrentSeason,
    }}>
      {children}
    </LeagueContext.Provider>
  );
};
