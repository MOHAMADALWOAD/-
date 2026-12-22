import type { FormResult, Match, StandingRow, Team } from '../types/football';

export function computeStandingsFromMatches(
  teams: Team[],
  leagueMatches: Match[]
): StandingRow[] {
  const stats = new Map<
    string,
    {
      teamId: string;
      played: number;
      won: number;
      drawn: number;
      lost: number;
      goalsFor: number;
      goalsAgainst: number;
      points: number;
      form: FormResult[];
    }
  >();

  for (const t of teams) {
    stats.set(t.id, {
      teamId: t.id,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
      form: [],
    });
  }

  for (const m of leagueMatches) {
    if (m.status !== 'finished') continue;
    const ensure = (id: string) => {
      let row = stats.get(id);
      if (!row) {
        row = {
          teamId: id,
          played: 0,
          won: 0,
          drawn: 0,
          lost: 0,
          goalsFor: 0,
          goalsAgainst: 0,
          points: 0,
          form: [],
        };
        stats.set(id, row);
      }
      return row;
    };

    const home = ensure(m.homeTeamId);
    const away = ensure(m.awayTeamId);

    home.played += 1;
    away.played += 1;
    home.goalsFor += m.homeScore;
    home.goalsAgainst += m.awayScore;
    away.goalsFor += m.awayScore;
    away.goalsAgainst += m.homeScore;

    if (m.homeScore > m.awayScore) {
      home.won += 1;
      home.points += 3;
      away.lost += 1;
      home.form.push('W');
      away.form.push('L');
    } else if (m.homeScore < m.awayScore) {
      away.won += 1;
      away.points += 3;
      home.lost += 1;
      away.form.push('W');
      home.form.push('L');
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.points += 1;
      away.points += 1;
      home.form.push('D');
      away.form.push('D');
    }
  }

  return Array.from(stats.values())
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      const gdA = a.goalsFor - a.goalsAgainst;
      const gdB = b.goalsFor - b.goalsAgainst;
      if (gdB !== gdA) return gdB - gdA;
      return b.goalsFor - a.goalsFor;
    })
    .map((row, idx) => ({
      ...row,
      rank: idx + 1,
      form: row.form.slice(-5),
    }));
}
