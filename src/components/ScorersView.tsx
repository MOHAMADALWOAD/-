import React, { useMemo, useState } from 'react';
import type { League, LeagueId, PlayerStatEntry, Team } from '../types/football';
import { ClubCrest } from './ClubCrest';

type MetricMode = 'goals' | 'assists' | 'cleanSheets';

interface ScorersViewProps {
  allLeagues?: League[];
  allTeams?: Record<string, Team>;
  allPlayers?: PlayerStatEntry[];
}

export const ScorersView: React.FC<ScorersViewProps> = ({
  allLeagues = [],
  allTeams = {},
  allPlayers = [],
}) => {
  const [metric, setMetric] = useState<MetricMode>('goals');
  const [leagueFilter, setLeagueFilter] = useState<'all' | LeagueId>('all');

  const sortedPlayers = useMemo(() => {
    const filtered = allPlayers.filter((p) => {
      if (leagueFilter !== 'all' && p.leagueId !== leagueFilter) return false;
      if (metric === 'cleanSheets') return p.cleanSheets > 0;
      if (metric === 'goals') return p.goals > 0;
      return p.assists > 0;
    });
    return filtered.sort((a, b) => b[metric] - a[metric]);
  }, [allPlayers, metric, leagueFilter]);

  const metricLabel =
    metric === 'goals' ? 'الأهداف' : metric === 'assists' ? 'التمريرات الحاسمة' : 'الشباك النظيفة';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            الهدافون والإحصائيات الفردية
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            ترتيب الهدافين وصناع اللعب والحراس وفق آخر الإحصائيات
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-[#141B22] rounded-xl">
            {(
              [
                { id: 'goals', label: 'الهدافون' },
                { id: 'assists', label: 'صناع اللعب' },
                { id: 'cleanSheets', label: 'الشباك النظيفة' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMetric(tab.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  metric === tab.id
                    ? 'bg-white dark:bg-[#1E293B] text-slate-950 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {allLeagues.length > 1 && (
            <select
              value={leagueFilter}
              onChange={(e) => setLeagueFilter(e.target.value as 'all' | LeagueId)}
              aria-label="تصفية حسب الدوري"
              className="h-10 px-3 rounded-xl bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0B6B43]/40 cursor-pointer"
            >
              <option value="all">جميع الدوريات</option>
              {allLeagues.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {sortedPlayers.length === 0 ? (
          <div className="p-10 text-center space-y-3 text-sm text-slate-500 dark:text-slate-400">
            <p>
              {allPlayers.length === 0
                ? 'لا توجد إحصائيات لاعبين متاحة حاليًا.'
                : 'لا توجد بيانات مسجلة لهذا الفلتر حاليًا.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50/80 dark:bg-[#10161C] border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 pr-5 pl-2 text-right font-medium w-12">الترتيب</th>
                  <th className="py-3 px-2 text-right font-medium">اللاعب</th>
                  <th className="py-3 px-2 text-right font-medium">البطولة</th>
                  <th className="py-3 px-2 text-center font-medium w-20">المباريات</th>
                  {metric === 'goals' && (
                    <>
                      <th className="py-3 px-2 text-center font-medium w-20">ركلات جزاء</th>
                      <th className="py-3 px-2 text-center font-medium w-24">دقيقة/هدف</th>
                    </>
                  )}
                  <th className="py-3 pl-5 pr-2 text-left font-medium w-24">{metricLabel}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {sortedPlayers.map((player, idx) => {
                  const team = allTeams[player.teamId];
                  const league = allLeagues.find((l) => l.id === player.leagueId);
                  return (
                    <tr
                      key={player.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors"
                    >
                      <td className="py-3.5 pr-5 pl-2 font-mono tabular-nums font-bold text-slate-500 dark:text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-2">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 font-mono tabular-nums text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                            {player.shirtNumber}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-white truncate">
                              {player.name}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                              {team && <ClubCrest team={team} size={14} />}
                              <span>{team?.name ?? player.teamId}</span>
                              <span aria-hidden="true">·</span>
                              <span>{player.position}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-2 text-xs text-slate-600 dark:text-slate-400">
                        {league?.shortName ?? player.leagueId}
                      </td>
                      <td className="py-3.5 px-2 text-center font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {player.matches}
                      </td>
                      {metric === 'goals' && (
                        <>
                          <td className="py-3.5 px-2 text-center font-mono tabular-nums text-slate-600 dark:text-slate-400">
                            {player.penalties}
                          </td>
                          <td className="py-3.5 px-2 text-center font-mono tabular-nums text-slate-600 dark:text-slate-400">
                            {player.minutesPerGoal}&apos;
                          </td>
                        </>
                      )}
                      <td className="py-3.5 pl-5 pr-2 text-left font-mono tabular-nums text-lg font-bold text-[#0B6B43] dark:text-emerald-400">
                        {player[metric]}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
