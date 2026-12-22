import React, { useState } from 'react';
import type { LineupPlayer, Team } from '../types/football';
import { ClubCrest } from './ClubCrest';

interface TacticalPitchProps {
  homeTeam: Team;
  awayTeam: Team;
  homeFormation: string;
  awayFormation: string;
  homeLineup: LineupPlayer[];
  awayLineup: LineupPlayer[];
}

export const TacticalPitch: React.FC<TacticalPitchProps> = ({
  homeTeam,
  awayTeam,
  homeFormation,
  awayFormation,
  homeLineup,
  awayLineup,
}) => {
  const [selectedSide, setSelectedSide] = useState<'both' | 'home' | 'away'>('both');
  const [activePlayer, setActivePlayer] = useState<{
    player: LineupPlayer;
    team: Team;
  } | null>(
    homeLineup[9]
      ? { player: homeLineup[9], team: homeTeam }
      : null
  );

  const renderPlayerDot = (
    player: LineupPlayer,
    team: Team,
    side: 'home' | 'away'
  ) => {
    const isSingleMode = selectedSide !== 'both';
    // In 'both' mode: home sits on bottom half (y: 94..54), away sits on top half (y: 6..46)
    const topPct = isSingleMode
      ? side === 'home'
        ? 92 - player.y * 0.82
        : 8 + player.y * 0.82
      : side === 'home'
        ? 95 - player.y * 0.44
        : 5 + player.y * 0.44;
    const leftPct = side === 'home' ? player.x : 100 - player.x;
    const isSelected = activePlayer?.player.id === player.id && activePlayer?.team.id === team.id;

    const dotBg = side === 'home' ? '#FFFFFF' : '#0F172A';
    const dotText = side === 'home' ? '#0F172A' : '#FFFFFF';
    const dotRing = isSelected ? '#FACC15' : side === 'home' ? team.primaryColor : team.secondaryColor;

    return (
      <button
        key={`${side}-${player.id}`}
        type="button"
        onClick={() => setActivePlayer({ player, team })}
        style={{ top: `${topPct}%`, left: `${leftPct}%` }}
        className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 group cursor-pointer focus-visible:outline-none z-10"
      >
        <span
          style={{
            backgroundColor: dotBg,
            color: dotText,
            borderColor: dotRing,
          }}
          className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 flex items-center justify-center text-xs font-mono font-bold shadow-md transition-transform ${
            isSelected ? 'scale-115 ring-2 ring-yellow-300/70' : 'group-hover:scale-110'
          }`}
        >
          {player.number}
          {player.goals ? (
            <span
              className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-bold flex items-center justify-center"
              title={`${player.goals} هدف`}
            >
              {player.goals}
            </span>
          ) : null}
          {player.yellow ? (
            <span
              className="absolute -bottom-0.5 -left-0.5 w-2 h-2.5 rounded-[1px] bg-amber-400 border border-slate-900/40"
              title="بطاقة صفراء"
            />
          ) : null}
        </span>
        <span className="max-w-[74px] truncate text-[10px] sm:text-[11px] font-medium text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] bg-black/35 px-1.5 py-0.5 rounded-sm leading-none">
          {player.name}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Formation & View Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-1.5">
            <ClubCrest team={homeTeam} size={20} />
            <span className="font-semibold text-slate-900 dark:text-white">{homeTeam.shortName}</span>
            <span className="font-mono tabular-nums text-slate-500">{homeFormation}</span>
          </div>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
          <div className="flex items-center gap-1.5">
            <ClubCrest team={awayTeam} size={20} />
            <span className="font-semibold text-slate-900 dark:text-white">{awayTeam.shortName}</span>
            <span className="font-mono tabular-nums text-slate-500">{awayFormation}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {(
            [
              { id: 'both', label: 'الملعب كامل' },
              { id: 'home', label: homeTeam.shortName },
              { id: 'away', label: awayTeam.shortName },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedSide(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                selectedSide === opt.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Football Pitch SVG + Positioned Players */}
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-emerald-900/40 pitch-surface select-none ${
          selectedSide === 'both' ? 'h-[480px] sm:h-[540px]' : 'h-[360px] sm:h-[400px]'
        }`}
      >
        {/* Crisp white pitch markings */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 140"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="94" height="134" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
          {/* Halfway line */}
          <line x1="3" y1="70" x2="97" y2="70" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
          {/* Center circle */}
          <circle cx="50" cy="70" r="12" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
          <circle cx="50" cy="70" r="0.9" fill="rgba(255,255,255,0.65)" />
          {/* Top penalty box */}
          <rect x="24" y="3" width="52" height="18" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
          <rect x="36" y="3" width="28" height="7" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
          <path d="M 40 21 A 10 10 0 0 0 60 21" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
          {/* Bottom penalty box */}
          <rect x="24" y="119" width="52" height="18" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
          <rect x="36" y="130" width="28" height="7" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
          <path d="M 40 119 A 10 10 0 0 1 60 119" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.6" />
        </svg>

        {/* Subtle team labels on field edges */}
        {(selectedSide === 'both' || selectedSide === 'away') && (
          <div className="absolute top-2.5 right-4 text-[11px] font-semibold text-white/80 pointer-events-none">
            {awayTeam.shortName}
          </div>
        )}
        {(selectedSide === 'both' || selectedSide === 'home') && (
          <div className="absolute bottom-2.5 right-4 text-[11px] font-semibold text-white/80 pointer-events-none">
            {homeTeam.shortName}
          </div>
        )}

        {(selectedSide === 'both' || selectedSide === 'away') &&
          awayLineup.map((p) => renderPlayerDot(p, awayTeam, 'away'))}
        {(selectedSide === 'both' || selectedSide === 'home') &&
          homeLineup.map((p) => renderPlayerDot(p, homeTeam, 'home'))}
      </div>

      {/* Selected Player Readout */}
      {activePlayer && (
        <div className="flex items-center justify-between gap-4 py-3 px-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-mono text-sm font-bold flex items-center justify-center shrink-0">
              {activePlayer.player.number}
            </span>
            <div className="min-w-0">
              <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                {activePlayer.player.name}
                {activePlayer.player.isCaptain ? ' (القائد)' : ''}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {activePlayer.team.name} · {activePlayer.player.role}
                {activePlayer.player.goals ? ` · ${activePlayer.player.goals} هدف` : ''}
                {activePlayer.player.yellow ? ' · بطاقة صفراء' : ''}
              </div>
            </div>
          </div>
          <div className="text-left shrink-0">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">تقييم المباراة</div>
            <div className="font-mono tabular-nums text-lg font-bold text-[#0B6B43] dark:text-emerald-400">
              {activePlayer.player.rating.toFixed(1)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
