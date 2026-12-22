import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import {
  adminCreateLeague,
  adminCreatePlayer,
  adminCreateTeam,
  adminDeleteLeague,
  adminDeletePlayer,
  adminDeleteTeam,
  adminUpdatePlayerStats,
} from '../services/firestoreSync';
import type { League, PlayerStatEntry, Team } from '../types/football';
import { ClubCrest } from './ClubCrest';

interface CatalogManagerProps {
  allLeagues: League[];
  allTeams: Record<string, Team>;
  customLeagues: League[];
  customTeams: Team[];
  customPlayers: PlayerStatEntry[];
  onNotify: (msg: string) => void;
  onFail: (err: unknown) => void;
  onGoToMatches?: (leagueId?: string) => void;
}

type CatalogTab = 'leagues' | 'teams' | 'players';

const COLOR_PRESETS = ['#0B6B43', '#1D4ED8', '#C81E1E', '#0F172A', '#D97706', '#6D28D9'];

export const CatalogManager: React.FC<CatalogManagerProps> = ({
  allLeagues,
  allTeams,
  customLeagues,
  customTeams,
  customPlayers,
  onNotify,
  onFail,
  onGoToMatches,
}) => {
  const [subTab, setSubTab] = useState<CatalogTab>('leagues');
  const [busy, setBusy] = useState(false);

  // League form
  const [lgName, setLgName] = useState('');
  const [lgShort, setLgShort] = useState('');
  const [lgRegion, setLgRegion] = useState('السعودية');
  const [lgSeason, setLgSeason] = useState('2026/27');
  const [lgColor, setLgColor] = useState('#0B6B43');

  // Team form
  const [tmName, setTmName] = useState('');
  const [tmShort, setTmShort] = useState('');
  const [tmLeagueId, setTmLeagueId] = useState(customLeagues[0]?.id ?? allLeagues[0]?.id ?? '');
  const [tmCountry, setTmCountry] = useState('السعودية');
  const [tmStadium, setTmStadium] = useState('');
  const [tmCoach, setTmCoach] = useState('');
  const [tmCode, setTmCode] = useState('UQK');
  const [tmPrimary, setTmPrimary] = useState('#0B6B43');
  const [tmSecondary, setTmSecondary] = useState('#FFFFFF');
  const [tmShape, setTmShape] = useState<Team['crestShape']>('shield');
  const [tmStripe, setTmStripe] = useState<Team['crestStripe']>('stripes');

  // Player form
  const teamValues = useMemo(() => Object.values(allTeams), [allTeams]);
  const [plLeagueFilter, setPlLeagueFilter] = useState<string>(customLeagues[0]?.id ?? 'all');
  const filteredTeamsForPlayer = useMemo(() => {
    if (plLeagueFilter === 'all') return teamValues;
    const subset = teamValues.filter((t) => t.leagueId === plLeagueFilter);
    return subset.length > 0 ? subset : teamValues;
  }, [teamValues, plLeagueFilter]);

  const [plName, setPlName] = useState('');
  const [plTeamId, setPlTeamId] = useState(filteredTeamsForPlayer[0]?.id ?? '');
  const [plNumber, setPlNumber] = useState(10);
  const [plPosition, setPlPosition] = useState('مهاجم');
  const [plMatches, setPlMatches] = useState(0);
  const [plGoals, setPlGoals] = useState(0);
  const [plAssists, setPlAssists] = useState(0);
  const [plPenalties, setPlPenalties] = useState(0);
  const [plCleanSheets, setPlCleanSheets] = useState(0);

  useEffect(() => {
    if (allLeagues.length > 0 && !allLeagues.some((l) => l.id === tmLeagueId)) {
      setTmLeagueId(allLeagues[0].id);
    }
  }, [allLeagues, tmLeagueId]);

  useEffect(() => {
    if (filteredTeamsForPlayer.length > 0 && !filteredTeamsForPlayer.some((t) => t.id === plTeamId)) {
      setPlTeamId(filteredTeamsForPlayer[0].id);
    }
  }, [filteredTeamsForPlayer, plTeamId]);

  const previewTeam: Team = {
    id: 'preview',
    name: tmName || 'فريق جديد',
    shortName: tmShort || tmName || 'جديد',
    leagueId: tmLeagueId,
    country: tmCountry,
    stadium: tmStadium,
    coach: tmCoach,
    primaryColor: tmPrimary,
    secondaryColor: tmSecondary,
    crestShape: tmShape,
    crestStripe: tmStripe,
    code: (tmCode || 'FC').toUpperCase().slice(0, 4),
  };

  const handleAddLeague = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lgName.trim().length < 2) return;
    setBusy(true);
    try {
      const createdId = await adminCreateLeague({
        name: lgName.trim(),
        shortName: (lgShort || lgName).trim(),
        region: lgRegion.trim() || 'عام',
        season: lgSeason.trim() || '2026/27',
        accentColor: lgColor,
      });
      setTmLeagueId(createdId);
      setPlLeagueFilter(createdId);
      setLgName('');
      setLgShort('');
      setSubTab('teams');
      onNotify('تم إنشاء الدوري بنجاح — انتقلنا بك الآن لإضافة فرق هذا الدوري.');
    } catch (err) {
      onFail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAddTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tmName.trim().length < 2) return;
    if (!tmLeagueId || !allLeagues.some((l) => l.id === tmLeagueId)) {
      onFail(new Error('أضف الدوري الخاص بك أولاً من الخطوة رقم 1.'));
      setSubTab('leagues');
      return;
    }
    setBusy(true);
    try {
      const createdId = await adminCreateTeam({
        name: tmName.trim(),
        shortName: (tmShort || tmName).trim(),
        leagueId: tmLeagueId,
        country: tmCountry.trim() || 'السعودية',
        stadium: tmStadium.trim() || 'الملعب الرئيسي',
        coach: tmCoach.trim() || 'غير محدد',
        primaryColor: tmPrimary,
        secondaryColor: tmSecondary,
        crestShape: tmShape,
        crestStripe: tmStripe,
        code: (tmCode || 'FC').trim().toUpperCase().slice(0, 4),
      });
      setPlLeagueFilter(tmLeagueId || 'all');
      setPlTeamId(createdId);
      setTmName('');
      setTmShort('');
      setTmStadium('');
      setTmCoach('');
      onNotify('تمت إضافة الفريق وشعاره. أضف بقية الفرق أو انتقل للخطوة التالية (اللاعبون).');
    } catch (err) {
      onFail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (plName.trim().length < 2) return;
    const effectiveTeamId = allTeams[plTeamId] ? plTeamId : filteredTeamsForPlayer[0]?.id ?? '';
    const selectedTeam = allTeams[effectiveTeamId];
    if (!selectedTeam) {
      onFail(new Error('اختر فريقًا صحيحًا أولاً.'));
      return;
    }
    setBusy(true);
    try {
      await adminCreatePlayer({
        name: plName.trim(),
        teamId: effectiveTeamId,
        leagueId: selectedTeam.leagueId,
        shirtNumber: plNumber,
        position: plPosition,
        matches: plMatches,
        goals: plGoals,
        assists: plAssists,
        penalties: plPenalties,
        cleanSheets: plCleanSheets,
        minutesPerGoal: plGoals > 0 && plMatches > 0 ? Math.round((plMatches * 90) / plGoals) : 0,
      });
      setPlName('');
      setPlGoals(0);
      setPlAssists(0);
      setPlPenalties(0);
      setPlCleanSheets(0);
      onNotify('تمت إضافة اللاعب وإحصائياته لقائمة الهدافين فورًا.');
    } catch (err) {
      onFail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleBumpPlayerStat = async (
    pl: PlayerStatEntry,
    field: 'matches' | 'goals' | 'assists'
  ) => {
    setBusy(true);
    try {
      await adminUpdatePlayerStats(pl, {
        [field]: pl[field] + 1,
      });
      onNotify(`تم تحديث إحصائيات ${pl.name}.`);
    } catch (err) {
      onFail(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
            إنشاء وإدارة الدوري الخاص بك
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            اتبع الخطوات بالترتيب: أضف الدوري ثم الفرق ثم اللاعبين ثم سجّل المباريات والنتائج ليُحسب الترتيب تلقائيًا.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-[#141B22] rounded-xl">
          {(
            [
              { id: 'leagues', label: `1. الدوري (${customLeagues.length})` },
              { id: 'teams', label: `2. الفرق (${customTeams.length})` },
              { id: 'players', label: `3. اللاعبون (${customPlayers.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                subTab === t.id
                  ? 'bg-white dark:bg-[#1E293B] text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
          {onGoToMatches && (
            <button
              type="button"
              onClick={() => onGoToMatches(tmLeagueId)}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer text-[#0B6B43] dark:text-emerald-400 hover:bg-white/60 dark:hover:bg-[#1E293B]/60 transition-colors"
            >
              <span>4. النتائج</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* LEAGUES TAB */}
      {subTab === 'leagues' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddLeague}
            className="lg:col-span-5 bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
          >
            <h2 className="font-display text-lg font-bold">إضافة دوري أو بطولة جديدة</h2>

            <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>اسم الدوري</span>
              <input
                value={lgName}
                onChange={(e) => setLgName(e.target.value)}
                placeholder="مثال: بطولة أم القرى الرمضانية"
                className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                required
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>الاسم المختصر</span>
                <input
                  value={lgShort}
                  onChange={(e) => setLgShort(e.target.value)}
                  placeholder="أم القرى"
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>الموسم</span>
                <input
                  value={lgSeason}
                  onChange={(e) => setLgSeason(e.target.value)}
                  placeholder="2026/27"
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </label>
            </div>

            <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>الدولة أو المنطقة</span>
              <input
                value={lgRegion}
                onChange={(e) => setLgRegion(e.target.value)}
                placeholder="مكة المكرمة / السعودية"
                className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>

            <div className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>لون البطولة المميز</span>
              <div className="flex items-center gap-2">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setLgColor(c)}
                    style={{ backgroundColor: c }}
                    aria-label={`اختيار اللون ${c}`}
                    className={`w-8 h-8 rounded-lg cursor-pointer transition-transform ${
                      lgColor === c ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-105' : ''
                    }`}
                  />
                ))}
                <input
                  type="color"
                  value={lgColor}
                  onChange={(e) => setLgColor(e.target.value)}
                  className="w-9 h-8 rounded-md cursor-pointer border-0 bg-transparent"
                  aria-label="اختيار لون مخصص"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0B6B43] hover:bg-[#095636] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>حفظ وإضافة الدوري</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-[#10161C] border-b border-slate-200 dark:border-slate-800 font-display text-sm font-bold">
              الدوريات المضافة ({customLeagues.length})
            </div>
            {customLeagues.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                لم يتم إضافة الدوري الخاص بك بعد. تم حذف جميع الدوريات الافتراضية ليكون التطبيق مخصصًا لدوريك فقط.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {customLeagues.map((lg) => (
                  <div key={lg.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-sm shrink-0"
                        style={{ backgroundColor: lg.accentColor }}
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">{lg.name}</div>
                        <div className="text-xs text-slate-500">
                          {lg.region} · {lg.season}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        adminDeleteLeague(lg.id)
                          .then(() => onNotify('تم حذف الدوري.'))
                          .catch(onFail)
                      }
                      aria-label={`حذف ${lg.name}`}
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TEAMS TAB */}
      {subTab === 'teams' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddTeam}
            className="lg:col-span-5 bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold">إضافة فريق جديد</h2>
              <ClubCrest team={previewTeam} size={44} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>اسم الفريق</span>
                <input
                  value={tmName}
                  onChange={(e) => setTmName(e.target.value)}
                  placeholder="نادي الوحدة"
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                  required
                />
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>الاسم المختصر</span>
                <input
                  value={tmShort}
                  onChange={(e) => setTmShort(e.target.value)}
                  placeholder="الوحدة"
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>الدوري</span>
                <select
                  value={tmLeagueId}
                  onChange={(e) => setTmLeagueId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                >
                  {allLeagues.map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>رمز الشعار (إنجليزي)</span>
                <input
                  value={tmCode}
                  onChange={(e) => setTmCode(e.target.value.slice(0, 4).toUpperCase())}
                  placeholder="WHD"
                  dir="ltr"
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm font-mono uppercase"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>المدرب</span>
                <input
                  value={tmCoach}
                  onChange={(e) => setTmCoach(e.target.value)}
                  placeholder="اسم المدرب"
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>الملعب</span>
                <input
                  value={tmStadium}
                  onChange={(e) => setTmStadium(e.target.value)}
                  placeholder="مدينة الملك عبدالعزيز"
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </label>
            </div>

            <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>الدولة / المدينة</span>
              <input
                value={tmCountry}
                onChange={(e) => setTmCountry(e.target.value)}
                placeholder="مكة المكرمة"
                className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </label>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="block space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>لون أساسي</span>
                <input
                  type="color"
                  value={tmPrimary}
                  onChange={(e) => setTmPrimary(e.target.value)}
                  className="w-full h-9 rounded-lg cursor-pointer border border-slate-200 dark:border-slate-700"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>لون ثانوي</span>
                <input
                  type="color"
                  value={tmSecondary}
                  onChange={(e) => setTmSecondary(e.target.value)}
                  className="w-full h-9 rounded-lg cursor-pointer border border-slate-200 dark:border-slate-700"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>الشكل</span>
                <select
                  value={tmShape}
                  onChange={(e) => setTmShape(e.target.value as Team['crestShape'])}
                  className="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <option value="shield">درع</option>
                  <option value="circle">دائري</option>
                  <option value="hexagon">سداسي</option>
                  <option value="diamond">معيّن</option>
                </select>
              </label>
              <label className="block space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>النمط</span>
                <select
                  value={tmStripe}
                  onChange={(e) => setTmStripe(e.target.value as Team['crestStripe'])}
                  className="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-xs"
                >
                  <option value="stripes">مقلم</option>
                  <option value="solid">موحد</option>
                  <option value="split">منقسم</option>
                  <option value="band">وشاح</option>
                </select>
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0B6B43] hover:bg-[#095636] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>حفظ وإضافة الفريق</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-[#10161C] border-b border-slate-200 dark:border-slate-800 font-display text-sm font-bold">
              الفرق المضافة ({customTeams.length})
            </div>
            {customTeams.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                لم يتم إضافة فرق مخصصة بعد. عند إضافة فريق جديد سيظهر شعارُه مباشرة في إنشاء المباريات وقائمة المفضلة.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {customTeams.map((tm) => {
                  const lg = allLeagues.find((l) => l.id === tm.leagueId);
                  return (
                    <div key={tm.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ClubCrest team={tm} size={32} />
                        <div className="min-w-0">
                          <div className="font-semibold text-sm truncate">{tm.name}</div>
                          <div className="text-xs text-slate-500 truncate">
                            {lg?.shortName ?? tm.leagueId} · {tm.stadium} · {tm.coach}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          adminDeleteTeam(tm.id)
                            .then(() => onNotify('تم حذف الفريق.'))
                            .catch(onFail)
                        }
                        aria-label={`حذف ${tm.name}`}
                        className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PLAYERS TAB */}
      {subTab === 'players' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddPlayer}
            className="lg:col-span-5 bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
          >
            <h2 className="font-display text-lg font-bold">إضافة لاعب جديد</h2>

            <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>اسم اللاعب</span>
              <input
                value={plName}
                onChange={(e) => setPlName(e.target.value)}
                placeholder="مثال: عبد الله السالم"
                className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                required
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>تصفية حسب الدوري</span>
                <select
                  value={plLeagueFilter}
                  onChange={(e) => {
                    const nextLg = e.target.value;
                    setPlLeagueFilter(nextLg);
                    const nextTeams =
                      nextLg === 'all'
                        ? teamValues
                        : teamValues.filter((t) => t.leagueId === nextLg);
                    if (nextTeams[0]) setPlTeamId(nextTeams[0].id);
                  }}
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="all">كل الدوريات</option>
                  {allLeagues.map((l) => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>الفريق</span>
                <select
                  value={allTeams[plTeamId] ? plTeamId : filteredTeamsForPlayer[0]?.id ?? ''}
                  onChange={(e) => setPlTeamId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                >
                  {filteredTeamsForPlayer.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>رقم القميص</span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={plNumber}
                  onChange={(e) => setPlNumber(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm font-mono"
                />
              </label>
              <label className="block space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>المركز</span>
                <select
                  value={plPosition}
                  onChange={(e) => setPlPosition(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="مهاجم">مهاجم</option>
                  <option value="جناح">جناح</option>
                  <option value="وسط">وسط</option>
                  <option value="مدافع">مدافع</option>
                  <option value="حارس">حارس</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <label className="block space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>المباريات</span>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={plMatches}
                  onChange={(e) => setPlMatches(Number(e.target.value))}
                  className="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm font-mono"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>الأهداف</span>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={plGoals}
                  onChange={(e) => setPlGoals(Number(e.target.value))}
                  className="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm font-mono"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>صناعة</span>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={plAssists}
                  onChange={(e) => setPlAssists(Number(e.target.value))}
                  className="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm font-mono"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>ركلات جزاء مسجلة</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={plPenalties}
                  onChange={(e) => setPlPenalties(Number(e.target.value))}
                  className="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm font-mono"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                <span>شباك نظيفة (للحراس)</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={plCleanSheets}
                  onChange={(e) => setPlCleanSheets(Number(e.target.value))}
                  className="w-full h-9 px-2 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm font-mono"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0B6B43] hover:bg-[#095636] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>حفظ وإضافة اللاعب</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50/80 dark:bg-[#10161C] border-b border-slate-200 dark:border-slate-800 font-display text-sm font-bold">
              اللاعبون المضافون ({customPlayers.length})
            </div>
            {customPlayers.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                لم يتم إضافة لاعبين مخصصين بعد. اللاعبون الجدد سيظهرون تلقائيًا في قائمة الهدافين وصناع اللعب.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {customPlayers.map((pl) => {
                  const tm = allTeams[pl.teamId];
                  return (
                    <div key={pl.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                          {pl.shirtNumber}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-sm truncate">{pl.name}</div>
                          <div className="text-xs text-slate-500 truncate">
                            {tm?.shortName ?? pl.teamId} · {pl.position} · {pl.matches} لعب · {pl.goals} هدف · {pl.assists} صناعة
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleBumpPlayerStat(pl, 'goals')}
                          className="px-2.5 h-8 rounded-lg bg-[#0B6B43]/10 text-[#0B6B43] dark:text-emerald-400 text-[11px] font-semibold cursor-pointer"
                        >
                          +1 هدف
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleBumpPlayerStat(pl, 'assists')}
                          className="px-2.5 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
                        >
                          +1 صناعة
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleBumpPlayerStat(pl, 'matches')}
                          className="px-2.5 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
                        >
                          +1 لعب
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            adminDeletePlayer(pl.id)
                              .then(() => onNotify('تم حذف اللاعب.'))
                              .catch(onFail)
                          }
                          aria-label={`حذف ${pl.name}`}
                          className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
