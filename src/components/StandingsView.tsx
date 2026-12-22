import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Star } from 'lucide-react';
import type { FormResult, League, LeagueId, Match, Team } from '../types/football';
import { computeStandingsFromMatches } from '../utils/standings';
import { ClubCrest } from './ClubCrest';

interface StandingsViewProps {
  allLeagues?: League[];
  allTeams?: Record<string, Team>;
  matches?: Match[];
  favoriteTeams: string[];
  onToggleFavorite: (teamId: string) => void;
}

type SortKey = 'rank' | 'points' | 'goalsFor' | 'gd';

const FORM_LABEL: Record<FormResult, string> = {
  W: 'ف',
  D: 'ت',
  L: 'خ',
};

const FORM_STYLE: Record<FormResult, string> = {
  W: 'bg-[#0B6B43] text-white',
  D: 'bg-slate-400 text-white dark:bg-slate-600',
  L: 'bg-[#C81E1E] text-white',
};

export const StandingsView: React.FC<StandingsViewProps> = ({
  allLeagues = [],
  allTeams = {},
  matches = [],
  favoriteTeams,
  onToggleFavorite,
}) => {
  const [leagueId, setLeagueId] = useState<LeagueId>(allLeagues[0]?.id ?? '');
  const [sortBy, setSortBy] = useState<SortKey>('rank');

  useEffect(() => {
    if (allLeagues.length === 0) {
      setLeagueId('');
      return;
    }
    if (!allLeagues.some((l) => l.id === leagueId)) {
      setLeagueId(allLeagues[0].id);
    }
  }, [allLeagues, leagueId]);

  const league = allLeagues.find((l) => l.id === leagueId) ?? allLeagues[0];

  const registeredTeamsForLeague = useMemo(
    () => Object.values(allTeams).filter((t) => t.leagueId === (league?.id ?? '')),
    [allTeams, league]
  );

  const leagueMatches = useMemo(
    () => matches.filter((m) => m.leagueId === (league?.id ?? '')),
    [matches, league]
  );

  const rows = useMemo(() => {
    if (!league) return [];
    const list = computeStandingsFromMatches(registeredTeamsForLeague, leagueMatches);
    if (sortBy === 'points') return list.sort((a, b) => b.points - a.points);
    if (sortBy === 'goalsFor') return list.sort((a, b) => b.goalsFor - a.goalsFor);
    if (sortBy === 'gd') {
      return list.sort((a, b) => b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst));
    }
    return list.sort((a, b) => a.rank - b.rank);
  }, [league, sortBy, registeredTeamsForLeague, leagueMatches]);

  if (allLeagues.length === 0) {
    return (
      <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-4">
        <div className="space-y-1.5 max-w-md mx-auto">
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
            لا توجد دوريات حالية
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            ستظهر جداول الترتيب هنا تلقائيًا فور توفر الدوريات والنتائج.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            جداول الترتيب
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {league?.name} · موسم {league?.season} · يُحسب الترتيب تلقائيًا من النتائج المنتهية
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {rows.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setSortBy((prev) =>
                  prev === 'rank' ? 'goalsFor' : prev === 'goalsFor' ? 'gd' : 'rank'
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                ترتيب حسب:{' '}
                {sortBy === 'rank'
                  ? 'النقاط'
                  : sortBy === 'goalsFor'
                    ? 'الأكثر تسجيلًا'
                    : 'فارق الأهداف'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* League Tabs */}
      {allLeagues.length > 1 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {allLeagues.map((lg) => {
            const isActive = league?.id === lg.id;
            return (
              <button
                key={lg.id}
                type="button"
                onClick={() => {
                  setLeagueId(lg.id);
                  setSortBy('rank');
                }}
                className={`px-4 py-2 min-h-[42px] rounded-xl text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-semibold shadow-sm'
                    : 'bg-white dark:bg-[#141B22] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {lg.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Standings Table or Empty Custom League Prompt */}
      {rows.length === 0 ? (
        <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4">
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              لا توجد فرق في {league?.name} بعد
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              ستظهر فرق وترتيب هذه البطولة هنا فور توفر النتائج.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead>
                <tr className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50/80 dark:bg-[#10161C] border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 pr-5 pl-2 text-right font-medium w-12">م</th>
                  <th className="py-3 px-2 text-right font-medium">الفريق</th>
                  <th className="py-3 px-2 text-center font-medium w-12">ل</th>
                  <th className="py-3 px-2 text-center font-medium w-12">ف</th>
                  <th className="py-3 px-2 text-center font-medium w-12">ت</th>
                  <th className="py-3 px-2 text-center font-medium w-12">خ</th>
                  <th className="py-3 px-2 text-center font-medium w-14">له</th>
                  <th className="py-3 px-2 text-center font-medium w-14">عليه</th>
                  <th className="py-3 px-2 text-center font-medium w-16">+/-</th>
                  <th className="py-3 px-2 text-center font-medium w-16">نقاط</th>
                  <th className="py-3 pl-5 pr-2 text-center font-medium w-36">آخر 5 مباريات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {rows.map((row) => {
                  const team = allTeams[row.teamId];
                  if (!team) return null;
                  const gd = row.goalsFor - row.goalsAgainst;
                  const isFav = favoriteTeams.includes(team.id);
                  return (
                    <tr
                      key={row.teamId}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors"
                    >
                      <td className="py-3.5 pr-5 pl-2 font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1.5">
                          {row.zone === 'champions' ? (
                            <span className="w-1.5 h-1.5 rounded-full bg-[#0B6B43]" />
                          ) : row.zone === 'continental' ? (
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-600" />
                          ) : (
                            <span className="w-1.5 h-1.5" />
                          )}
                          {row.rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ClubCrest team={team} size={26} />
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 dark:text-white truncate">
                                {team.name}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {team.coach}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(team.id)}
                            aria-label={isFav ? `إزالة ${team.name} من المفضلة` : `إضافة ${team.name} للمفضلة`}
                            className="p-2 text-slate-300 dark:text-slate-600 hover:text-amber-500 cursor-pointer shrink-0"
                          >
                            <Star className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-2 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300">{row.played}</td>
                      <td className="py-3.5 px-2 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300">{row.won}</td>
                      <td className="py-3.5 px-2 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300">{row.drawn}</td>
                      <td className="py-3.5 px-2 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300">{row.lost}</td>
                      <td className="py-3.5 px-2 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300">{row.goalsFor}</td>
                      <td className="py-3.5 px-2 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300">{row.goalsAgainst}</td>
                      <td className="py-3.5 px-2 text-center font-mono tabular-nums font-medium text-slate-800 dark:text-slate-200">
                        <span className="score-ltr">{gd > 0 ? `+${gd}` : gd}</span>
                      </td>
                      <td className="py-3.5 px-2 text-center font-mono tabular-nums text-base font-bold text-slate-950 dark:text-white">
                        {row.points}
                      </td>
                      <td className="py-3.5 pl-5 pr-2">
                        <div className="flex items-center justify-center gap-1">
                          {row.form.map((res, i) => (
                            <span
                              key={i}
                              className={`w-5 h-5 rounded-sm text-[10px] font-bold flex items-center justify-center ${FORM_STYLE[res]}`}
                            >
                              {FORM_LABEL[res]}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-5 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0B6B43]" aria-hidden="true" />
              <span>مقاعد التأهل القاري المباشر</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-sky-600" aria-hidden="true" />
              <span>مقعد التصفيات القارية</span>
            </div>
            <div className="flex items-center gap-2 mr-auto">
              <span>ف: فوز · ت: تعادل · خ: خسارة</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
