export type LeagueId = string;

export type MatchStatus = 'live' | 'upcoming' | 'finished';

export type NavSection = 'matches' | 'standings' | 'scorers' | 'news' | 'favorites';

export interface League {
  id: LeagueId;
  name: string;
  shortName: string;
  region: string;
  season: string;
  accentColor: string;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  leagueId: LeagueId;
  country: string;
  stadium: string;
  coach: string;
  primaryColor: string;
  secondaryColor: string;
  crestShape: 'shield' | 'circle' | 'hexagon' | 'diamond';
  crestStripe: 'solid' | 'split' | 'band' | 'stripes';
  code: string;
}

export interface MatchEvent {
  id: string;
  minute: number;
  teamSide: 'home' | 'away';
  type: 'goal' | 'yellow' | 'red' | 'sub' | 'var';
  player: string;
  detail?: string;
}

export interface MatchStat {
  label: string;
  home: number;
  away: number;
  isPercentage?: boolean;
  isDecimal?: boolean;
}

export interface LineupPlayer {
  id: string;
  number: number;
  name: string;
  role: string;
  x: number; // 0..100 horizontal across pitch
  y: number; // 0..100 vertical along team half
  rating: number;
  goals?: number;
  yellow?: boolean;
  isCaptain?: boolean;
}

export interface H2HResult {
  date: string;
  competition: string;
  homeName: string;
  awayName: string;
  homeScore: number;
  awayScore: number;
}

export interface Match {
  id: string;
  leagueId: LeagueId;
  dateOffset: -1 | 0 | 1 | 2;
  kickoff: string;
  venue: string;
  round: string;
  status: MatchStatus;
  minute?: number;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  isFeatured?: boolean;
  homeFormation: string;
  awayFormation: string;
  events: MatchEvent[];
  stats: MatchStat[];
  homeLineup: LineupPlayer[];
  awayLineup: LineupPlayer[];
  h2h: H2HResult[];
  referee: string;
  attendance?: string;
  broadcast: string;
}

export type FormResult = 'W' | 'D' | 'L';

export interface StandingRow {
  rank: number;
  teamId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  form: FormResult[];
  zone?: 'champions' | 'continental' | 'relegation';
}

export interface PlayerStatEntry {
  id: string;
  name: string;
  teamId: string;
  leagueId: LeagueId;
  shirtNumber: number;
  position: string;
  matches: number;
  goals: number;
  assists: number;
  penalties: number;
  cleanSheets: number;
  minutesPerGoal: number;
}

export type NewsCategory = 'analysis' | 'transfers' | 'arab' | 'europe';

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  body: string[];
  category: NewsCategory;
  categoryLabel: string;
  author: string;
  publishedAt: string;
  readTime: string;
  imageUrl?: string;
  imageAlt?: string;
  featured?: boolean;
}
