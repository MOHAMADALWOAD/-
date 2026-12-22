import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  formatAdminAuthError,
  resendVerificationEmail,
  sendAdminPasswordReset,
  setupAdminPassword,
  signInAdminWithPassword,
  signOutUser,
} from '../firebase';
import {
  addAdminUid,
  adminCreateArticle,
  adminDeleteArticle,
  adminDeleteMatch,
  adminSaveMatch,
  listAdmins,
  removeAdminUid,
} from '../services/firestoreSync';
import type {
  League,
  LeagueId,
  Match,
  MatchEvent,
  MatchStatus,
  NewsArticle,
  NewsCategory,
  PlayerStatEntry,
  Team,
} from '../types/football';
import { CatalogManager } from './CatalogManager';
import { ClubCrest } from './ClubCrest';
import { PWAInstallButton } from './PWAInstallBanner';

type AdminTab = 'matches' | 'catalog' | 'articles' | 'admins' | 'apk';

interface AdminAppProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  initialTab?: AdminTab;
  allLeagues: League[];
  allTeams: Record<string, Team>;
  customLeagues: League[];
  customTeams: Team[];
  customPlayers: PlayerStatEntry[];
  cloudMatches: Match[];
  cloudArticles: NewsArticle[];
  onSwitchToUserApp: () => void;
}

const CATEGORY_LABELS: Record<NewsCategory, string> = {
  analysis: 'تحليل',
  arab: 'دوريات عربية',
  europe: 'أوروبا',
  transfers: 'انتقالات',
};

export const AdminApp: React.FC<AdminAppProps> = ({
  user,
  authReady,
  isAdmin,
  initialTab = 'matches',
  allLeagues,
  allTeams,
  customLeagues,
  customTeams,
  customPlayers,
  cloudMatches,
  cloudArticles,
  onSwitchToUserApp,
}) => {
  const TEAM_LIST = useMemo(() => Object.values(allTeams), [allTeams]);
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Password-only auth state
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'setup'>('login');

  // Match form state
  const [showNewMatchForm, setShowNewMatchForm] = useState(false);
  const [newLeagueId, setNewLeagueId] = useState<LeagueId>(customLeagues[0]?.id ?? allLeagues[0]?.id ?? '');
  const [newHomeId, setNewHomeId] = useState(TEAM_LIST[0]?.id ?? '');
  const [newAwayId, setNewAwayId] = useState(TEAM_LIST[1]?.id ?? '');
  const [newHomeScore, setNewHomeScore] = useState(0);
  const [newAwayScore, setNewAwayScore] = useState(0);
  const [newKickoff, setNewKickoff] = useState('21:00');
  const [newVenue, setNewVenue] = useState('الملعب الرئيسي');
  const [newRound, setNewRound] = useState('الجولة 1');
  const [newBroadcast, setNewBroadcast] = useState('بث مباشر');
  const [newStatus, setNewStatus] = useState<MatchStatus>('upcoming');
  const [newDateOffset, setNewDateOffset] = useState<-1 | 0 | 1 | 2>(0);

  const matchLeagueTeams = useMemo(() => {
    const inLeague = TEAM_LIST.filter((t) => t.leagueId === newLeagueId);
    return inLeague.length >= 2 ? inLeague : TEAM_LIST;
  }, [TEAM_LIST, newLeagueId]);

  useEffect(() => {
    if (allLeagues.length > 0 && !allLeagues.some((l) => l.id === newLeagueId)) {
      setNewLeagueId(allLeagues[0].id);
    }
  }, [allLeagues, newLeagueId]);

  useEffect(() => {
    if (matchLeagueTeams.length === 0) return;
    if (!matchLeagueTeams.some((t) => t.id === newHomeId)) {
      setNewHomeId(matchLeagueTeams[0].id);
    }
    if (
      !matchLeagueTeams.some((t) => t.id === newAwayId) ||
      (matchLeagueTeams.length >= 2 && newAwayId === newHomeId)
    ) {
      const alt = matchLeagueTeams.find((t) => t.id !== matchLeagueTeams[0].id);
      if (alt) setNewAwayId(alt.id);
    }
  }, [matchLeagueTeams, newHomeId, newAwayId]);

  // Event adder state per match
  const [eventMatchId, setEventMatchId] = useState<string | null>(null);
  const [evMinute, setEvMinute] = useState(65);
  const [evSide, setEvSide] = useState<'home' | 'away'>('home');
  const [evType, setEvType] = useState<MatchEvent['type']>('goal');
  const [evPlayer, setEvPlayer] = useState('');
  const [evDetail, setEvDetail] = useState('');

  // Article form state
  const [artTitle, setArtTitle] = useState('');
  const [artSummary, setArtSummary] = useState('');
  const [artBody, setArtBody] = useState('');
  const [artCategory, setArtCategory] = useState<NewsCategory>('arab');
  const [artAuthor, setArtAuthor] = useState('هيئة التحرير');
  const [artReadTime, setArtReadTime] = useState('3 دقائق');

  // Admins tab state
  const [adminList, setAdminList] = useState<Array<{ uid: string; label?: string }>>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminLabel, setNewAdminLabel] = useState('');

  // Copy feedback for APK configs
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const appOrigin = useMemo(
    () => (typeof window !== 'undefined' ? window.location.origin : 'https://your-app-url.example'),
    []
  );

  const userConfigJson = useMemo(
    () =>
      JSON.stringify(
        {
          appId: 'com.ummalqura.koora.user',
          appName: 'أم القرى كورة',
          webDir: 'dist',
          server: {
            url: `${appOrigin}/?app=user`,
            cleartext: false,
          },
          android: {
            allowMixedContent: false,
            backgroundColor: '#0B6B43',
          },
        },
        null,
        2
      ),
    [appOrigin]
  );

  const adminConfigJson = useMemo(
    () =>
      JSON.stringify(
        {
          appId: 'com.ummalqura.koora.admin',
          appName: 'إدارة أم القرى كورة',
          webDir: 'dist',
          server: {
            url: `${appOrigin}/?app=admin`,
            cleartext: false,
          },
          android: {
            allowMixedContent: false,
            backgroundColor: '#0F172A',
          },
        },
        null,
        2
      ),
    [appOrigin]
  );

  const notify = (msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage((cur) => (cur === msg ? null : cur)), 4000);
  };

  const fail = (err: unknown) => {
    setStatusMessage(null);
    const msg = err instanceof Error ? err.message : 'تعذر تنفيذ العملية.';
    setErrorMessage(msg);
  };

  useEffect(() => {
    if (activeTab === 'admins' && isAdmin) {
      listAdmins()
        .then(setAdminList)
        .catch(() => setAdminList([]));
    }
  }, [activeTab, isAdmin]);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      notify('تم تجهيز النص للنسخ يدويًا.');
    }
  };

  const handleDownloadFile = (filename: string, content: string, mime = 'application/json') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSelectLeagueForMatch = (leagueId: LeagueId) => {
    setNewLeagueId(leagueId);
    const inLeague = TEAM_LIST.filter((t) => t.leagueId === leagueId);
    if (inLeague.length >= 2) {
      setNewHomeId(inLeague[0].id);
      setNewAwayId(inLeague[1].id);
    } else if (inLeague.length === 1) {
      setNewHomeId(inLeague[0].id);
      const other = TEAM_LIST.find((t) => t.id !== inLeague[0].id);
      if (other) setNewAwayId(other.id);
    }
  };

  const handleCreateMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newHomeId === newAwayId) {
      fail(new Error('يجب اختيار فريقين مختلفين.'));
      return;
    }
    setBusy(true);
    try {
      const match: Match = {
        id: `m-${Date.now()}`,
        leagueId: newLeagueId,
        dateOffset: newDateOffset,
        kickoff: newKickoff,
        venue: newVenue,
        round: newRound,
        status: newStatus,
        minute: newStatus === 'live' ? 1 : undefined,
        homeTeamId: newHomeId,
        awayTeamId: newAwayId,
        homeScore: Math.max(0, Math.min(50, Math.round(newHomeScore))),
        awayScore: Math.max(0, Math.min(50, Math.round(newAwayScore))),
        homeFormation: '4-3-3',
        awayFormation: '4-3-3',
        referee: 'غير محدد',
        broadcast: newBroadcast,
        events: [],
        stats: [],
        homeLineup: [],
        awayLineup: [],
        h2h: [],
      };
      await adminSaveMatch(match, true);
      setNewHomeScore(0);
      setNewAwayScore(0);
      setShowNewMatchForm(false);
      notify(
        newStatus === 'finished'
          ? 'تم حفظ النتيجة النهائية وتحديث جدول ترتيب الدوري فورًا.'
          : 'تمت إضافة المباراة ومزامنتها فورًا مع نسخة المستخدمين.'
      );
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAdjustScore = async (match: Match, side: 'home' | 'away', delta: number) => {
    const nextHome = side === 'home' ? Math.max(0, Math.min(50, match.homeScore + delta)) : match.homeScore;
    const nextAway = side === 'away' ? Math.max(0, Math.min(50, match.awayScore + delta)) : match.awayScore;
    setBusy(true);
    try {
      await adminSaveMatch(
        {
          ...match,
          homeScore: nextHome,
          awayScore: nextAway,
          status: match.status === 'upcoming' && delta > 0 ? 'live' : match.status,
          minute: match.status === 'upcoming' && delta > 0 ? 1 : match.minute,
        },
        false
      );
      notify('تم تحديث النتيجة لحظيًا في نسخة المستخدمين.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleChangeMatchStatus = async (match: Match, status: MatchStatus) => {
    setBusy(true);
    try {
      await adminSaveMatch(
        {
          ...match,
          status,
          minute: status === 'live' ? match.minute ?? 1 : undefined,
        },
        false
      );
      notify('تم تغيير حالة المباراة بنجاح.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAdjustMinute = async (match: Match, minute: number) => {
    setBusy(true);
    try {
      await adminSaveMatch(
        { ...match, minute: Math.max(0, Math.min(130, minute)) },
        false
      );
      notify('تم تحديث الدقيقة.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAddEvent = async (match: Match) => {
    if (!evPlayer.trim()) {
      fail(new Error('أدخل اسم اللاعب أولاً.'));
      return;
    }
    const newEvent: MatchEvent = {
      id: `ev-${Date.now()}`,
      minute: evMinute,
      teamSide: evSide,
      type: evType,
      player: evPlayer.trim(),
      detail: evDetail.trim() || undefined,
    };
    const nextEvents = [...match.events, newEvent].sort((a, b) => a.minute - b.minute);
    const homeGoalBump = evType === 'goal' && evSide === 'home' ? 1 : 0;
    const awayGoalBump = evType === 'goal' && evSide === 'away' ? 1 : 0;
    setBusy(true);
    try {
      await adminSaveMatch(
        {
          ...match,
          events: nextEvents,
          homeScore: match.homeScore + homeGoalBump,
          awayScore: match.awayScore + awayGoalBump,
          status: match.status === 'upcoming' ? 'live' : match.status,
          minute: match.status === 'live' ? Math.max(match.minute ?? 0, evMinute) : match.minute,
        },
        false
      );
      setEvPlayer('');
      setEvDetail('');
      setEventMatchId(null);
      notify('تمت إضافة الحدث وتحديث المباراة فورًا.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteMatch = async (matchId: string) => {
    setBusy(true);
    try {
      await adminDeleteMatch(matchId);
      notify('تم حذف المباراة من قاعدة البيانات.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handlePublishArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (artTitle.trim().length < 3 || artSummary.trim().length < 3 || artBody.trim().length < 5) {
      fail(new Error('يرجى تعبئة العنوان والملخص ونص الخبر.'));
      return;
    }
    setBusy(true);
    try {
      const paragraphs = artBody
        .split('\n')
        .map((p) => p.trim())
        .filter(Boolean);
      await adminCreateArticle({
        title: artTitle.trim(),
        summary: artSummary.trim(),
        body: paragraphs.length > 0 ? paragraphs : [artBody.trim()],
        category: artCategory,
        categoryLabel: CATEGORY_LABELS[artCategory],
        author: artAuthor.trim() || 'هيئة التحرير',
        publishedAt: 'الآن',
        readTime: artReadTime.trim() || '3 دقائق',
      });
      setArtTitle('');
      setArtSummary('');
      setArtBody('');
      notify('تم نشر الخبر في نسخة المستخدمين.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim()) return;
    setBusy(true);
    try {
      await addAdminUid(newAdminUid.trim(), newAdminLabel.trim() || 'مشرف');
      setNewAdminUid('');
      setNewAdminLabel('');
      const list = await listAdmins();
      setAdminList(list);
      notify('تم منح صلاحية الأدمن للحساب المحدد.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    setBusy(true);
    try {
      await removeAdminUid(uid);
      const list = await listAdmins();
      setAdminList(list);
      notify('تم سحب صلاحية الأدمن.');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const handleExportBackup = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      leagues: customLeagues,
      teams: customTeams,
      players: customPlayers,
      matches: cloudMatches,
      articles: cloudArticles,
    };
    handleDownloadFile('ummalqura-koora-backup.json', JSON.stringify(backup, null, 2));
    notify('تم تحميل النسخة الاحتياطية بنجاح.');
  };

  // Top bar shared across Admin edition
  const renderHeader = () => (
    <header className="sticky top-0 z-30 h-14 md:h-16 bg-[#0F172A] text-white border-b border-slate-800">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('matches')}
          className="font-display text-lg md:text-xl font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
        >
          إدارة أم القرى كورة
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {(
            [
              { id: 'matches', label: 'المباريات' },
              { id: 'catalog', label: 'الدوريات والفرق واللاعبون' },
              { id: 'articles', label: 'الأخبار' },
              { id: 'admins', label: 'المشرفون' },
              { id: 'apk', label: 'تجهيز APK' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === t.id ? 'text-white font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
              {activeTab === t.id && (
                <span className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-emerald-400" />
              )}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onSwitchToUserApp}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>نسخة المستخدمين</span>
          </button>
        </div>
      </div>
    </header>
  );

  // Mobile bottom tabs for Admin edition
  const renderMobileTabs = () => (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-[#0F172A] border-t border-slate-800 text-slate-300">
      <div className="grid grid-cols-5 h-full">
        {(
          [
            { id: 'matches', label: 'المباريات' },
            { id: 'catalog', label: 'الإضافة' },
            { id: 'articles', label: 'الأخبار' },
            { id: 'admins', label: 'المشرفون' },
            { id: 'apk', label: 'APK' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`text-xs font-semibold flex items-center justify-center cursor-pointer ${
              activeTab === t.id ? 'text-emerald-400' : 'text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  );

  // Auth Gate
  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] dark:bg-[#0B0F13]">
        {renderHeader()}
        <div className="max-w-lg mx-auto px-4 py-20 text-center text-sm text-slate-500">
          جاري التحقق من صلاحيات الإدارة...
        </div>
      </div>
    );
  }

  if (!user || !isAdmin) {
    const handlePasswordSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (adminPassword.length < 6) {
        setStatusMessage(null);
        setErrorMessage('أدخل كلمة سر لا تقل عن 6 أحرف.');
        return;
      }
      setAuthBusy(true);
      setErrorMessage(null);
      setStatusMessage(null);
      try {
        if (authMode === 'setup') {
          await setupAdminPassword(adminPassword);
          setStatusMessage('تم إنشاء كلمة السر وإرسال رابط التحقق إلى بريد الأدمن. بعد الضغط على الرابط افتح اللوحة.');
        } else {
          await signInAdminWithPassword(adminPassword);
          setAdminPassword('');
        }
      } catch (err) {
        setErrorMessage(formatAdminAuthError(err));
      } finally {
        setAuthBusy(false);
      }
    };

    const handleResetPassword = async () => {
      setAuthBusy(true);
      setErrorMessage(null);
      setStatusMessage(null);
      try {
        await sendAdminPasswordReset();
        setStatusMessage(`تم إرسال رابط تعيين كلمة السر إلى ${BOOTSTRAPPED_ADMIN_EMAIL}. افتح البريد واختر كلمة السر ثم عد وسجّل الدخول.`);
      } catch (err) {
        setErrorMessage(formatAdminAuthError(err));
      } finally {
        setAuthBusy(false);
      }
    };

    return (
      <div className="min-h-screen flex flex-col bg-[#F5F6F8] dark:bg-[#0B0F13] text-slate-900 dark:text-white">
        {renderHeader()}
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-md bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-7 space-y-5 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#0F172A] text-emerald-400 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold">دخول لوحة الأدمن</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                {user && !user.emailVerified
                  ? 'تم تسجيل الدخول ولكن يلزم تأكيد البريد الإلكتروني مرة واحدة لتفعيل صلاحيات الإدارة السحابية.'
                  : user
                    ? `الحساب الحالي (${user.email}) ليس لديه صلاحية إدارة.`
                    : authMode === 'setup'
                      ? 'أنشئ كلمة سر خاصة للوحة الأدمن لأول مرة (6 أحرف على الأقل).'
                      : 'أدخل كلمة السر فقط للوصول إلى لوحة إدارة أم القرى كورة.'}
              </p>
            </div>

            {statusMessage && (
              <div className="text-xs leading-relaxed text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3 text-right">
                {statusMessage}
              </div>
            )}

            {errorMessage && (
              <div className="text-xs leading-relaxed text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl p-3 text-right">
                {errorMessage}
              </div>
            )}

            {user && !isAdmin && (
              <div className="text-xs text-slate-500 bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-800 rounded-xl p-3 break-all">
                معرّف الحساب (UID): <span className="font-mono">{user.uid}</span>
              </div>
            )}

            {!user ? (
              <form onSubmit={handlePasswordSubmit} className="space-y-3 text-right pt-1">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1.5">
                  <span>{authMode === 'setup' ? 'كلمة السر الجديدة' : 'كلمة سر الأدمن'}</span>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="أدخل كلمة السر"
                      autoComplete={authMode === 'setup' ? 'new-password' : 'current-password'}
                      required
                      dir="ltr"
                      className="w-full h-11 pr-10 pl-10 rounded-xl bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0B6B43]/40 focus:border-[#0B6B43]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3 rounded-xl bg-[#0B6B43] hover:bg-[#095636] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer transition-colors"
                >
                  {authBusy
                    ? 'جاري التحقق...'
                    : authMode === 'setup'
                      ? 'إنشاء كلمة السر'
                      : 'دخول لوحة الأدمن'}
                </button>

                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handleResetPassword}
                    className="text-[#0B6B43] dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
                  >
                    نسيت / تعيين كلمة السر؟
                  </button>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => {
                      setAuthMode((m) => (m === 'login' ? 'setup' : 'login'));
                      setErrorMessage(null);
                      setStatusMessage(null);
                    }}
                    className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium cursor-pointer"
                  >
                    {authMode === 'login' ? 'تفعيل كلمة سر لأول مرة' : 'لدي كلمة سر بالفعل'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-2.5 pt-2">
                {!user.emailVerified && (
                  <>
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={async () => {
                        setAuthBusy(true);
                        setErrorMessage(null);
                        try {
                          await resendVerificationEmail();
                          setStatusMessage('تم إعادة إرسال رابط التحقق إلى بريدك الإلكتروني.');
                        } catch (err) {
                          setErrorMessage(formatAdminAuthError(err));
                        } finally {
                          setAuthBusy(false);
                        }
                      }}
                      className="w-full py-3 rounded-xl bg-[#0B6B43] hover:bg-[#095636] text-white text-sm font-semibold cursor-pointer"
                    >
                      إعادة إرسال رابط تأكيد البريد
                    </button>
                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold cursor-pointer"
                    >
                      تم التأكيد — إعادة تحميل الصفحة
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => signOutUser().catch(fail)}
                  className="w-full py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-sm font-semibold cursor-pointer"
                >
                  تسجيل الخروج
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onSwitchToUserApp}
              className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              العودة إلى نسخة المستخدمين
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F8] dark:bg-[#0B0F13] text-slate-900 dark:text-slate-100">
      {renderHeader()}

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12 space-y-6">
        {/* Session Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            متصل كمشرف: <strong className="text-slate-900 dark:text-white">{user.email}</strong>
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="tabular-nums">{cloudMatches.length} مباراة سحابية</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="tabular-nums">{cloudArticles.length} خبر منشور</span>
          </div>
          <div className="flex items-center gap-2">
            <PWAInstallButton editionLabel="نسخة الأدمن" compact />
            <button
              type="button"
              onClick={() => signOutUser().catch(fail)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141B22] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>خروج</span>
            </button>
          </div>
        </div>

        {/* Notifications */}
        {statusMessage && (
          <div className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-sm font-medium text-[#0B6B43] dark:text-emerald-300">
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div className="px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-sm font-medium text-[#C81E1E] dark:text-red-300">
            {errorMessage}
          </div>
        )}

        {/* TAB 1: MATCHES CONTROL */}
        {activeTab === 'matches' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                إدارة المباريات والنتائج المباشرة
              </h1>
              <div className="flex flex-wrap items-center gap-2">
                {allLeagues.length === 0 || TEAM_LIST.length < 2 ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab('catalog')}
                    className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-xl bg-[#0B6B43] hover:bg-[#095636] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة الدوري والفرق أولاً</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowNewMatchForm((v) => !v)}
                    className="inline-flex items-center gap-2 px-4 py-2 min-h-[42px] rounded-xl bg-[#0B6B43] hover:bg-[#095636] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{showNewMatchForm ? 'إلغاء النموذج' : 'إضافة مباراة / نتيجة'}</span>
                  </button>
                )}
              </div>
            </div>

            {showNewMatchForm && (
              <form
                onSubmit={handleCreateMatch}
                className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
              >
                <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>الدوري / البطولة</span>
                  <select
                    value={newLeagueId}
                    onChange={(e) => handleSelectLeagueForMatch(e.target.value as LeagueId)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    {allLeagues.map((l) => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>الفريق المضيف</span>
                  <select
                    value={newHomeId}
                    onChange={(e) => setNewHomeId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    {matchLeagueTeams.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>الفريق الضيف</span>
                  <select
                    value={newAwayId}
                    onChange={(e) => setNewAwayId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    {matchLeagueTeams.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>الحالة</span>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as MatchStatus)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value="upcoming">قادمة</option>
                    <option value="live">مباشر</option>
                    <option value="finished">انتهت (تُحسب في الترتيب)</option>
                  </select>
                </label>

                <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>أهداف {allTeams[newHomeId]?.shortName ?? 'المضيف'}</span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={newHomeScore}
                    onChange={(e) => setNewHomeScore(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm font-mono"
                  />
                </label>

                <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>أهداف {allTeams[newAwayId]?.shortName ?? 'الضيف'}</span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={newAwayScore}
                    onChange={(e) => setNewAwayScore(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm font-mono"
                  />
                </label>

                <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>اليوم</span>
                  <select
                    value={newDateOffset}
                    onChange={(e) => setNewDateOffset(Number(e.target.value) as -1 | 0 | 1 | 2)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                  >
                    <option value={-1}>أمس</option>
                    <option value={0}>اليوم</option>
                    <option value={1}>غدًا</option>
                    <option value={2}>بعد غد</option>
                  </select>
                </label>

                <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>موعد الانطلاق</span>
                  <input
                    value={newKickoff}
                    onChange={(e) => setNewKickoff(e.target.value)}
                    placeholder="21:00"
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm font-mono"
                  />
                </label>

                <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>الملعب</span>
                  <input
                    value={newVenue}
                    onChange={(e) => setNewVenue(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </label>

                <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>الجولة</span>
                  <input
                    value={newRound}
                    onChange={(e) => setNewRound(e.target.value)}
                    placeholder="الجولة 1"
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </label>

                <label className="space-y-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 sm:col-span-2">
                  <span>القناة / جهة البث</span>
                  <input
                    value={newBroadcast}
                    onChange={(e) => setNewBroadcast(e.target.value)}
                    placeholder="بث مباشر"
                    className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                  />
                </label>

                <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-slate-500">
                    لتسجيل نتيجة مباراة منتهية، اختر الحالة «انتهت» وأدخل الأهداف ليُحدَّث الترتيب تلقائيًا.
                  </span>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-6 py-2.5 rounded-xl bg-[#0B6B43] hover:bg-[#095636] text-white text-sm font-semibold cursor-pointer disabled:opacity-50"
                  >
                    حفظ ونشر المباراة / النتيجة
                  </button>
                </div>
              </form>
            )}

            {/* Cloud Matches List */}
            {cloudMatches.length === 0 ? (
              <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
                <p className="font-display text-lg font-bold">
                  {allLeagues.length === 0
                    ? 'ابدأ بإضافة الدوري الخاص بك'
                    : TEAM_LIST.length < 2
                      ? 'أضف فريقين على الأقل لتسجيل المباريات'
                      : 'لا توجد مباريات مسجلة بعد'}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {allLeagues.length === 0 || TEAM_LIST.length < 2
                    ? 'انتقل إلى قسم «الدوريات والفرق واللاعبون» لإضافة دوريك وفرقك، ثم عُد هنا لتسجيل النتائج.'
                    : 'اضغط على «إضافة مباراة / نتيجة» لتظهر فورًا في نسخة المستخدمين وجدول الترتيب.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {cloudMatches.map((match) => {
                  const home = allTeams[match.homeTeamId];
                  const away = allTeams[match.awayTeamId];
                  const league = allLeagues.find((l) => l.id === match.leagueId);
                  if (!home || !away) return null;
                  const isAddingEvent = eventMatchId === match.id;

                  return (
                    <div
                      key={match.id}
                      className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {league?.name} · {match.round} · {match.kickoff}
                          </div>
                          <div className="flex items-center gap-3 flex-wrap">
                            <div className="flex items-center gap-2">
                              <ClubCrest team={home} size={26} />
                              <span className="font-semibold text-sm">{home.name}</span>
                            </div>
                            <span className="score-ltr text-xl font-bold px-2">
                              {match.homeScore} - {match.awayScore}
                            </span>
                            <div className="flex items-center gap-2">
                              <ClubCrest team={away} size={26} />
                              <span className="font-semibold text-sm">{away.name}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {/* Status select */}
                          <select
                            value={match.status}
                            disabled={busy}
                            onChange={(e) =>
                              handleChangeMatchStatus(match, e.target.value as MatchStatus)
                            }
                            aria-label="حالة المباراة"
                            className="h-9 px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer"
                          >
                            <option value="upcoming">قادمة</option>
                            <option value="live">مباشر</option>
                            <option value="finished">انتهت</option>
                          </select>

                          {match.status === 'live' && (
                            <input
                              type="number"
                              min={0}
                              max={130}
                              defaultValue={match.minute ?? 1}
                              onBlur={(e) => handleAdjustMinute(match, Number(e.target.value))}
                              aria-label="دقيقة المباراة"
                              className="w-16 h-9 px-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-center score-ltr text-xs font-bold"
                            />
                          )}

                          <div className="inline-flex items-center rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                            <button
                              type="button"
                              disabled={busy || match.homeScore <= 0}
                              onClick={() => handleAdjustScore(match, 'home', -1)}
                              className="px-2 h-9 bg-slate-50 dark:bg-slate-900 text-xs font-semibold cursor-pointer disabled:opacity-40"
                              aria-label={`إنقاص هدف ${home.shortName}`}
                            >
                              -
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleAdjustScore(match, 'home', 1)}
                              className="px-2.5 h-9 bg-[#0B6B43]/10 text-[#0B6B43] dark:text-emerald-400 text-xs font-semibold cursor-pointer"
                            >
                              +1 {home.shortName}
                            </button>
                          </div>
                          <div className="inline-flex items-center rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                            <button
                              type="button"
                              disabled={busy || match.awayScore <= 0}
                              onClick={() => handleAdjustScore(match, 'away', -1)}
                              className="px-2 h-9 bg-slate-50 dark:bg-slate-900 text-xs font-semibold cursor-pointer disabled:opacity-40"
                              aria-label={`إنقاص هدف ${away.shortName}`}
                            >
                              -
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleAdjustScore(match, 'away', 1)}
                              className="px-2.5 h-9 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold cursor-pointer"
                            >
                              +1 {away.shortName}
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setEventMatchId(isAddingEvent ? null : match.id)}
                            className="px-2.5 h-9 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                          >
                            + حدث
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteMatch(match.id)}
                            aria-label="حذف المباراة"
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {isAddingEvent && (
                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-6 gap-2.5">
                          <select
                            value={evSide}
                            onChange={(e) => setEvSide(e.target.value as 'home' | 'away')}
                            className="h-9 px-2 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-xs"
                          >
                            <option value="home">{home.shortName}</option>
                            <option value="away">{away.shortName}</option>
                          </select>
                          <select
                            value={evType}
                            onChange={(e) => setEvType(e.target.value as MatchEvent['type'])}
                            className="h-9 px-2 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-xs"
                          >
                            <option value="goal">هدف</option>
                            <option value="yellow">صفراء</option>
                            <option value="red">حمراء</option>
                            <option value="sub">تبديل</option>
                          </select>
                          <input
                            type="number"
                            value={evMinute}
                            onChange={(e) => setEvMinute(Number(e.target.value))}
                            placeholder="الدقيقة"
                            className="h-9 px-2 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-xs"
                          />
                          <input
                            value={evPlayer}
                            onChange={(e) => setEvPlayer(e.target.value)}
                            placeholder="اسم اللاعب"
                            className="h-9 px-2 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-xs"
                          />
                          <input
                            value={evDetail}
                            onChange={(e) => setEvDetail(e.target.value)}
                            placeholder="تفصيل (اختياري)"
                            className="h-9 px-2 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-xs"
                          />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAddEvent(match)}
                            className="h-9 rounded-lg bg-[#0B6B43] text-white text-xs font-semibold cursor-pointer"
                          >
                            حفظ الحدث
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB: CATALOG (LEAGUES, TEAMS, PLAYERS) */}
        {activeTab === 'catalog' && (
          <CatalogManager
            allLeagues={allLeagues}
            allTeams={allTeams}
            customLeagues={customLeagues}
            customTeams={customTeams}
            customPlayers={customPlayers}
            onNotify={notify}
            onFail={fail}
            onGoToMatches={(leagueId) => {
              if (leagueId) handleSelectLeagueForMatch(leagueId);
              setActiveTab('matches');
              setShowNewMatchForm(true);
            }}
          />
        )}

        {/* TAB 2: NEWS MANAGEMENT */}
        {activeTab === 'articles' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handlePublishArticle}
              className="lg:col-span-5 bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
            >
              <h1 className="font-display text-xl font-bold">نشر خبر جديد</h1>
              <input
                value={artTitle}
                onChange={(e) => setArtTitle(e.target.value)}
                placeholder="عنوان الخبر"
                className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                required
              />
              <textarea
                value={artSummary}
                onChange={(e) => setArtSummary(e.target.value)}
                placeholder="ملخص قصير يظهر في البطاقة"
                rows={2}
                className="w-full p-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                required
              />
              <textarea
                value={artBody}
                onChange={(e) => setArtBody(e.target.value)}
                placeholder="نص المقال الكامل (كل سطر فقرة)"
                rows={4}
                className="w-full p-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={artCategory}
                  onChange={(e) => setArtCategory(e.target.value as NewsCategory)}
                  className="h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                >
                  <option value="arab">دوريات عربية</option>
                  <option value="europe">أوروبا</option>
                  <option value="analysis">تحليل</option>
                  <option value="transfers">انتقالات</option>
                </select>
                <input
                  value={artReadTime}
                  onChange={(e) => setArtReadTime(e.target.value)}
                  placeholder="مدة القراءة"
                  className="h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <input
                value={artAuthor}
                onChange={(e) => setArtAuthor(e.target.value)}
                placeholder="اسم الكاتب"
                className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-[#0B6B43] hover:bg-[#095636] text-white text-sm font-semibold cursor-pointer"
              >
                نشر فورًا للمستخدمين
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              <h2 className="font-display text-xl font-bold">
                الأخبار المنشورة سحابيًا ({cloudArticles.length})
              </h2>
              {cloudArticles.length === 0 ? (
                <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500">
                  لا توجد أخبار سحابية بعد. عند نشر خبر جديد سيظهر فورًا في أعلى قسم الأخبار لدى المستخدمين.
                </div>
              ) : (
                cloudArticles.map((art) => (
                  <div
                    key={art.id}
                    className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs text-slate-500">
                        {art.categoryLabel} · {art.author} · {art.readTime}
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {art.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {art.summary}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => adminDeleteArticle(art.id).then(() => notify('تم حذف الخبر.')).catch(fail)}
                      aria-label="حذف الخبر"
                      className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ADMINS RBAC */}
        {activeTab === 'admins' && (
          <div className="max-w-2xl space-y-6">
            <div className="space-y-1">
              <h1 className="font-display text-2xl font-bold">إدارة المشرفين (الأدمن)</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                أضف معرّفات Firebase UID لمنح صلاحية تعديل المباريات والأخبار لأشخاص آخرين.
              </p>
            </div>

            <form
              onSubmit={handleAddAdmin}
              className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row gap-3"
            >
              <input
                value={newAdminUid}
                onChange={(e) => setNewAdminUid(e.target.value)}
                placeholder="Firebase UID"
                className="flex-1 h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm font-mono"
                required
              />
              <input
                value={newAdminLabel}
                onChange={(e) => setNewAdminLabel(e.target.value)}
                placeholder="الاسم / الصفة"
                className="sm:w-40 h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#0D1318] border border-slate-200 dark:border-slate-700 text-sm"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-lg bg-[#0B6B43] text-white text-sm font-semibold cursor-pointer shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>إضافة</span>
              </button>
            </form>

            <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
              <div className="p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold">المشرف الرئيسي المعتمد</div>
                  <div className="text-xs font-mono text-slate-500">{BOOTSTRAPPED_ADMIN_EMAIL}</div>
                </div>
                <span className="text-xs font-medium text-[#0B6B43] dark:text-emerald-400">أساسي</span>
              </div>
              {adminList.map((adm) => (
                <div key={adm.uid} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{adm.label || 'مشرف'}</div>
                    <div className="text-xs font-mono text-slate-500 truncate">{adm.uid}</div>
                  </div>
                  <button
                    type="button"
                    disabled={busy || adm.uid === user.uid}
                    onClick={() => handleRemoveAdmin(adm.uid)}
                    className="text-xs font-semibold text-red-600 hover:underline cursor-pointer disabled:opacity-40"
                  >
                    إزالة
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: APK PACKAGING HUB */}
        {activeTab === 'apk' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1">
                <h1 className="font-display text-2xl font-bold">
                  تجهيز نسختي التطبيق للأندرويد (APK / PWA)
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
                  يمكن تثبيت النسختين مباشرة على الهواتف الآن عبر PWA، أو تغليف كل نسخة في ملف APK منفصل باستخدام ملفات Capacitor الجاهزة أدناه.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href="/ummalqura-koora-user.html"
                  download="ummalqura-koora-user.html"
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-[#0B6B43] hover:bg-[#095938] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل HTML المستخدم</span>
                </a>
                <a
                  href="/ummalqura-koora-admin.html"
                  download="ummalqura-koora-admin.html"
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>تحميل HTML الأدمن</span>
                </a>
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#141B22] text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>تصدير نسخة احتياطية JSON</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* User APK Card */}
              <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#0B6B43] dark:text-emerald-400">
                      <Smartphone className="w-4 h-4" />
                      <span>النسخة الأولى · الجماهير</span>
                    </div>
                    <h2 className="font-display text-lg font-bold">أم القرى كورة (المستخدمين)</h2>
                    <div className="text-xs font-mono text-slate-500">com.ummalqura.koora.user</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadFile('capacitor.user.config.json', userConfigJson)}
                    className="px-3 py-2 rounded-lg bg-[#0B6B43] text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    تحميل الإعداد
                  </button>
                </div>

                <div className="relative rounded-xl bg-slate-950 text-slate-100 p-4 text-xs font-mono overflow-x-auto" dir="ltr">
                  <button
                    type="button"
                    onClick={() => handleCopy('user', userConfigJson)}
                    className="absolute top-3 right-3 p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    aria-label="نسخ الإعداد"
                  >
                    {copiedKey === 'user' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <pre>{userConfigJson}</pre>
                </div>
              </div>

              {/* Admin APK Card */}
              <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <ShieldCheck className="w-4 h-4" />
                      <span>النسخة الثانية · المشرفين</span>
                    </div>
                    <h2 className="font-display text-lg font-bold">إدارة أم القرى كورة (الأدمن)</h2>
                    <div className="text-xs font-mono text-slate-500">com.ummalqura.koora.admin</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadFile('capacitor.admin.config.json', adminConfigJson)}
                    className="px-3 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold cursor-pointer shrink-0"
                  >
                    تحميل الإعداد
                  </button>
                </div>

                <div className="relative rounded-xl bg-slate-950 text-slate-100 p-4 text-xs font-mono overflow-x-auto" dir="ltr">
                  <button
                    type="button"
                    onClick={() => handleCopy('admin', adminConfigJson)}
                    className="absolute top-3 right-3 p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                    aria-label="نسخ الإعداد"
                  >
                    {copiedKey === 'admin' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <pre>{adminConfigJson}</pre>
                </div>
              </div>
            </div>

            {/* Build Instructions */}
            <div className="bg-white dark:bg-[#141B22] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold">
                خطوات توليد ملفي APK عبر Android Studio (أو PWABuilder)
              </h3>
              <ol className="list-decimal list-inside space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <li>انشر التطبيق للحصول على رابط HTTPS ثابت (أو استخدم رابط المشروع المنشور).</li>
                <li>أسرع طريقة بدون تثبيت أدوات: افتح <strong>PWABuilder.com</strong> وألصق رابط <span className="font-mono text-xs" dir="ltr">/?app=user</span> لتوليد APK المستخدمين، ثم كرر نفس الخطوة مع <span className="font-mono text-xs" dir="ltr">/?app=admin</span> لتوليد APK الأدمن.</li>
                <li>أو محليًا باستخدام Capacitor: ثبّت <span className="font-mono text-xs" dir="ltr">@capacitor/core @capacitor/cli @capacitor/android</span> ثم ضع كل ملف إعداد باسم <span className="font-mono text-xs" dir="ltr">capacitor.config.json</span> وشغّل الأمر أدناه.</li>
              </ol>
              <div className="rounded-xl bg-slate-950 text-emerald-300 p-4 text-xs font-mono overflow-x-auto" dir="ltr">
                npm run build &amp;&amp; npx cap add android &amp;&amp; npx cap sync &amp;&amp; npx cap open android
              </div>
            </div>
          </div>
        )}
      </main>

      {renderMobileTabs()}
    </div>
  );
};
