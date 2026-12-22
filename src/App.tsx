import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AdminApp } from './components/AdminApp';
import { FavoritesView } from './components/FavoritesView';
import { Header } from './components/Header';
import { MatchCenterModal } from './components/MatchCenterModal';
import { MatchesView } from './components/MatchesView';
import { NewsView } from './components/NewsView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallBanner';
import { ScorersView } from './components/ScorersView';
import { StandingsView } from './components/StandingsView';
import { auth } from './firebase';
import {
  checkIsUserAdmin,
  subscribeArticles,
  subscribeLeagues,
  subscribeMatches,
  subscribePlayers,
  subscribeTeams,
} from './services/firestoreSync';
import type { League, Match, NavSection, NewsArticle, PlayerStatEntry, Team } from './types/football';

const STORAGE_KEYS = {
  favorites: 'ummalqura_favorites_v1',
  theme: 'ummalqura_theme_v1',
  predictions: 'ummalqura_predictions_v1',
} as const;

type AppEdition = 'user' | 'admin';

const getInitialEdition = (): AppEdition => {
  if (typeof window === 'undefined') return 'user';
  const params = new URLSearchParams(window.location.search);
  return params.get('app') === 'admin' ? 'admin' : 'user';
};

const formatTimeNow = () => {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
};

export default function App() {
  const [edition, setEdition] = useState<AppEdition>(getInitialEdition);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [cloudLeagues, setCloudLeagues] = useState<League[]>([]);
  const [cloudTeams, setCloudTeams] = useState<Team[]>([]);
  const [cloudPlayers, setCloudPlayers] = useState<PlayerStatEntry[]>([]);
  const [cloudMatches, setCloudMatches] = useState<Match[]>([]);
  const [cloudArticles, setCloudArticles] = useState<NewsArticle[]>([]);

  const [activeNav, setActiveNav] = useState<NavSection>('matches');
  const [selectedDate, setSelectedDate] = useState<-1 | 0 | 1 | 2>(0);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdatedText, setLastUpdatedText] = useState<string>(() => formatTimeNow());

  const [favoriteTeams, setFavoriteTeams] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.favorites);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [predictions, setPredictions] = useState<Record<string, 'home' | 'draw' | 'away'>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.predictions);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore
    }
    return {};
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark';
    } catch {
      return false;
    }
  });

  // Sync URL & PWA manifest/title when switching between User and Admin editions
  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('app', edition);
    window.history.replaceState({}, '', url.toString());

    const isAdm = edition === 'admin';
    document.title = isAdm
      ? 'إدارة أم القرى كورة — لوحة التحكم'
      : 'أم القرى كورة — نتائج كرة القدم المباشرة وجداول الدوريات';

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute('content', isAdm ? '#0F172A' : '#0B6B43');

    const manifestLink = document.querySelector('link[rel="manifest"]');
    if (manifestLink) {
      manifestLink.setAttribute(
        'href',
        isAdm ? '/manifest-admin.webmanifest' : '/manifest.webmanifest'
      );
    }
  }, [edition]);

  // Firebase Auth listener & admin role check (Admin edition only)
  useEffect(() => {
    if (edition !== 'admin') {
      setUser(null);
      setIsAdmin(false);
      setAuthReady(true);
      return;
    }
    setAuthReady(false);
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const ok = await checkIsUserAdmin();
          setIsAdmin(ok);
        } catch {
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [edition]);

  // Real-time Firestore subscriptions for leagues, teams, players, matches & articles
  useEffect(() => {
    const unsubLeagues = subscribeLeagues(setCloudLeagues, () => {});
    const unsubTeams = subscribeTeams(setCloudTeams, () => {});
    const unsubPlayers = subscribePlayers(setCloudPlayers, () => {});
    const unsubMatches = subscribeMatches(
      (items) => {
        setCloudMatches(items);
        setLastUpdatedText(formatTimeNow());
      },
      () => {}
    );
    const unsubArticles = subscribeArticles(setCloudArticles, () => {});
    return () => {
      unsubLeagues();
      unsubTeams();
      unsubPlayers();
      unsubMatches();
      unsubArticles();
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteTeams));
    } catch {
      // ignore
    }
  }, [favoriteTeams]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.predictions, JSON.stringify(predictions));
    } catch {
      // ignore
    }
  }, [predictions]);

  // Strictly show only the user's own Firestore leagues, teams, players, matches & articles
  const allLeagues = cloudLeagues;

  const allTeams = useMemo(() => {
    const map: Record<string, Team> = {};
    for (const t of cloudTeams) {
      map[t.id] = t;
    }
    return map;
  }, [cloudTeams]);

  const allPlayers = cloudPlayers;
  const mergedMatches = cloudMatches;
  const mergedArticles = cloudArticles;

  const handleManualRefresh = () => {
    setIsRefreshing(true);
    window.setTimeout(() => {
      setLastUpdatedText(formatTimeNow());
      setIsRefreshing(false);
    }, 350);
  };

  const handleToggleFavorite = (teamId: string) => {
    setFavoriteTeams((prev) =>
      prev.includes(teamId) ? prev.filter((id) => id !== teamId) : [...prev, teamId]
    );
  };

  const handleSavePrediction = (matchId: string, choice: 'home' | 'draw' | 'away') => {
    setPredictions((prev) => ({ ...prev, [matchId]: choice }));
  };

  const handleOpenArticle = (articleId: string) => {
    setActiveNav('news');
    setSelectedArticleId(articleId);
  };

  const activeMatch = useMemo(
    () => mergedMatches.find((m) => m.id === selectedMatchId) ?? null,
    [mergedMatches, selectedMatchId]
  );

  const liveCount = useMemo(
    () => mergedMatches.filter((m) => m.status === 'live').length,
    [mergedMatches]
  );

  if (edition === 'admin') {
    return (
      <>
        <AdminApp
          user={user}
          authReady={authReady}
          isAdmin={isAdmin}
          initialTab="catalog"
          allLeagues={allLeagues}
          allTeams={allTeams}
          customLeagues={cloudLeagues}
          customTeams={cloudTeams}
          customPlayers={cloudPlayers}
          cloudMatches={cloudMatches}
          cloudArticles={cloudArticles}
          onSwitchToUserApp={() => setEdition('user')}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F6F8] text-[#111827] dark:bg-[#0B0F13] dark:text-[#F1F5F9] transition-colors">
      <Header
        activeNav={activeNav}
        onSelectNav={(nav) => {
          setActiveNav(nav);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onRefresh={handleManualRefresh}
        isRefreshing={isRefreshing}
        liveCount={liveCount}
        favoriteCount={favoriteTeams.length}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 md:pb-12">
        {activeNav === 'matches' && (
          <MatchesView
            matches={mergedMatches}
            allLeagues={allLeagues}
            allTeams={allTeams}
            allPlayers={allPlayers}
            articles={mergedArticles}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            favoriteTeams={favoriteTeams}
            onToggleFavorite={handleToggleFavorite}
            onOpenMatch={setSelectedMatchId}
            onNavigate={setActiveNav}
            onOpenArticle={handleOpenArticle}
            isDark={isDark}
            onToggleTheme={() => setIsDark((d) => !d)}
            lastUpdatedText={lastUpdatedText}
          />
        )}

        {activeNav === 'standings' && (
          <StandingsView
            allLeagues={allLeagues}
            allTeams={allTeams}
            matches={mergedMatches}
            favoriteTeams={favoriteTeams}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {activeNav === 'scorers' && (
          <ScorersView
            allLeagues={allLeagues}
            allTeams={allTeams}
            allPlayers={allPlayers}
          />
        )}

        {activeNav === 'news' && (
          <NewsView
            articles={mergedArticles}
            selectedArticleId={selectedArticleId}
            onSelectArticle={setSelectedArticleId}
          />
        )}

        {activeNav === 'favorites' && (
          <FavoritesView
            allLeagues={allLeagues}
            allTeams={allTeams}
            favoriteTeams={favoriteTeams}
            onToggleFavorite={handleToggleFavorite}
            matches={mergedMatches}
            onOpenMatch={setSelectedMatchId}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#10161C]">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-slate-900 dark:text-white text-sm">
              أم القرى كورة
            </span>
            <span aria-hidden="true">·</span>
            <span>نتائج المباريات والدوريات والفرق واللاعبين والتغطية الكروية</span>
          </div>
          <div className="flex items-center gap-4">
            <PWAInstallButton editionLabel="نسخة المستخدمين" compact />
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              {isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
            </button>
          </div>
        </div>
      </footer>

      <MatchCenterModal
        match={activeMatch}
        allLeagues={allLeagues}
        allTeams={allTeams}
        onClose={() => setSelectedMatchId(null)}
        favoriteTeams={favoriteTeams}
        onToggleFavorite={handleToggleFavorite}
        prediction={activeMatch ? predictions[activeMatch.id] : undefined}
        onSavePrediction={handleSavePrediction}
      />

      <OfflineIndicator />
    </div>
  );
}
