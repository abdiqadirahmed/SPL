export type Position = 'GK' | 'DEF' | 'MID' | 'FWD';

export interface Player {
  id: string;
  name: string;
  number: number;
  position: 'GK' | 'DEF' | 'MID' | 'FWD';
  photoUrl?: string;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  logoColor: string;
  logoUrl?: string;
  players: Player[];
  stadium: string;
}

const generatePlayers = (teamName: string): Player[] => {
  const positions: Position[] = ['GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD', 'FWD', 'FWD'];
  return positions.map((pos, idx) => ({
    id: `${teamName}-${idx}`,
    name: `${teamName} Player ${idx + 1}`,
    number: idx + 1,
    position: pos,
    photoUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${teamName}${idx}`, // Using a reliable avatar service
  }));
};

export const MOCK_TEAMS: Team[] = [
  { id: '1', name: 'Arsenal', shortName: 'ARS', logoColor: '#EF0107', players: generatePlayers('Arsenal'), stadium: 'Emirates Stadium' },
  { id: '2', name: 'Aston Villa', shortName: 'AVL', logoColor: '#95BFE5', players: generatePlayers('Aston Villa'), stadium: 'Villa Park' },
  { id: '3', name: 'Bournemouth', shortName: 'BOU', logoColor: '#B50E12', players: generatePlayers('Bournemouth'), stadium: 'Vitality Stadium' },
  { id: '4', name: 'Brentford', shortName: 'BRE', logoColor: '#E30613', players: generatePlayers('Brentford'), stadium: 'Gtech Community Stadium' },
  { id: '5', name: 'Brighton', shortName: 'BHA', logoColor: '#0057B8', players: generatePlayers('Brighton'), stadium: 'Amex Stadium' },
  { id: '6', name: 'Chelsea', shortName: 'CHE', logoColor: '#034694', players: generatePlayers('Chelsea'), stadium: 'Stamford Bridge' },
  { id: '7', name: 'Crystal Palace', shortName: 'CRY', logoColor: '#1B458F', players: generatePlayers('Crystal Palace'), stadium: 'Selhurst Park' },
  { id: '8', name: 'Everton', shortName: 'EVE', logoColor: '#003399', players: generatePlayers('Everton'), stadium: 'Goodison Park' },
  { id: '9', name: 'Fulham', shortName: 'FUL', logoColor: '#FFFFFF', players: generatePlayers('Fulham'), stadium: 'Craven Cottage' },
  { id: '10', name: 'Ipswich Town', shortName: 'IPS', logoColor: '#003399', players: generatePlayers('Ipswich Town'), stadium: 'Portman Road' },
  { id: '11', name: 'Leicester City', shortName: 'LEI', logoColor: '#003090', players: generatePlayers('Leicester City'), stadium: 'King Power Stadium' },
  { id: '12', name: 'Liverpool', shortName: 'LIV', logoColor: '#C8102E', players: generatePlayers('Liverpool'), stadium: 'Anfield' },
  { id: '13', name: 'Manchester City', shortName: 'MCI', logoColor: '#6CABDD', players: generatePlayers('Manchester City'), stadium: 'Etihad Stadium' },
  { id: '14', name: 'Manchester United', shortName: 'MUN', logoColor: '#DA291C', players: generatePlayers('Manchester United'), stadium: 'Old Trafford' },
  { id: '15', name: 'Newcastle United', shortName: 'NEW', logoColor: '#241F20', players: generatePlayers('Newcastle United'), stadium: 'St. James\' Park' },
  { id: '16', name: 'Nottingham Forest', shortName: 'NFO', logoColor: '#DD0000', players: generatePlayers('Nottingham Forest'), stadium: 'The City Ground' },
  { id: '17', name: 'Southampton', shortName: 'SOU', logoColor: '#D71920', players: generatePlayers('Southampton'), stadium: 'St Mary\'s Stadium' },
  { id: '18', name: 'Tottenham Hotspur', shortName: 'TOT', logoColor: '#132257', players: generatePlayers('Tottenham Hotspur'), stadium: 'Tottenham Hotspur Stadium' },
  { id: '19', name: 'West Ham United', shortName: 'WHU', logoColor: '#7A263A', players: generatePlayers('West Ham United'), stadium: 'London Stadium' },
  { id: '20', name: 'Wolverhampton', shortName: 'WOL', logoColor: '#FDB913', players: generatePlayers('Wolverhampton'), stadium: 'Molineux Stadium' },
];
