import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  Moon,
  Search,
  Star,
  Sun,
  X,
} from 'lucide-react';
import {
  DATE_OPTIONS,
  MEDIA_ASSETS,
} from '../data/footballData';
import type { League, LeagueId, Match, MatchStatus, NavSection, NewsArticle, PlayerStatEntry, Team } from '../types/football';
import { computeStandingsFromMatches } from '../utils/standings';
import { ClubCrest } from './ClubCrest';

interface MatchesViewProps {
  matches: Match[];
  allLeagues?: League[];
  allTeams?: Record<string, Team>;
  allPlayers?: PlayerStatEntry[];
  articles?: NewsArticle[];
  selectedDate: -1 | 0 | 1 | 2;
  onSelectDate: (offset: -1 | 0 | 1 | 2) => void;
  favoriteTeams: string[];
  onToggleFavorite: (teamId: string) => void;
  onOpenMatch: (matchId: string) => void;
  onNavigate: (nav: NavSection) => void;
  onOpenArticle: (articleId: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  lastUpdatedText: string;
}

export const MatchesView: React.FC<MatchesViewProps> = ({
  matches,
  allLeagues = [],
  allTeams = {},
  allPlayers = [],
  articles = [],
  selectedDate,
  onSelectDate,
  favoriteTeams,
  onToggleFavorite,
  onOpenMatch,
  onNavigate,
  onOpenArticle,
  isDark,
  onToggleTheme,
  lastUpdatedText,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MatchStatus>('all');
  const [leagueFilter, setLeagueFilter] = useState<'all' | LeagueId>('all');
  const [sidebarLeague, setSidebarLeague] = useState<LeagueId>(allLeagues[0]?.id ?? '');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    if (allLeagues.length === 0) {
      setSidebarLeague('');
      setLeagueFilter('all');
      return;
    }
    if (!allLeagues.some((l) => l.id === sidebarLeague)) {
      setSidebarLeague(allLeagues[0].id);
    }
    if (leagueFilter !== 'all' && !allLeagues.some((l) => l.id === leagueFilter)) {
      setLeagueFilter('all');
    }
  }, [allLeagues, sidebarLeague, leagueFilter]);

  const sidebarRows = useMemo(() => {
    if (!sidebarLeague) return [];
    const lgTeams = Object.values(allTeams).filter((t) => t.leagueId === sidebarLeague);
    const lgMatches = matches.filter((m) => m.leagueId === sidebarLeague);
    return computeStandingsFromMatches(lgTeams, lgMatches).slice(0, 5);
  }, [allTeams, matches, sidebarLeague]);

  const featuredMatch = useMemo(() => {
    return (
      matches.find((m) => m.isFeatured && m.dateOffset === 0) ||
      matches.find((m) => m.status === 'live') ||
      matches[0]
    );
  }, [matches]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((match) => {
      if (match.dateOffset !== selectedDate) return false;
      if (statusFilter !== 'all' && match.status !== statusFilter) return false;
      if (leagueFilter !== 'all' && match.leagueId !== leagueFilter) return false;
      if (q) {
        const home = allTeams[match.homeTeamId];
        const away = allTeams[match.awayTeamId];
        const league = allLeagues.find((l) => l.id === match.leagueId);
        const hay = `${home?.name ?? ''} ${away?.name ?? ''} ${league?.name ?? ''} ${match.venue}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matches, allTeams, allLeagues, selectedDate, statusFilter, leagueFilter, searchQuery]);

  const groupedByLeague = useMemo(() => {
    const map = new Map<LeagueId, Match[]>();
    filteredMatches.forEach((m) => {
      const list = map.get(m.leagueId) ?? [];
      list.push(m);
      map.set(m.leagueId, list);
    });
    return allLeagues.filter((l) => map.has(l.id)).map((league) => ({
      league,
      items: map.get(league.id)!,
    }));
  }, [filteredMatches, allLeagues]);

  const liveTotalForDay = useMemo(
    () => matches.filter((m) => m.dateOffset === selectedDate && m.status === 'live').length,
    [matches, selectedDate]
  );

  const topScorersPreview = useMemo(
    () => [...allPlayers].sort((a, b) => b.goals - a.goals).slice(0, 4),
    [allPlayers]
  );

  const featuredHome = featuredMatch ? allTeams[featuredMatch.homeTeamId] : undefined;
  const featuredAway = featuredMatch ? allTeams[featuredMatch.awayTeamId] : undefined;
  const featuredLeague = featuredMatch
    ? allLeagues.find((l) => l.id === featuredMatch.leagueId)
    : undefined;

  const renderStatusLabel = (match: Match) => {
    if (match.status === 'live') {
      return (
        <div className="flex flex-col items-center justify-center leading-tight">
          <span className="text-[11px] font-semibold text-[#C81E1E] dark:text-red-400">
            مباشر
          </span>
          <span className="score-ltr text-xs font-semibold text-[#C81E1E] dark:text-red-400">
            {match.minute ?? 1}&apos;
          </span>
        </div>
      );
    }
    if (match.status === 'finished') {
      return (
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          انتهت
        </span>
      );
    }
    return (
      <span className="score-ltr text-xs font-semibold text-slate-700 dark:text-slate-300">
        {match.kickoff}
      </span>
    );
  };

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Featured Match Hero Banner OR Clean Custom League Welcome Banner */}
      {featuredMatch && featuredHome && featuredAway && featuredLeague ? (
        <section
          aria-label="المباراة الأبرز"
          className="relative overflow-hidden rounded-2xl bg-[#0D1318] text-white min-h-[240px] sm:min-h-[270px] flex items-end"
        >
          {!heroImgFailed ? (
            <img
              src={MEDIA_ASSETS.heroStadium}
              alt="استاد كرة قدم ممتلئ بالجماهير تحت الأضواء الكاشفة"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-left scale-[1.28] origin-left opacity-80"
            />
          ) : (
            <div className="absolute inset-0 pitch-surface opacity-70" />
          )}
          {/* Measured RTL contrast scrim */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-l from-[#0B1015]/95 via-[#0B1015]/78 to-[#0B1015]/30"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0B1015]/90 via-transparent to-[#0B1015]/25"
          />

          <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-4 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-200">
                <span className="font-semibold text-white">{featuredLeague.name}</span>
                <span aria-hidden="true">·</span>
                <span>{featuredMatch.round}</span>
                <span aria-hidden="true">·</span>
                <span>{featuredMatch.venue}</span>
                <span aria-hidden="true">·</span>
                <span>{featuredMatch.broadcast}</span>
              </div>

              {/* Matchup Display */}
              <div className="flex items-center gap-4 sm:gap-7">
                <div className="flex items-center gap-3">
                  <ClubCrest team={featuredHome} size={46} />
                  <div>
                    <div className="font-display text-lg sm:text-2xl font-bold leading-tight text-white">
                      {featuredHome.name}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">أرض الملعب</div>
                  </div>
                </div>

                <div className="flex flex-col items-center px-2 sm:px-4">
                  <div className="score-ltr text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-none">
                    {featuredMatch.homeScore} - {featuredMatch.awayScore}
                  </div>
                  <div className="mt-2 text-xs font-semibold text-red-400">
                    {featuredMatch.status === 'live'
                      ? `مباشر · الدقيقة ${featuredMatch.minute}'`
                      : featuredMatch.status === 'finished'
                        ? 'نتيجة نهائية'
                        : `تنطلق ${featuredMatch.kickoff}`}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <ClubCrest team={featuredAway} size={46} />
                  <div>
                    <div className="font-display text-lg sm:text-2xl font-bold leading-tight text-white">
                      {featuredAway.name}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">الضيف</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onOpenMatch(featuredMatch.id)}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-white text-slate-950 hover:bg-slate-100 active:scale-[0.98] text-sm font-semibold whitespace-nowrap transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <span>تفاصيل المباراة والتشكيلة</span>
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section
          aria-label="مرحبا في أم القرى كورة"
          className="relative overflow-hidden rounded-2xl bg-[#0D1318] text-white min-h-[220px] sm:min-h-[250px] flex items-end"
        >
          {!heroImgFailed ? (
            <img
              src={MEDIA_ASSETS.heroStadium}
              alt="ملعب كرة قدم ليلي"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-left scale-[1.28] origin-left opacity-75"
            />
          ) : (
            <div className="absolute inset-0 pitch-surface opacity-70" />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-l from-[#0B1015]/95 via-[#0B1015]/80 to-[#0B1015]/30"
          />
          <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div className="space-y-2 max-w-xl">
              <div className="text-xs font-semibold text-emerald-400">
                {allLeagues.length > 0 ? allLeagues[0].name : 'بطولتك الخاصة'}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                أم القرى كورة
              </h1>
              <p className="text-sm text-slate-200 leading-relaxed">
                تابع نتائج المباريات المباشرة وجداول الترتيب وقائمة الهدافين وآخر الأخبار لحظة بلحظة.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Main 12-col Desktop Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Primary Matches Column (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Date Selector Strip + Theme Switch */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {DATE_OPTIONS.map((opt) => {
                const isActive = selectedDate === opt.offset;
                return (
                  <button
                    key={opt.offset}
                    type="button"
                    onClick={() => onSelectDate(opt.offset)}
                    className={`flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-xl text-sm whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-semibold shadow-sm'
                        : 'bg-white dark:bg-[#141B22] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isActive ? 'text-slate-300 dark:text-slate-600' : 'text-slate-400'
                      }`}
                    >
                      {opt.dayNum}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>آخر تحديث {lastUpdatedText}</span>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Search & Segmented Status Filter Bar */}
          <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن فريق أو بطولة أو ملعب..."
                className="w-full h-10 pr-10 pl-9 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700/80 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B6B43]/40 focus:border-[#0B6B43]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0D1318] rounded-lg shrink-0">
                {(
                  [
                    { id: 'all', label: 'الكل' },
                    { id: 'live', label: liveTotalForDay > 0 ? `مباشر (${liveTotalForDay})` : 'مباشر' },
                    { id: 'upcoming', label: 'قادمة' },
                    { id: 'finished', label: 'انتهت' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      statusFilter === tab.id
                        ? 'bg-white dark:bg-[#1E293B] text-slate-950 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                value={leagueFilter}
                onChange={(e) => setLeagueFilter(e.target.value as 'all' | LeagueId)}
                aria-label="تصفية حسب البطولة"
                className="h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0B6B43]/40 cursor-pointer shrink-0"
              >
                <option value="all">كل البطولات</option>
                {allLeagues.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Matches List Grouped by League */}
          {groupedByLeague.length === 0 ? (
            <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
              <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {matches.length === 0
                  ? 'لا توجد مباريات متاحة حاليًا'
                  : 'لا توجد مباريات مطابقة للفلتر الحالي'}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {matches.length === 0
                  ? 'ستظهر هنا مواعيد ونتائج المباريات فور تحديثها.'
                  : 'جرّب تغيير التاريخ أو مسح البحث لعرض جميع المباريات المتاحة.'}
              </p>
              {matches.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                    setLeagueFilter('all');
                  }}
                  className="mt-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  إعادة ضبط الفلاتر
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {groupedByLeague.map(({ league, items }) => (
                <section
                  key={league.id}
                  className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
                >
                  <div className="px-4 sm:px-5 py-3 bg-slate-50/80 dark:bg-[#10161C] border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: league.accentColor }}
                        aria-hidden="true"
                      />
                      <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                        {league.name}
                      </h2>
                      <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                        · {league.region}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                      {items.length} {items.length === 1 ? 'مباراة' : 'مباريات'}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {items.map((match) => {
                      const home = allTeams[match.homeTeamId];
                      const away = allTeams[match.awayTeamId];
                      if (!home || !away) return null;
                      const isFav =
                        favoriteTeams.includes(home.id) || favoriteTeams.includes(away.id);
                      return (
                        <div
                          key={match.id}
                          className="group flex items-center hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => onOpenMatch(match.id)}
                            className="flex-1 min-w-0 px-3 sm:px-5 py-3.5 min-h-[64px] grid grid-cols-[54px_1fr_auto_1fr] sm:grid-cols-[68px_1fr_auto_1fr] items-center gap-2 sm:gap-4 text-right cursor-pointer"
                          >
                            {/* Status / Minute */}
                            <div className="flex items-center justify-center">
                              {renderStatusLabel(match)}
                            </div>

                            {/* Home Team */}
                            <div className="flex items-center justify-end gap-2 sm:gap-3 min-w-0">
                              <span
                                className={`text-sm font-medium truncate ${
                                  match.status === 'finished' && match.homeScore > match.awayScore
                                    ? 'font-bold text-slate-950 dark:text-white'
                                    : 'text-slate-800 dark:text-slate-100'
                                }`}
                              >
                                {home.shortName}
                              </span>
                              <ClubCrest team={home} size={28} />
                            </div>

                            {/* Score or Dash */}
                            <div className="w-[54px] sm:w-[68px] text-center">
                              {match.status === 'upcoming' ? (
                                <span className="text-xs font-medium text-slate-400">ضد</span>
                              ) : (
                                <span
                                  className={`score-ltr text-base sm:text-lg font-bold ${
                                    match.status === 'live'
                                      ? 'text-[#C81E1E] dark:text-red-400'
                                      : 'text-slate-950 dark:text-white'
                                  }`}
                                >
                                  {match.homeScore} - {match.awayScore}
                                </span>
                              )}
                            </div>

                            {/* Away Team */}
                            <div className="flex items-center justify-start gap-2 sm:gap-3 min-w-0">
                              <ClubCrest team={away} size={28} />
                              <span
                                className={`text-sm font-medium truncate ${
                                  match.status === 'finished' && match.awayScore > match.homeScore
                                    ? 'font-bold text-slate-950 dark:text-white'
                                    : 'text-slate-800 dark:text-slate-100'
                                }`}
                              >
                                {away.shortName}
                              </span>
                            </div>
                          </button>

                          {/* Favorite toggle (min 44px touch target) */}
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(home.id)}
                            aria-label={isFav ? `إزالة ${home.name} من المفضلة` : `إضافة ${home.name} إلى المفضلة`}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center pl-2 sm:pl-3 text-slate-300 dark:text-slate-600 hover:text-amber-500 transition-colors cursor-pointer shrink-0"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                isFav ? 'fill-amber-400 text-amber-400' : ''
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Secondary Sidebar (4 cols) */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Quick Standings Snapshot */}
          <section className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                صدارة الترتيب
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('standings')}
                className="text-xs font-semibold text-[#0B6B43] dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
              >
                الجدول الكامل
              </button>
            </div>

            {allLeagues.length > 1 && (
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0D1318] rounded-lg overflow-x-auto no-scrollbar">
                {allLeagues.map((lg) => (
                  <button
                    key={lg.id}
                    type="button"
                    onClick={() => setSidebarLeague(lg.id)}
                    className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      sidebarLeague === lg.id
                        ? 'bg-white dark:bg-[#1E293B] text-slate-950 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {lg.shortName || lg.name}
                  </button>
                ))}
              </div>
            )}

            {sidebarRows.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
                سيظهر جدول الترتيب هنا فور توفر الفرق والنتائج.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-[11px] font-medium text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                    <th className="py-2 text-right font-medium w-6">#</th>
                    <th className="py-2 text-right font-medium">الفريق</th>
                    <th className="py-2 text-center font-medium w-8">ل</th>
                    <th className="py-2 text-center font-medium w-10">فارق</th>
                    <th className="py-2 text-left font-medium w-10">نقاط</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {sidebarRows.map((row) => {
                    const team = allTeams[row.teamId];
                    if (!team) return null;
                    const gd = row.goalsFor - row.goalsAgainst;
                    return (
                      <tr key={row.teamId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="py-2.5 font-mono tabular-nums text-xs text-slate-500">
                          {row.rank}
                        </td>
                        <td className="py-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <ClubCrest team={team} size={22} />
                            <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                              {team.shortName}
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 text-center font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
                          {row.played}
                        </td>
                        <td className="py-2.5 text-center font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400">
                          <span className="score-ltr">{gd > 0 ? `+${gd}` : gd}</span>
                        </td>
                        <td className="py-2.5 text-left font-mono tabular-nums font-bold text-slate-950 dark:text-white">
                          {row.points}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>

          {/* Top Scorers Snapshot */}
          <section className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                سباق الهدافين
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('scorers')}
                className="text-xs font-semibold text-[#0B6B43] dark:text-emerald-400 hover:underline whitespace-nowrap cursor-pointer"
              >
                عرض الكل
              </button>
            </div>

            {topScorersPreview.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
                ستظهر قائمة الهدافين هنا فور توفر إحصائيات اللاعبين.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {topScorersPreview.map((p, idx) => {
                  const team = allTeams[p.teamId];
                  if (!team) return null;
                  return (
                    <div key={p.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono tabular-nums text-xs text-slate-400 w-4">
                          {idx + 1}
                        </span>
                        <ClubCrest team={team} size={24} />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {p.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {team.shortName} · {p.matches} مباراة
                          </div>
                        </div>
                      </div>
                      <div className="text-left shrink-0">
                        <span className="font-mono tabular-nums text-base font-bold text-slate-950 dark:text-white">
                          {p.goals}
                        </span>
                        <span className="text-[11px] text-slate-500 mr-1">هدف</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Editorial Headline Card */}
          {articles[0] && (
            <button
              type="button"
              onClick={() => onOpenArticle(articles[0].id)}
              className="w-full text-right group bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
            >
              {articles[0].imageUrl && (
                <div className="aspect-[16/9] w-full overflow-hidden bg-slate-900">
                  <img
                    src={articles[0].imageUrl}
                    alt={articles[0].imageAlt ?? articles[0].title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
              )}
              <div className="p-4 space-y-2">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {articles[0].categoryLabel} · {articles[0].readTime}
                </div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white leading-snug group-hover:text-[#0B6B43] dark:group-hover:text-emerald-400 transition-colors">
                  {articles[0].title}
                </h3>
              </div>
            </button>
          )}
        </aside>
      </div>
    </div>
  );
};
