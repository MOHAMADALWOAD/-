import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  League,
  Match,
  MatchEvent,
  NewsArticle,
  NewsCategory,
  PlayerStatEntry,
  Team,
} from '../types/football';

const safeId = (raw: string, maxLen = 64) =>
  raw
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, maxLen) || `id-${Date.now()}`.slice(0, maxLen);

const clampText = (text: string, max: number) => text.trim().slice(0, max);

const clampInt = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Math.round(Number.isFinite(n) ? n : min)));

export async function checkIsUserAdmin(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/* ---------------- LEAGUES ---------------- */

export function subscribeLeagues(
  onData: (leagues: League[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'leagues'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: League[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: String(d.id ?? docSnap.id),
          name: String(d.name ?? ''),
          shortName: String(d.shortName ?? ''),
          region: String(d.region ?? ''),
          season: String(d.season ?? '2026/27'),
          accentColor: String(d.accentColor ?? '#0B6B43'),
        });
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'leagues');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export async function adminCreateLeague(input: Omit<League, 'id'> & { id?: string }): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول كأدمن أولاً.');
  const id = safeId(input.id || `lg-${Date.now().toString(36)}`, 32);
  const path = `leagues/${id}`;
  try {
    await setDoc(doc(db, 'leagues', id), {
      id,
      name: clampText(input.name, 100),
      shortName: clampText(input.shortName || input.name, 40),
      region: clampText(input.region || 'عام', 60),
      season: clampText(input.season || '2026/27', 20),
      accentColor: clampText(input.accentColor || '#0B6B43', 16),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminDeleteLeague(leagueId: string): Promise<void> {
  const id = safeId(leagueId, 32);
  try {
    await deleteDoc(doc(db, 'leagues', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `leagues/${id}`);
  }
}

/* ---------------- TEAMS ---------------- */

export function subscribeTeams(
  onData: (teams: Team[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'teams'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Team[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: String(d.id ?? docSnap.id),
          name: String(d.name ?? ''),
          shortName: String(d.shortName ?? ''),
          leagueId: String(d.leagueId ?? 'spl'),
          country: String(d.country ?? ''),
          stadium: String(d.stadium ?? ''),
          coach: String(d.coach ?? ''),
          primaryColor: String(d.primaryColor ?? '#0B6B43'),
          secondaryColor: String(d.secondaryColor ?? '#FFFFFF'),
          crestShape: (d.crestShape ?? 'shield') as Team['crestShape'],
          crestStripe: (d.crestStripe ?? 'solid') as Team['crestStripe'],
          code: String(d.code ?? 'FC').slice(0, 4).toUpperCase(),
        });
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'teams');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export async function adminCreateTeam(input: Omit<Team, 'id'> & { id?: string }): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول كأدمن أولاً.');
  const id = safeId(input.id || `tm-${Date.now().toString(36)}`, 32);
  const path = `teams/${id}`;
  try {
    await setDoc(doc(db, 'teams', id), {
      id,
      name: clampText(input.name, 100),
      shortName: clampText(input.shortName || input.name, 40),
      leagueId: safeId(input.leagueId || 'spl', 32),
      country: clampText(input.country || 'السعودية', 60),
      stadium: clampText(input.stadium || 'الملعب الرئيسي', 100),
      coach: clampText(input.coach || 'غير محدد', 80),
      primaryColor: clampText(input.primaryColor || '#0B6B43', 16),
      secondaryColor: clampText(input.secondaryColor || '#FFFFFF', 16),
      crestShape: input.crestShape,
      crestStripe: input.crestStripe,
      code: clampText((input.code || 'FC').toUpperCase(), 4) || 'FC',
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminDeleteTeam(teamId: string): Promise<void> {
  const id = safeId(teamId, 32);
  try {
    await deleteDoc(doc(db, 'teams', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teams/${id}`);
  }
}

/* ---------------- PLAYERS ---------------- */

export function subscribePlayers(
  onData: (players: PlayerStatEntry[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'players'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: PlayerStatEntry[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: String(d.id ?? docSnap.id),
          name: String(d.name ?? ''),
          teamId: String(d.teamId ?? ''),
          leagueId: String(d.leagueId ?? ''),
          shirtNumber: Number(d.shirtNumber ?? 9),
          position: String(d.position ?? 'مهاجم'),
          matches: Number(d.matches ?? 0),
          goals: Number(d.goals ?? 0),
          assists: Number(d.assists ?? 0),
          penalties: Number(d.penalties ?? 0),
          cleanSheets: Number(d.cleanSheets ?? 0),
          minutesPerGoal: Number(d.minutesPerGoal ?? 0),
        });
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'players');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export async function adminCreatePlayer(
  input: Omit<PlayerStatEntry, 'id'>
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول كأدمن أولاً.');
  const id = safeId(`pl-${Date.now().toString(36)}`, 64);
  const path = `players/${id}`;
  const goals = clampInt(input.goals, 0, 200);
  const matches = clampInt(input.matches, 0, 200);
  const autoMinPerGoal =
    input.minutesPerGoal > 0
      ? clampInt(input.minutesPerGoal, 0, 5000)
      : goals > 0 && matches > 0
        ? clampInt((matches * 90) / goals, 0, 5000)
        : 0;

  try {
    await setDoc(doc(db, 'players', id), {
      id,
      name: clampText(input.name, 100),
      teamId: safeId(input.teamId, 32),
      leagueId: safeId(input.leagueId, 32),
      shirtNumber: clampInt(input.shirtNumber, 1, 99),
      position: clampText(input.position || 'مهاجم', 40),
      matches,
      goals,
      assists: clampInt(input.assists, 0, 200),
      penalties: clampInt(input.penalties, 0, 100),
      cleanSheets: clampInt(input.cleanSheets, 0, 100),
      minutesPerGoal: autoMinPerGoal,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminUpdatePlayerStats(
  player: PlayerStatEntry,
  patch: Partial<Pick<PlayerStatEntry, 'matches' | 'goals' | 'assists' | 'penalties' | 'cleanSheets'>>
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول كأدمن أولاً.');
  const id = safeId(player.id, 64);
  const path = `players/${id}`;
  const matches = clampInt(patch.matches ?? player.matches, 0, 200);
  const goals = clampInt(patch.goals ?? player.goals, 0, 200);
  const assists = clampInt(patch.assists ?? player.assists, 0, 200);
  const penalties = clampInt(patch.penalties ?? player.penalties, 0, 100);
  const cleanSheets = clampInt(patch.cleanSheets ?? player.cleanSheets, 0, 100);
  const minutesPerGoal =
    goals > 0 && matches > 0 ? clampInt((matches * 90) / goals, 0, 5000) : 0;

  try {
    await updateDoc(doc(db, 'players', id), {
      matches,
      goals,
      assists,
      penalties,
      cleanSheets,
      minutesPerGoal,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeletePlayer(playerId: string): Promise<void> {
  const id = safeId(playerId, 64);
  try {
    await deleteDoc(doc(db, 'players', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `players/${id}`);
  }
}

/* ---------------- MATCHES ---------------- */

export function subscribeMatches(
  onData: (cloudMatches: Match[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'matches'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Match[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: String(d.id ?? docSnap.id),
          leagueId: String(d.leagueId ?? 'spl'),
          dateOffset: (d.dateOffset ?? 0) as -1 | 0 | 1 | 2,
          kickoff: String(d.kickoff ?? '20:00'),
          venue: String(d.venue ?? ''),
          round: String(d.round ?? ''),
          status: d.status,
          minute: typeof d.minute === 'number' ? d.minute : undefined,
          homeTeamId: String(d.homeTeamId),
          awayTeamId: String(d.awayTeamId),
          homeScore: Number(d.homeScore ?? 0),
          awayScore: Number(d.awayScore ?? 0),
          isFeatured: Boolean(d.isFeatured),
          homeFormation: String(d.homeFormation ?? '4-3-3'),
          awayFormation: String(d.awayFormation ?? '4-3-3'),
          referee: String(d.referee ?? 'غير محدد'),
          broadcast: String(d.broadcast ?? 'SSC / beIN'),
          events: Array.isArray(d.events) ? (d.events as MatchEvent[]) : [],
          stats: [],
          homeLineup: [],
          awayLineup: [],
          h2h: [],
        });
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'matches');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export async function adminSaveMatch(match: Match, isNew: boolean): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول كأدمن أولاً.');
  const id = safeId(match.id);
  const path = `matches/${id}`;

  const payload: Record<string, unknown> = {
    id,
    leagueId: safeId(match.leagueId, 32),
    dateOffset: clampInt(match.dateOffset, -1, 2),
    kickoff: clampText(match.kickoff, 10),
    venue: clampText(match.venue || 'الملعب الرئيسي', 120),
    round: clampText(match.round || 'الجولة الحالية', 60),
    status: match.status,
    homeTeamId: safeId(match.homeTeamId, 32),
    awayTeamId: safeId(match.awayTeamId, 32),
    homeScore: clampInt(match.homeScore, 0, 50),
    awayScore: clampInt(match.awayScore, 0, 50),
    homeFormation: clampText(match.homeFormation || '4-3-3', 16),
    awayFormation: clampText(match.awayFormation || '4-3-3', 16),
    referee: clampText(match.referee || 'غير محدد', 80),
    broadcast: clampText(match.broadcast || 'القناة الرياضية', 80),
    isFeatured: Boolean(match.isFeatured),
    events: (match.events || []).slice(0, 40).map((e) => ({
      id: safeId(e.id || `ev-${Date.now()}`),
      minute: clampInt(e.minute, 1, 130),
      teamSide: e.teamSide === 'away' ? 'away' : 'home',
      type: e.type,
      player: clampText(e.player, 60),
      ...(e.detail ? { detail: clampText(e.detail, 80) } : {}),
    })),
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  if (typeof match.minute === 'number' && match.status === 'live') {
    payload.minute = clampInt(match.minute, 0, 130);
  }

  try {
    if (isNew) {
      await setDoc(doc(db, 'matches', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'matches', id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminDeleteMatch(matchId: string): Promise<void> {
  const id = safeId(matchId);
  try {
    await deleteDoc(doc(db, 'matches', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `matches/${id}`);
  }
}

export async function adminSeedInitialMatches(seedMatches: Match[]): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول كأدمن أولاً.');
  const batchMatches = seedMatches.slice(0, 8);
  const batch = writeBatch(db);

  for (const match of batchMatches) {
    const id = safeId(match.id);
    const ref = doc(db, 'matches', id);
    const payload: Record<string, unknown> = {
      id,
      leagueId: safeId(match.leagueId, 32),
      dateOffset: clampInt(match.dateOffset, -1, 2),
      kickoff: clampText(match.kickoff, 10),
      venue: clampText(match.venue, 120),
      round: clampText(match.round, 60),
      status: match.status,
      homeTeamId: safeId(match.homeTeamId, 32),
      awayTeamId: safeId(match.awayTeamId, 32),
      homeScore: clampInt(match.homeScore, 0, 50),
      awayScore: clampInt(match.awayScore, 0, 50),
      homeFormation: clampText(match.homeFormation, 16),
      awayFormation: clampText(match.awayFormation, 16),
      referee: clampText(match.referee, 80),
      broadcast: clampText(match.broadcast, 80),
      isFeatured: Boolean(match.isFeatured),
      events: (match.events || []).slice(0, 40),
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof match.minute === 'number' && match.status === 'live') {
      payload.minute = clampInt(match.minute, 0, 130);
    }
    batch.set(ref, payload);
  }

  try {
    await batch.commit();
    return batchMatches.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'matches');
  }
}

/* ---------------- ARTICLES ---------------- */

export function subscribeArticles(
  onData: (cloudArticles: NewsArticle[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'articles'), limit(30));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: NewsArticle[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: String(d.id ?? docSnap.id),
          title: String(d.title ?? ''),
          summary: String(d.summary ?? ''),
          body: Array.isArray(d.body) ? d.body.map(String) : [],
          category: (d.category ?? 'arab') as NewsCategory,
          categoryLabel: String(d.categoryLabel ?? 'أخبار'),
          author: String(d.author ?? 'هيئة التحرير'),
          publishedAt: String(d.publishedAt ?? 'الآن'),
          readTime: String(d.readTime ?? '3 دقائق'),
          imageUrl: typeof d.imageUrl === 'string' && d.imageUrl ? d.imageUrl : undefined,
        });
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'articles');
      } catch (e) {
        if (onError && e instanceof Error) onError(e);
      }
    }
  );
}

export async function adminCreateArticle(article: Omit<NewsArticle, 'id'>): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب تسجيل الدخول كأدمن أولاً.');
  const id = safeId(`art-${Date.now()}`);
  const payload: Record<string, unknown> = {
    id,
    title: clampText(article.title, 180),
    summary: clampText(article.summary, 400),
    body: article.body.map((p) => clampText(p, 1500)).filter(Boolean).slice(0, 20),
    category: article.category,
    categoryLabel: clampText(article.categoryLabel, 40),
    author: clampText(article.author || 'هيئة التحرير', 80),
    publishedAt: clampText(article.publishedAt || 'الآن', 40),
    readTime: clampText(article.readTime || '3 دقائق', 30),
    authorUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (article.imageUrl) payload.imageUrl = clampText(article.imageUrl, 300);

  try {
    await setDoc(doc(db, 'articles', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `articles/${id}`);
  }
}

export async function adminDeleteArticle(articleId: string): Promise<void> {
  const id = safeId(articleId);
  try {
    await deleteDoc(doc(db, 'articles', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `articles/${id}`);
  }
}

/* ---------------- ADMINS ---------------- */

export async function listAdmins(): Promise<Array<{ uid: string; label?: string }>> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => ({ uid: d.id, label: d.data().label as string | undefined }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

export async function addAdminUid(targetUid: string, label: string): Promise<void> {
  const id = safeId(targetUid);
  try {
    await setDoc(doc(db, 'admins', id), {
      role: 'admin',
      label: clampText(label || 'مشرف', 100),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${id}`);
  }
}

export async function removeAdminUid(targetUid: string): Promise<void> {
  const id = safeId(targetUid);
  try {
    await deleteDoc(doc(db, 'admins', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${id}`);
  }
}
