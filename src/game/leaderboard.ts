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

export const OFFICIAL_PAGES_ORIGIN = "https://blocky-flap.pages.dev";

export function getLocalTodayDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const LOCAL_STORAGE_KEY = "blocky_flap_daily_leaderboard";
const GLOBAL_CACHE_KEY = "blocky_flap_global_cache_v2";
const PLAYER_TAG_KEY = "blocky_flap_player_tag";

export function getLastPlayerTag(): string {
  try {
    const saved = localStorage.getItem(PLAYER_TAG_KEY);
    if (saved && saved.length > 0) return saved.slice(0, 3).toUpperCase();
  } catch {
    // ignore
  }
  return "AAA";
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

// ================= CLOUDFLARE D1 GLOBAL LEADERBOARD (TOP 100) =================

export function getCachedGlobalLeaderboard(): GlobalLeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(GLOBAL_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return [];
}

/**
 * Returns primary & fallback endpoints for Cloudflare D1 Leaderboard
 */
function getLeaderboardCandidateUrls(): string[] {
  const isPagesHost = typeof window !== "undefined" && window.location.hostname.includes("pages.dev");
  if (isPagesHost) {
    return ["/api/leaderboard", `${OFFICIAL_PAGES_ORIGIN}/api/leaderboard`];
  }
  return [`${OFFICIAL_PAGES_ORIGIN}/api/leaderboard`, "/api/leaderboard"];
}

/**
 * Fetches Top 100 global high scores from Cloudflare D1 Backend
 */
export async function fetchGlobalLeaderboard(): Promise<{
  entries: GlobalLeaderboardEntry[];
  isOffline: boolean;
}> {
  const candidates = getLeaderboardCandidateUrls();

  for (const url of candidates) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3500);

      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
        mode: "cors",
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.leaderboard)) {
          const top100: GlobalLeaderboardEntry[] = data.leaderboard.slice(0, 100);
          try {
            localStorage.setItem(GLOBAL_CACHE_KEY, JSON.stringify(top100));
          } catch {
            // ignore
          }
          return { entries: top100, isOffline: false };
        }
      }
    } catch {
      // try next candidate
    }
  }

  return {
    entries: getCachedGlobalLeaderboard(),
    isOffline: true,
  };
}

/**
 * Submits high score to Cloudflare D1 Global Leaderboard
 */
export async function submitGlobalScore(
  name: string,
  score: number
): Promise<{
  success: boolean;
  rank: number | null;
  entries: GlobalLeaderboardEntry[];
  isOffline: boolean;
}> {
  const cleanName = (name.trim().slice(0, 3).toUpperCase() || "AAA");
  setLastPlayerTag(cleanName);

  const candidates = getLeaderboardCandidateUrls();

  for (const url of candidates) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ name: cleanName, score }),
        signal: controller.signal,
        mode: "cors",
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.leaderboard)) {
          const top100 = data.leaderboard.slice(0, 100);
          try {
            localStorage.setItem(GLOBAL_CACHE_KEY, JSON.stringify(top100));
          } catch {
            // ignore
          }
          return {
            success: true,
            rank: data.rank ?? null,
            entries: top100,
            isOffline: false,
          };
        }
      }
    } catch {
      // try next candidate
    }
  }

  // Offline fallback handling: update local cache
  const cached = [...getCachedGlobalLeaderboard()];
  const offlineEntry: GlobalLeaderboardEntry = {
    id: "off-" + Date.now(),
    name: cleanName,
    score,
    date: getLocalTodayDateString(),
  };
  cached.push(offlineEntry);
  cached.sort((a, b) => b.score - a.score);
  const top100 = cached.slice(0, 100);
  try {
    localStorage.setItem(GLOBAL_CACHE_KEY, JSON.stringify(top100));
  } catch {
    // ignore
  }

  const rankIdx = top100.findIndex((e) => e.name === cleanName && e.score === score);
  const rank = rankIdx !== -1 ? rankIdx + 1 : null;

  return {
    success: true,
    rank,
    entries: top100,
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

  const candidates = getLeaderboardCandidateUrls();
  for (const url of candidates) {
    try {
      // 1. Try POST with action: clear
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear" }),
        mode: "cors",
      });
      if (res.ok) {
        const data = await res.json();
        return Array.isArray(data.leaderboard) ? data.leaderboard : [];
      }
    } catch {
      // try delete
    }

    try {
      // 2. Try DELETE
      const delRes = await fetch(url, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        mode: "cors",
      });
      if (delRes.ok) {
        const data = await delRes.json();
        return Array.isArray(data.leaderboard) ? data.leaderboard : [];
      }
    } catch {
      // try next candidate
    }
  }

  return [];
}
