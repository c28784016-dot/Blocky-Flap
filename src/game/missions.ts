import { getLocalTodayDateString } from './leaderboard';

export type MissionId = 'rotate_10' | 'score_5' | 'games_3';

export interface MissionBadge {
  id: MissionId;
  icon: string;
  nameKey: 'badgeSpinner' | 'badgeMarksman' | 'badgeSurvivor';
  glowColor: string;
  bgGlow: string;
}

export interface MissionDefinition {
  id: MissionId;
  target: number;
  titleKey: 'missionRotateTitle' | 'missionScoreTitle' | 'missionGamesTitle';
  descKey: 'missionRotateDesc' | 'missionScoreDesc' | 'missionGamesDesc';
  badge: MissionBadge;
}

export const MISSION_DEFINITIONS: MissionDefinition[] = [
  {
    id: 'rotate_10',
    target: 10,
    titleKey: 'missionRotateTitle',
    descKey: 'missionRotateDesc',
    badge: {
      id: 'rotate_10',
      icon: '⚡',
      nameKey: 'badgeSpinner',
      glowColor: '#facc15',
      bgGlow: 'rgba(250, 204, 21, 0.25)',
    },
  },
  {
    id: 'score_5',
    target: 5,
    titleKey: 'missionScoreTitle',
    descKey: 'missionScoreDesc',
    badge: {
      id: 'score_5',
      icon: '🎯',
      nameKey: 'badgeMarksman',
      glowColor: '#06b6d4',
      bgGlow: 'rgba(6, 182, 212, 0.25)',
    },
  },
  {
    id: 'games_3',
    target: 3,
    titleKey: 'missionGamesTitle',
    descKey: 'missionGamesDesc',
    badge: {
      id: 'games_3',
      icon: '🏆',
      nameKey: 'badgeSurvivor',
      glowColor: '#f43f5e',
      bgGlow: 'rgba(244, 63, 94, 0.25)',
    },
  },
];

export interface StoredMissionData {
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface DailyMissionsStorage {
  date: string; // YYYY-MM-DD
  missions: Record<MissionId, StoredMissionData>;
}

const STORAGE_KEY = 'blocky_flap_daily_missions_v1';

function getDefaultStorage(today: string): DailyMissionsStorage {
  return {
    date: today,
    missions: {
      rotate_10: { progress: 0, completed: false, claimed: false },
      score_5: { progress: 0, completed: false, claimed: false },
      games_3: { progress: 0, completed: false, claimed: false },
    },
  };
}

export function loadDailyMissions(): DailyMissionsStorage {
  const today = getLocalTodayDateString();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: DailyMissionsStorage = JSON.parse(raw);
      if (parsed.date === today && parsed.missions) {
        // Validate each mission exists
        const missions: Record<MissionId, StoredMissionData> = {
          rotate_10: parsed.missions.rotate_10 || { progress: 0, completed: false, claimed: false },
          score_5: parsed.missions.score_5 || { progress: 0, completed: false, claimed: false },
          games_3: parsed.missions.games_3 || { progress: 0, completed: false, claimed: false },
        };
        return { date: today, missions };
      }
    }
  } catch {
    // ignore
  }

  // New day or first load
  const def = getDefaultStorage(today);
  saveDailyMissions(def);
  return def;
}

export function saveDailyMissions(data: DailyMissionsStorage) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

/**
 * Record a game played.
 */
export function recordGamePlayed(prev: DailyMissionsStorage): { next: DailyMissionsStorage; newlyCompleted: MissionId[] } {
  const today = getLocalTodayDateString();
  const current = prev.date === today ? prev : getDefaultStorage(today);
  const newlyCompleted: MissionId[] = [];

  const mGames = { ...current.missions.games_3 };
  mGames.progress = Math.min(3, mGames.progress + 1);
  if (mGames.progress >= 3 && !mGames.completed) {
    mGames.completed = true;
    newlyCompleted.push('games_3');
  }

  const next: DailyMissionsStorage = {
    ...current,
    missions: {
      ...current.missions,
      games_3: mGames,
    },
  };
  saveDailyMissions(next);
  return { next, newlyCompleted };
}

/**
 * Record single run rotation stats.
 */
export function recordRunRotates(
  prev: DailyMissionsStorage,
  rotatesCount: number
): { next: DailyMissionsStorage; newlyCompleted: MissionId[] } {
  const today = getLocalTodayDateString();
  const current = prev.date === today ? prev : getDefaultStorage(today);
  const newlyCompleted: MissionId[] = [];

  const mRotate = { ...current.missions.rotate_10 };
  if (rotatesCount > mRotate.progress) {
    mRotate.progress = Math.min(10, rotatesCount);
  }
  if (mRotate.progress >= 10 && !mRotate.completed) {
    mRotate.completed = true;
    newlyCompleted.push('rotate_10');
  }

  const next: DailyMissionsStorage = {
    ...current,
    missions: {
      ...current.missions,
      rotate_10: mRotate,
    },
  };
  saveDailyMissions(next);
  return { next, newlyCompleted };
}

/**
 * Record single run score.
 */
export function recordRunScore(
  prev: DailyMissionsStorage,
  score: number
): { next: DailyMissionsStorage; newlyCompleted: MissionId[] } {
  const today = getLocalTodayDateString();
  const current = prev.date === today ? prev : getDefaultStorage(today);
  const newlyCompleted: MissionId[] = [];

  const mScore = { ...current.missions.score_5 };
  if (score > mScore.progress) {
    mScore.progress = Math.min(5, score);
  }
  if (mScore.progress >= 5 && !mScore.completed) {
    mScore.completed = true;
    newlyCompleted.push('score_5');
  }

  const next: DailyMissionsStorage = {
    ...current,
    missions: {
      ...current.missions,
      score_5: mScore,
    },
  };
  saveDailyMissions(next);
  return { next, newlyCompleted };
}

/**
 * Claim badge for a mission.
 */
export function claimMissionReward(prev: DailyMissionsStorage, id: MissionId): DailyMissionsStorage {
  const today = getLocalTodayDateString();
  const current = prev.date === today ? prev : getDefaultStorage(today);
  const m = current.missions[id];
  if (!m || !m.completed || m.claimed) {
    return current;
  }

  const next: DailyMissionsStorage = {
    ...current,
    missions: {
      ...current.missions,
      [id]: {
        ...m,
        claimed: true,
      },
    },
  };
  saveDailyMissions(next);
  return next;
}
