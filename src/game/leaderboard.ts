export interface DailyLeaderboardData {
  date: string; // YYYY-MM-DD
  scores: number[]; // Top 3 scores sorted descending
}

export interface GlobalLeaderboardEntry {
  id?: string;
  name: string;
  tag?: string;
  score: number;
  date?: string;
}

export function getLocalTodayDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const LOCAL_STORAGE_KEY = 'blocky_flap_daily_leaderboard';
const GLOBAL_CACHE_KEY = 'blocky_flap_global_cache';
const PLAYER_TAG_KEY = 'blocky_flap_player_tag';

const MOCK_NAMES = new Set(['NEO', 'TET', 'FLP', 'BLK', 'ACE']);

export const DEFAULT_GLOBAL_ENTRIES: GlobalLeaderboardEntry[] = [];

export function getLastPlayerTag(): string {
  try {
    const saved = localStorage.getItem(PLAYER_TAG_KEY);
    if (saved && saved.length > 0) return saved.slice(0, 3).toUpperCase();
  } catch {
    // ignore
  }
  return 'AAA';
}

export function setLastPlayerTag(tag: string) {
  try {
    const clean = tag.trim().slice(0, 3).toUpperCase();
    if (clean) localStorage.setItem(PLAYER_TAG_KEY, clean);
  } catch {
    // ignore
  }
}

// ================= LOCAL DAILY LEADERBOARD =================

export function getDailyLeaderboard(): DailyLeaderboardData {
  const today = getLocalTodayDateString();
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed: DailyLeaderboardData = JSON.parse(raw);
      if (parsed.date === today && Array.isArray(parsed.scores)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }

  // Reset or initialize for today
  const fresh: DailyLeaderboardData = { date: today, scores: [] };
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // ignore
  }
  return fresh;
}

export interface ScoreSubmissionResult {
  scores: number[];
  rank: number | null; // 1, 2, 3 or null if didn't make top 3
  isNewDailyTop: boolean;
}

export function submitDailyScore(score: number): ScoreSubmissionResult {
  const current = getDailyLeaderboard();
  if (score <= 0) {
    return { scores: current.scores, rank: null, isNewDailyTop: false };
  }

  // Combine and sort scores descending
  const combined = [...current.scores, score].sort((a, b) => b - a);
  const top3 = combined.slice(0, 3);
  const rankIdx = top3.indexOf(score);
  const rank = rankIdx !== -1 ? rankIdx + 1 : null;
  const isNewDailyTop = rank === 1 && (current.scores.length === 0 || score > current.scores[0]);

  const updated: DailyLeaderboardData = {
    date: getLocalTodayDateString(),
    scores: top3,
  };

  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }

  return {
    scores: top3,
    rank,
    isNewDailyTop,
  };
}

// ================= GLOBAL REST API LEADERBOARD =================

export function getCachedGlobalLeaderboard(): GlobalLeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(GLOBAL_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.filter((e) => e && !MOCK_NAMES.has(e.name));
        if (cleaned.length !== parsed.length) {
          localStorage.setItem(GLOBAL_CACHE_KEY, JSON.stringify(cleaned));
        }
        return cleaned;
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export async function fetchGlobalLeaderboard(): Promise<{
  entries: GlobalLeaderboardEntry[];
  isOffline: boolean;
}> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const res = await fetch('/api/leaderboard', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.leaderboard)) {
        const top5 = data.leaderboard.slice(0, 5);
        try {
          localStorage.setItem(GLOBAL_CACHE_KEY, JSON.stringify(top5));
        } catch {
          // ignore
        }
        return { entries: top5, isOffline: false };
      }
    }
  } catch {
    // fallback to cache or defaults
  }

  return {
    entries: getCachedGlobalLeaderboard(),
    isOffline: true,
  };
}

export async function submitGlobalScore(
  name: string,
  score: number
): Promise<{
  success: boolean;
  rank: number | null;
  entries: GlobalLeaderboardEntry[];
  isOffline: boolean;
}> {
  const cleanName = (name.trim().slice(0, 3).toUpperCase() || 'AAA');
  setLastPlayerTag(cleanName);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ name: cleanName, score }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.leaderboard)) {
        const top5 = data.leaderboard.slice(0, 5);
        try {
          localStorage.setItem(GLOBAL_CACHE_KEY, JSON.stringify(top5));
        } catch {
          // ignore
        }
        return {
          success: true,
          rank: data.rank ?? null,
          entries: top5,
          isOffline: false,
        };
      }
    }
  } catch {
    // Network error / offline mode
  }

  // Offline fallback handling: update local cache
  const cached = [...getCachedGlobalLeaderboard()];
  const offlineEntry: GlobalLeaderboardEntry = {
    id: 'off-' + Date.now(),
    name: cleanName,
    score,
    date: getLocalTodayDateString(),
  };

  cached.push(offlineEntry);
  cached.sort((a, b) => b.score - a.score);
  const top5 = cached.slice(0, 5);
  try {
    localStorage.setItem(GLOBAL_CACHE_KEY, JSON.stringify(top5));
  } catch {
    // ignore
  }

  const rankIdx = top5.findIndex((e) => e.name === cleanName && e.score === score);
  const rank = rankIdx !== -1 ? rankIdx + 1 : null;

  return {
    success: true,
    rank,
    entries: top5,
    isOffline: true,
  };
}

/**
 * Clears the global leaderboard on both the backend API and client local cache.
 */
export async function clearGlobalLeaderboard(): Promise<GlobalLeaderboardEntry[]> {
  try {
    localStorage.removeItem(GLOBAL_CACHE_KEY);
  } catch {
    // ignore
  }

  try {
    const res = await fetch('/api/leaderboard/clear', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      return Array.isArray(data.leaderboard) ? data.leaderboard : [];
    }
  } catch (e) {
    console.error('Failed to clear global leaderboard on server:', e);
  }
  return [];
}
