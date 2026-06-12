import { Team } from '../data/mockTeams';

export interface Match {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number | null;
  awayScore: number | null;
  matchweek: number;
  isCompleted: boolean;
  date: string;
  time: string;
  stadium: string;
  scorers?: string[]; // Array of player IDs
  assisters?: string[]; // Array of player IDs
}

export const generateFixtures = (teams: Team[]): Match[] => {
  const matches: Match[] = [];
  const numTeams = teams.length;
  
  // Basic Round-Robin algorithm for a double round robin (Home & Away)
  let matchIdCounter = 1;
  const teamIds = teams.map(t => t.id);
  
  // Kickoff times for a typical matchweek
  const kickoffTimes = ['12:30', '15:00', '15:00', '15:00', '17:30', '14:00', '14:00', '16:30', '20:00'];
  
  // Base date for the season (e.g., Aug 12, 2025)
  const baseDate = new Date('2025-08-16');

  for (let round = 0; round < numTeams - 1; round++) {
    // Current matchweek Saturday
    const mwSaturday = new Date(baseDate);
    mwSaturday.setDate(baseDate.getDate() + (round * 7));
    
    const mwSunday = new Date(mwSaturday);
    mwSunday.setDate(mwSaturday.getDate() + 1);

    const formatDate = (date: Date) => {
        return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    };

    for (let i = 0; i < numTeams / 2; i++) {
        const homeIdx = (round + i) % (numTeams - 1);
        let awayIdx = (numTeams - 1 - i + round) % (numTeams - 1);
        
        if (i === 0) {
            awayIdx = numTeams - 1;
        }

        const homeTeamId = teamIds[homeIdx];
        const awayTeamId = teamIds[awayIdx];

        // Determine home/away based on round strategy to balance out matches
        const isHome = round % 2 === 0 ? (i % 2 === 0) : (i % 2 !== 0);
        
        // Spread matches: first 3 on Sat, next 2 on Sun (assuming 10 teams/5 matches per week)
        const isSunday = i >= 3;
        const matchTime = kickoffTimes[i % kickoffTimes.length];
        const matchDate = formatDate(isSunday ? mwSunday : mwSaturday);

        const homeTeam = teams.find(t => t.id === (isHome ? homeTeamId : awayTeamId));

        matches.push({
            id: matchIdCounter.toString(),
            homeTeamId: isHome ? homeTeamId : awayTeamId,
            awayTeamId: isHome ? awayTeamId : homeTeamId,
            homeScore: null,
            awayScore: null,
            matchweek: round + 1,
            isCompleted: false,
            date: matchDate,
            time: matchTime,
            stadium: homeTeam?.stadium || 'TBD Stadium'
        });
        matchIdCounter++;

        // Add the reverse fixture for the second half of the season
        // For reverse fixtures, we'll shift the dates to the second half (round + numTeams - 1)
        const revRound = round + (numTeams - 1);
        const revSaturday = new Date(baseDate);
        revSaturday.setDate(baseDate.getDate() + (revRound * 7));
        const revSunday = new Date(revSaturday);
        revSunday.setDate(revSaturday.getDate() + 1);
        const revMatchDate = formatDate(isSunday ? revSunday : revSaturday);

        const revHomeTeam = teams.find(t => t.id === (isHome ? awayTeamId : homeTeamId));

        matches.push({
            id: (matchIdCounter + 500).toString(), // Safe offset
            homeTeamId: isHome ? awayTeamId : homeTeamId,
            awayTeamId: isHome ? homeTeamId : awayTeamId,
            homeScore: null,
            awayScore: null,
            matchweek: round + 1 + (numTeams - 1),
            isCompleted: false,
            date: revMatchDate,
            time: matchTime,
            stadium: revHomeTeam?.stadium || 'TBD Stadium'
        });
    }
  }

  // Sort by matchweek to ensure order is correct when initializing
  return matches.sort((a, b) => a.matchweek - b.matchweek);
};
