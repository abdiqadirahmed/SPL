export type UserRole = 'super' | 'admin';

export interface User {
  id: string;
  role: UserRole;
  name: string;
}

export interface PlayerBasic {
  id: string;
  name: string;
  position?: string;
  count?: number;
}

export interface Team {
  id: string;
  name: string;
  short_name?: string;
  stadium?: string;
  logo_url?: string;
  players?: PlayerBasic[];
}

export interface Player {
  id: string;
  name: string;
  position: string;
  jersey_number?: number | null;
  team_id: string;
  photo_url?: string;
  teams?: { name: string };
}

export interface Match {
  id: string;
  home_team_id: string;
  away_team_id: string;
  home_score: number;
  away_score: number;
  match_date: string;
  match_time?: string;
  stadium: string;
  is_completed: boolean;
  matchweek: number;
  scorers?: string[];
  assisters?: string[];
  home_team?: Team;
  away_team?: Team;
}

export interface LeagueSettings {
  leagueName: string;
  currentSeason: string;
  totalWeeks: number;
}

export interface Passwords {
  super: string;
  admin: string;
}
