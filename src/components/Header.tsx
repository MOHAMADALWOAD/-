import React from 'react';
import {
  CalendarDays,
  Newspaper,
  RefreshCw,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import type { NavSection } from '../types/football';

interface HeaderProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  liveCount: number;
  favoriteCount: number;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'matches', label: 'المباريات', icon: CalendarDays },
  { id: 'standings', label: 'الدوريات', icon: Trophy },
  { id: 'scorers', label: 'الهدافون', icon: Users },
  { id: 'news', label: 'الأخبار', icon: Newspaper },
  { id: 'favorites', label: 'المفضلة', icon: Star },
];

export const Header: React.FC<HeaderProps> = ({
  activeNav,
  onSelectNav,
  onRefresh,
  isRefreshing,
  liveCount,
  favoriteCount,
}) => {
  return (
    <>
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-white/95 dark:bg-[#11171D]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectNav('matches')}
            className="font-display text-xl md:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6B43] rounded-md cursor-pointer"
          >
            أم القرى كورة
          </button>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6B43] rounded-sm ${
                    isActive
                      ? 'text-slate-950 dark:text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {item.id === 'favorites' && favoriteCount > 0 ? (
                    <span className="tabular-nums text-xs text-slate-400 dark:text-slate-500 mr-1">
                      ({favoriteCount})
                    </span>
                  ) : null}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#0B6B43] dark:bg-emerald-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#0B6B43] hover:bg-[#095636] active:scale-[0.98] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0B6B43]"
              title={liveCount > 0 ? `تحديث ${liveCount} مباريات مباشرة` : 'تحديث النتائج'}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>تحديث النتائج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar (64px + 56px top bar = 120px total, < 15% on 844px mobile) */}
      <nav
        aria-label="التنقل السريع"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 dark:bg-[#11171D]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800"
      >
        <div className="grid grid-cols-5 h-full">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#0B6B43] dark:text-emerald-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
