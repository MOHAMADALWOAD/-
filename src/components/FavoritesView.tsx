import React from 'react';
import { ChevronLeft, Download, Star } from 'lucide-react';
import type { League, Match, Team } from '../types/football';
import { ClubCrest } from './ClubCrest';
import { PWAInstallButton } from './PWAInstallBanner';

interface FavoritesViewProps {
  allLeagues?: League[];
  allTeams?: Record<string, Team>;
  favoriteTeams: string[];
  onToggleFavorite: (teamId: string) => void;
  matches: Match[];
  onOpenMatch: (matchId: string) => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  allLeagues = [],
  allTeams = {},
  favoriteTeams,
  onToggleFavorite,
  matches,
  onOpenMatch,
}) => {
  const followedMatches = matches.filter(
    (m) => favoriteTeams.includes(m.homeTeamId) || favoriteTeams.includes(m.awayTeamId)
  );
  const clubPickerIds = Object.keys(allTeams);

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
          الفرق المفضلة
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          تابع نتائج ومواعيد أنديتك المفضلة في مكان واحد — تُحفظ تفضيلاتك تلقائيًا على جهازك.
        </p>
      </div>

      {/* Followed Teams Matches */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          مباريات فرقك ({followedMatches.length})
        </h2>

        {favoriteTeams.length === 0 ? (
          <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-2">
            <p className="font-display text-base font-bold text-slate-900 dark:text-white">
              لم تقم بمتابعة أي فريق بعد
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              اختر أنديتك من القائمة بالأسفل لتظهر لك جميع مبارياتها هنا.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {followedMatches.map((match) => {
              const home = allTeams[match.homeTeamId];
              const away = allTeams[match.awayTeamId];
              const league = allLeagues.find((l) => l.id === match.leagueId);
              if (!home || !away) return null;
              return (
                <button
                  key={match.id}
                  type="button"
                  onClick={() => onOpenMatch(match.id)}
                  className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer text-right"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {league?.shortName} ·{' '}
                      {match.status === 'live'
                        ? `مباشر ${match.minute}'`
                        : match.status === 'finished'
                          ? 'انتهت'
                          : `تنطلق ${match.kickoff}`}
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-2">
                        <ClubCrest team={home} size={24} />
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {home.shortName}
                        </span>
                      </div>
                      <span
                        className={`score-ltr font-bold text-sm ${
                          match.status === 'live'
                            ? 'text-[#C81E1E] dark:text-red-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {match.status === 'upcoming'
                          ? 'ضد'
                          : `${match.homeScore} - ${match.awayScore}`}
                      </span>
                      <div className="flex items-center gap-2">
                        <ClubCrest team={away} size={24} />
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {away.shortName}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Quick Club Picker */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          اختر أنديتك المفضلة
        </h2>

        {clubPickerIds.length === 0 ? (
          <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            لا توجد فرق متاحة حاليًا.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {clubPickerIds.map((teamId) => {
              const team = allTeams[teamId];
              if (!team) return null;
              const isFav = favoriteTeams.includes(team.id);
              return (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => onToggleFavorite(team.id)}
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-right transition-all cursor-pointer min-h-[60px] ${
                    isFav
                      ? 'bg-[#0B6B43]/5 dark:bg-emerald-500/10 border-[#0B6B43] dark:border-emerald-500'
                      : 'bg-white dark:bg-[#141B22] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ClubCrest team={team} size={30} />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {team.shortName}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {team.country}
                      </div>
                    </div>
                  </div>
                  <Star
                    className={`w-4 h-4 shrink-0 ${
                      isFav ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Install & Editions Section */}
      <section className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            تثبيت التطبيق على الهاتف
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ثبّت تطبيق أم القرى كورة على هاتفك لمتابعة النتائج والمباريات مباشرة في أي وقت.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <PWAInstallButton editionLabel="أم القرى كورة" />
          <a
            href="/ummalqura-koora-user.html"
            download="ummalqura-koora-user.html"
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1318] text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#0B6B43] dark:text-emerald-400 shrink-0" />
            <span>تحميل ملف HTML للمستخدم</span>
          </a>
        </div>
      </section>
    </div>
  );
};
