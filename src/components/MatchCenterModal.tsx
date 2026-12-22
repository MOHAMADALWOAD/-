import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  CircleDot,
  Square,
  Star,
  X,
} from 'lucide-react';
import type { League, Match, Team } from '../types/football';
import { ClubCrest } from './ClubCrest';
import { TacticalPitch } from './TacticalPitch';

interface MatchCenterModalProps {
  match: Match | null;
  allLeagues?: League[];
  allTeams?: Record<string, Team>;
  onClose: () => void;
  favoriteTeams: string[];
  onToggleFavorite: (teamId: string) => void;
  prediction?: 'home' | 'draw' | 'away';
  onSavePrediction: (matchId: string, choice: 'home' | 'draw' | 'away') => void;
}

type TabKey = 'summary' | 'stats' | 'lineups' | 'h2h';

export const MatchCenterModal: React.FC<MatchCenterModalProps> = ({
  match,
  allLeagues = [],
  allTeams = {},
  onClose,
  favoriteTeams,
  onToggleFavorite,
  prediction,
  onSavePrediction,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('summary');

  useEffect(() => {
    if (!match) return;
    setActiveTab(match.events.length > 0 ? 'summary' : 'lineups');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [match, onClose]);

  if (!match) return null;

  const home = allTeams[match.homeTeamId];
  const away = allTeams[match.awayTeamId];
  const league = allLeagues.find((l) => l.id === match.leagueId);
  if (!home || !away) return null;

  const isHomeFav = favoriteTeams.includes(home.id);
  const isAwayFav = favoriteTeams.includes(away.id);

  // Fan poll distribution shifts gently when user votes
  const baseHome = 48;
  const baseDraw = 21;
  const baseAway = 31;
  const voteHome = baseHome + (prediction === 'home' ? 2 : 0);
  const voteDraw = baseDraw + (prediction === 'draw' ? 2 : 0);
  const voteAway = 100 - voteHome - voteDraw;

  const renderEventIcon = (type: Match['events'][number]['type']) => {
    switch (type) {
      case 'goal':
        return <CircleDot className="w-4 h-4 text-[#0B6B43] dark:text-emerald-400 shrink-0" />;
      case 'yellow':
        return <Square className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" />;
      case 'red':
        return <Square className="w-3.5 h-3.5 fill-red-600 text-red-700 shrink-0" />;
      case 'sub':
        return <ArrowLeftRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />;
      default:
        return <CircleDot className="w-4 h-4 text-slate-400 shrink-0" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`مركز مباراة ${home.name} ضد ${away.name}`}
    >
      <div
        className="w-full sm:max-w-3xl max-h-[92vh] flex flex-col bg-white dark:bg-[#141B22] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Header Scoreboard */}
        <div className="px-5 sm:px-7 pt-4 sm:pt-6 pb-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#10161C]">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
              {league?.name} · {match.round} · {match.venue}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق نافذة المباراة"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
            {/* Home */}
            <div className="flex flex-col items-center text-center gap-2">
              <ClubCrest team={home} size={48} />
              <div className="font-display text-sm sm:text-lg font-bold text-slate-900 dark:text-white">
                {home.name}
              </div>
              <button
                type="button"
                onClick={() => onToggleFavorite(home.id)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-amber-500 transition-colors cursor-pointer"
              >
                <Star className={`w-3.5 h-3.5 ${isHomeFav ? 'fill-amber-400 text-amber-400' : ''}`} />
                <span>{isHomeFav ? 'مفضل' : 'متابعة'}</span>
              </button>
            </div>

            {/* Score & Status */}
            <div className="flex flex-col items-center justify-center px-2">
              {match.status === 'upcoming' ? (
                <>
                  <div className="score-ltr text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                    {match.kickoff}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    لم تبدأ بعد
                  </div>
                </>
              ) : (
                <>
                  <div className="score-ltr text-3xl sm:text-5xl font-bold tracking-tight text-slate-950 dark:text-white leading-none">
                    {match.homeScore} - {match.awayScore}
                  </div>
                  <div
                    className={`mt-2 text-xs font-semibold ${
                      match.status === 'live'
                        ? 'text-[#C81E1E] dark:text-red-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {match.status === 'live' ? `مباشر · ${match.minute}'` : 'نهاية المباراة'}
                  </div>
                </>
              )}
            </div>

            {/* Away */}
            <div className="flex flex-col items-center text-center gap-2">
              <ClubCrest team={away} size={48} />
              <div className="font-display text-sm sm:text-lg font-bold text-slate-900 dark:text-white">
                {away.name}
              </div>
              <button
                type="button"
                onClick={() => onToggleFavorite(away.id)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-amber-500 transition-colors cursor-pointer"
              >
                <Star className={`w-3.5 h-3.5 ${isAwayFav ? 'fill-amber-400 text-amber-400' : ''}`} />
                <span>{isAwayFav ? 'مفضل' : 'متابعة'}</span>
              </button>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-800/80 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>الحكم: {match.referee}</span>
            <span aria-hidden="true">·</span>
            <span>القناة: {match.broadcast}</span>
            {match.attendance ? (
              <>
                <span aria-hidden="true">·</span>
                <span>الحضور: <span className="score-ltr">{match.attendance}</span></span>
              </>
            ) : null}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 sm:px-7 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141B22]">
          <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'summary', label: 'ملخص الأحداث' },
                { id: 'stats', label: 'الإحصائيات' },
                { id: 'lineups', label: 'التشكيلة' },
                { id: 'h2h', label: 'المواجهات والتوقعات' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-3.5 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'font-semibold text-slate-950 dark:text-white'
                    : 'font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0B6B43] dark:bg-emerald-400"
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {activeTab === 'summary' && (
            <div className="space-y-4">
              {match.events.length === 0 ? (
                <div className="text-center py-10 space-y-2">
                  <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                    لا توجد أحداث مسجلة بعد
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    يمكنك الاطلاع على التشكيلة المتوقعة أو المشاركة في توقع النتيجة.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {match.events.map((ev) => {
                    const isHome = ev.teamSide === 'home';
                    return (
                      <div
                        key={ev.id}
                        className="py-3 grid grid-cols-[1fr_52px_1fr] items-center gap-3"
                      >
                        <div className={`flex items-center justify-end gap-2 text-right ${isHome ? '' : 'opacity-0 pointer-events-none'}`}>
                          <div>
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                              {ev.player}
                            </div>
                            {ev.detail && (
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {ev.detail}
                              </div>
                            )}
                          </div>
                          {renderEventIcon(ev.type)}
                        </div>

                        <div className="flex justify-center">
                          <span className="score-ltr text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                            {ev.minute}&apos;
                          </span>
                        </div>

                        <div className={`flex items-center justify-start gap-2 text-left ${!isHome ? '' : 'opacity-0 pointer-events-none'}`}>
                          {renderEventIcon(ev.type)}
                          <div className="text-right">
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                              {ev.player}
                            </div>
                            {ev.detail && (
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {ev.detail}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="space-y-5">
              {match.stats.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-500 dark:text-slate-400">
                  تظهر الإحصائيات التفصيلية فور انطلاق المباراة.
                </div>
              ) : (
                match.stats.map((stat) => {
                  const total = Math.max(stat.home + stat.away, 0.001);
                  const homePct = (stat.home / total) * 100;
                  const homeLabel = stat.isPercentage
                    ? `${stat.home}%`
                    : stat.isDecimal
                      ? stat.home.toFixed(1)
                      : String(stat.home);
                  const awayLabel = stat.isPercentage
                    ? `${stat.away}%`
                    : stat.isDecimal
                      ? stat.away.toFixed(1)
                      : String(stat.away);

                  return (
                    <div key={stat.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span
                          className={`score-ltr font-bold ${
                            stat.home >= stat.away
                              ? 'text-slate-950 dark:text-white'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {homeLabel}
                        </span>
                        <span className="font-medium text-slate-600 dark:text-slate-300">
                          {stat.label}
                        </span>
                        <span
                          className={`score-ltr font-bold ${
                            stat.away >= stat.home
                              ? 'text-slate-950 dark:text-white'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {awayLabel}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800 gap-0.5">
                        <div
                          className="h-full bg-[#0B6B43] dark:bg-emerald-500 transition-all duration-300"
                          style={{ width: `${homePct}%` }}
                        />
                        <div
                          className="h-full bg-slate-400 dark:bg-slate-600 transition-all duration-300"
                          style={{ width: `${100 - homePct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === 'lineups' && (
            <TacticalPitch
              homeTeam={home}
              awayTeam={away}
              homeFormation={match.homeFormation}
              awayFormation={match.awayFormation}
              homeLineup={match.homeLineup}
              awayLineup={match.awayLineup}
            />
          )}

          {activeTab === 'h2h' && (
            <div className="space-y-6">
              {/* Interactive Fan Poll */}
              <div className="rounded-xl bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    توقع نتيجة المباراة
                  </h3>
                  {prediction && (
                    <span className="text-xs text-[#0B6B43] dark:text-emerald-400 font-medium">
                      تم حفظ تصويتك
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'home', label: `فوز ${home.shortName}`, pct: voteHome },
                      { id: 'draw', label: 'تعادل', pct: voteDraw },
                      { id: 'away', label: `فوز ${away.shortName}`, pct: voteAway },
                    ] as const
                  ).map((opt) => {
                    const selected = prediction === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSavePrediction(match.id, opt.id)}
                        className={`p-3 rounded-xl border text-center transition-all cursor-pointer min-h-[60px] ${
                          selected
                            ? 'bg-[#0B6B43] text-white border-[#0B6B43]'
                            : 'bg-white dark:bg-[#141B22] text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-[#0B6B43]'
                        }`}
                      >
                        <div className="text-xs font-semibold truncate">{opt.label}</div>
                        <div
                          className={`score-ltr text-sm font-bold mt-1 ${
                            selected ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {opt.pct}%
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recent H2H */}
              <div className="space-y-3">
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  آخر المواجهات المباشرة
                </h3>
                {match.h2h.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    لا توجد مواجهات مسجلة حديثًا بين الفريقين في هذه البطولة.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    {match.h2h.map((item, idx) => (
                      <div
                        key={idx}
                        className="px-4 py-3 flex items-center justify-between gap-3 bg-white dark:bg-[#141B22]"
                      >
                        <div className="text-xs text-slate-500 dark:text-slate-400 w-24 shrink-0">
                          <div>{item.date}</div>
                          <div className="truncate">{item.competition}</div>
                        </div>
                        <div className="flex-1 flex items-center justify-center gap-3 text-sm">
                          <span className="font-medium text-slate-900 dark:text-white text-left flex-1 truncate">
                            {item.homeName}
                          </span>
                          <span className="score-ltr font-bold text-slate-950 dark:text-white bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-md">
                            {item.homeScore} - {item.awayScore}
                          </span>
                          <span className="font-medium text-slate-900 dark:text-white text-right flex-1 truncate">
                            {item.awayName}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
