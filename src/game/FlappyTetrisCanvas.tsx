import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Settings,
  X,
  Globe,
  Palette,
  Volume2,
  VolumeX,
  Check,
  Send,
  Trash2,
  RotateCcw,
  HelpCircle,
  Home,
  BookOpen,
  Shield,
  FileText,
  Music,
  Layers,
  AlertTriangle,
  WifiOff,
  RefreshCw,
} from 'lucide-react';

const APP_VERSION_STORAGE_KEY = 'blocky_flap_app_version';
const APP_RELOADED_SESSION_KEY = 'blocky_flap_reloaded_version';
import { sound, BGM_TRACK_OPTIONS, BgmTrackId } from './audio';
import {
  CELL_SIZE,
  TETROMINOES,
  SHAPE_KEYS,
  TetrominoType,
  isRotationMatching,
  getRandomRotation,
} from './tetrisData';
import { Language, Translations, TRANSLATIONS, LANGUAGE_OPTIONS } from './i18n';
import { NeonThemeId, NeonTheme, NEON_THEMES, THEME_OPTIONS } from './themes';
import {
  getDailyLeaderboard,
  submitDailyScore,
  getLocalTodayDateString,
  fetchGlobalLeaderboard,
  submitGlobalScore,
  getLastPlayerTag,
  GlobalLeaderboardEntry,
  getCachedGlobalLeaderboard,
  clearGlobalLeaderboard,
} from './leaderboard';
import {
  DailyMissionsStorage,
  loadDailyMissions,
  recordGamePlayed,
  recordRunRotates,
  recordRunScore,
  claimMissionReward,
  MISSION_DEFINITIONS,
  MissionId,
} from './missions';
import { DailyMissionsModal } from './DailyMissionsModal';
import { canShowPostScoreVideoAd, markPostScoreAdShown } from './interstitialAd';
import { DailyMissionsCard } from './DailyMissionsCard';
import { LegalModal } from './LegalModal';
import { RewardedAdVideoModal } from './RewardedAdVideoModal';
import {
  drawCyberpunkBackground,
  BackgroundThemeId,
  BACKGROUND_THEME_OPTIONS,
  invalidateBackgroundCache,
} from './cyberpunkBackground';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  color: string;
  size: number;
  type?: 'spark' | 'block';
}

interface FloatingText {
  text: string;
  subtext?: string;
  x: number;
  y: number;
  color: string;
  life: number;
}

export interface Obstacle {
  x: number;
  width: number;
  gapY: number;
  gapHalfHeight?: number;
  baseGapY?: number;
  oscAmp?: number;
  oscSpeed?: number;
  oscPhase?: number;
  shape: TetrominoType;
  targetRotation: number;
  passed: boolean;
}

const DEFAULT_OBSTACLE_SPACING = 390;
const WALL_BRICK_SIZE = 18; // Sleeker 3D wall bricks (3 columns = 54px width)

function getObstacleSpacing(score: number): number {
  if (score < 4) return 405; // Generous breathing room on game start
  if (score < 10) return 380;
  if (score < 20) return 360;
  if (score < 35) return 345;
  if (score < 60) return 330;
  return 320;
}

function getGapHalfHeight(score: number): number {
  if (score < 4) return 64;    // Gap height 128px (plenty of clearance for 18px cells)
  if (score < 10) return 60;   // Gap height 120px
  if (score < 20) return 56;   // Gap height 112px
  if (score < 35) return 52;   // Gap height 104px
  if (score < 55) return 48;   // Gap height 96px
  return 46;                   // Gap height 92px (tight & thrilling, yet 100% passable for all 18px blocks)
}

function getSpeedForScore(score: number): number {
  if (score <= 0) return 1.95;
  // Incremental piecewise speed scaling based on player score so every score gain makes walls noticeably faster
  let speed = 1.95;
  const s1 = Math.min(score, 5);
  speed += s1 * 0.08; // Score 1..5 -> up to 2.35x

  if (score > 5) {
    const s2 = Math.min(score - 5, 10);
    speed += s2 * 0.055; // Score 6..15 -> up to 2.90x
  }
  if (score > 15) {
    const s3 = Math.min(score - 15, 20);
    speed += s3 * 0.035; // Score 16..35 -> up to 3.60x
  }
  if (score > 35) {
    const s4 = Math.min(score - 35, 35);
    speed += s4 * 0.022; // Score 36..70 -> up to 4.37x
  }
  if (score > 70) {
    const s5 = Math.min(score - 70, 60);
    speed += s5 * 0.012; // Score 71..130 -> up to 5.09x
  }
  if (score > 130) {
    const s6 = score - 130;
    speed += s6 * 0.005; // Score 131+ -> scales up to 5.75x cap
  }

  return parseFloat(Math.min(5.75, speed).toFixed(2));
}

function getWallVerticalSpeedForScore(score: number): number {
  if (score < 3) return 0;
  return parseFloat(Math.min(0.088, 0.024 + score * 0.00085).toFixed(4));
}

function getDifficultyTier(score: number): number {
  if (score < 3) return 1;
  if (score < 10) return 2;
  if (score < 20) return 3;
  if (score < 35) return 4;
  if (score < 55) return 5;
  if (score < 85) return 6;
  if (score < 125) return 7;
  return 8;
}

function getTierBadgeText(tier: number, t: Translations): { title: string; subtitle: string; color: string } {
  switch (tier) {
    case 2:
      return { title: '⚡ LEVEL 2', subtitle: t.speedUpAlert || 'SPEED UP!', color: '#38bdf8' };
    case 3:
      return { title: '⚡ LEVEL 3', subtitle: 'FASTER WALLS!', color: '#34d399' };
    case 4:
      return { title: '🔥 LEVEL 4', subtitle: 'MOVING WALLS!', color: '#fbbf24' };
    case 5:
      return { title: '🔥 LEVEL 5', subtitle: 'HYPER SPEED!', color: '#f97316' };
    case 6:
      return { title: '💀 LEVEL 6', subtitle: 'EXTREME MODE!', color: '#ec4899' };
    case 7:
      return { title: '⚡ LEVEL 7', subtitle: 'OVERDRIVE!', color: '#a855f7' };
    case 8:
    default:
      return { title: '👑 LEVEL 8', subtitle: 'GODSPEED MASTER!', color: '#f43f5e' };
  }
}

function getShapeForScore(score: number, prevShape?: TetrominoType, isLocked?: boolean): TetrominoType {
  if (isLocked && prevShape) return prevShape;
  if (score < 4) return 'O';
  if (score < 8) return 'I';
  if (score < 13) return 'T';
  if (score < 19) return 'L';
  if (score < 26) return 'J';
  if (score < 34) return 'S';
  if (score < 43) return 'Z';
  // After score 43, morph to a fresh shape every 4 gates cleared
  if (score % 4 === 0 && prevShape) {
    const pool: TetrominoType[] = ['T', 'L', 'J', 'S', 'Z', 'I', 'O'];
    const choices = pool.filter((k) => k !== prevShape);
    return choices[Math.floor(Math.random() * choices.length)];
  }
  return prevShape || 'T';
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
}

function draw3DTetrisBrick(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  isOpening: boolean,
  row = 0,
  col = 0,
  theme?: any
) {
  const isAlt = (col + row) % 2 === 0;
  let bgFill: string;
  let topHighlight: string;
  let leftHighlight: string;
  let botShadow: string;
  let rightShadow: string;
  let innerFill: string;
  let innerShine: string;

  if (isOpening) {
    bgFill = isAlt ? "#063821" : "#042a19";
    topHighlight = "rgba(52, 211, 153, 0.95)";
    leftHighlight = "rgba(52, 211, 153, 0.75)";
    botShadow = "#021a0f";
    rightShadow = "#010f09";
    innerFill = "#0a4b2c";
    innerShine = "rgba(52, 211, 153, 0.28)";
  } else {
    bgFill = isAlt ? "#380a0a" : "#270505";
    topHighlight = "rgba(244, 63, 94, 0.95)";
    leftHighlight = "rgba(244, 63, 94, 0.75)";
    botShadow = "#1b0303";
    rightShadow = "#100202";
    innerFill = "#4c0d0d";
    innerShine = "rgba(244, 63, 94, 0.28)";
  }

  ctx.fillStyle = bgFill;
  ctx.fillRect(x, y, w, h);

  // Top highlight
  ctx.fillStyle = topHighlight;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - 3, y + 3);
  ctx.lineTo(x + 3, y + 3);
  ctx.closePath();
  ctx.fill();

  // Left highlight
  ctx.fillStyle = leftHighlight;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 3, y + 3);
  ctx.lineTo(x + 3, y + h - 3);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();

  // Bottom shadow
  ctx.fillStyle = botShadow;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x + 3, y + h - 3);
  ctx.lineTo(x + w - 3, y + h - 3);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();

  // Right shadow
  ctx.fillStyle = rightShadow;
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w - 3, y + h - 3);
  ctx.lineTo(x + w - 3, y + 3);
  ctx.closePath();
  ctx.fill();

  if (w > 6 && h > 6) {
    ctx.fillStyle = innerFill;
    ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
    ctx.fillStyle = innerShine;
    ctx.fillRect(x + 4, y + 4, Math.max(1, w - 8), 2);
  }

  ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x, y, w, h);
}

export interface ShieldPowerup {
  id: number;
  x: number;
  y: number;
  baseY: number;
  radius: number;
  collected: boolean;
}

export interface GameEngineState {
  gameState: "START" | "PLAYING" | "PAUSED" | "GAMEOVER";
  score: number;
  frames: number;
  speed: number;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    gravity: number;
    jump: number;
    shape: TetrominoType;
    rotation: number;
    angle: number;
  };
  obstacles: Obstacle[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  screenShake: number;
  morphGrace: number;
  rotatesThisRun: number;
  combo: number;
  comboFlash: number;
  maxComboThisRun: number;
  isFastFalling: boolean;
  speedTier: number;
  bgScrollNear: number;
  bgScrollFar: number;
  bgScrollDust: number;
  bgScrollSkylineFar: number;
  bgScrollSkylineMid: number;
  bgScrollStreak: number;
  bgCamY: number;
  bgBirdScrollX: number;
  wallOffsetY: number;
  bgTunnelOffsetY: number;
  whiteFlash: number;
  displayedProgress: number;
  highScoreFlashTriggered: boolean;
  shieldPowerups: ShieldPowerup[];
  shieldActive: boolean;
  shieldTimer: number;
  shieldMaxTimer: number;
}

export function FlappyTetrisCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Language state
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem("blocky_flap_lang");
      if (saved === "fil" || saved === "tl" || saved === "en" || saved === "es" || saved === "ja") {
        return (saved === "tl" ? "fil" : saved) as Language;
      }
    } catch {
      // ignore
    }
    return "en";
  });
  const t = TRANSLATIONS[lang];

  // Neon Theme state
  const [themeId, setThemeId] = useState<NeonThemeId>(() => {
    try {
      const explicit = localStorage.getItem("blocky_flap_theme_explicit");
      if (explicit === "toxic" || explicit === "midnight" || explicit === "cyberpunk") return explicit;
      const saved = localStorage.getItem("blocky_flap_theme");
      if (saved === "midnight" || saved === "toxic") return saved;
    } catch {
      // ignore
    }
    return "toxic";
  });
  const currentTheme = NEON_THEMES[themeId];
  const themeRef = useRef<NeonTheme>(currentTheme);
  useEffect(() => {
    themeRef.current = NEON_THEMES[themeId];
  }, [themeId]);

  const selectTheme = (id: NeonThemeId) => {
    setThemeId(id);
    themeRef.current = NEON_THEMES[id];
    try {
      localStorage.setItem("blocky_flap_theme", id);
      localStorage.setItem("blocky_flap_theme_explicit", id);
    } catch {
      // ignore
    }
  };

  const cycleTheme = () => {
    const list: NeonThemeId[] = ["toxic", "midnight", "cyberpunk"];
    const idx = list.indexOf(themeId);
    const next = list[(idx + 1) % list.length];
    selectTheme(next);
  };

  // Background Theme state (Default: Deep Cosmos)
  const [bgTheme, setBgTheme] = useState<BackgroundThemeId>(() => {
    try {
      const explicit = localStorage.getItem("blocky_flap_bg_theme_explicit");
      if (
        explicit === "deep_cosmos" ||
        explicit === "floating_tetris_3d" ||
        explicit === "tech_blueprint" ||
        explicit === "sunset_80s" ||
        explicit === "cyber_city" ||
        explicit === "cyber_tunnel_3d" ||
        explicit === "neon_highway_3d" ||
        explicit === "cyber_matrix"
      ) {
        return explicit as BackgroundThemeId;
      }
      const saved = localStorage.getItem("blocky_flap_bg_theme");
      // If user had a previously explicitly selected theme other than the old default, keep it
      if (
        saved &&
        saved !== "floating_tetris_3d" &&
        (
          saved === "deep_cosmos" ||
          saved === "tech_blueprint" ||
          saved === "sunset_80s" ||
          saved === "cyber_city" ||
          saved === "cyber_tunnel_3d" ||
          saved === "neon_highway_3d" ||
          saved === "cyber_matrix"
        )
      ) {
        return saved as BackgroundThemeId;
      }
      return "deep_cosmos";
    } catch {
      return "deep_cosmos";
    }
  });
  const bgThemeId = bgTheme;
  const setBgThemeId = setBgTheme;
  const bgThemeRef = useRef<BackgroundThemeId>(bgThemeId);
  useEffect(() => {
    bgThemeRef.current = bgThemeId;
  }, [bgThemeId]);

  const selectBgTheme = (id: BackgroundThemeId) => {
    const target = (id as any) === "classic" ? "cyber_matrix" : id;
    setBgThemeId(target);
    bgThemeRef.current = target;
    try {
      localStorage.setItem("blocky_flap_bg_theme", target);
      localStorage.setItem("blocky_flap_bg_theme_explicit", target);
    } catch {
      // ignore
    }
    sound.playRotate();
  };

  // Leaderboard state
  const [dailyScores, setDailyScores] = useState<number[]>(() => getDailyLeaderboard().scores);
  const [todayRank, setTodayRank] = useState<number | null>(null);
  const [todayDateStr, setTodayDateStr] = useState<string>(() => getLocalTodayDateString());

  // Game lifecycle
  const [gameState, setGameState] = useState<"START" | "PLAYING" | "PAUSED" | "GAMEOVER">("START");
  const [currentScore, setCurrentScore] = useState<number>(0);
  const [finalScore, setFinalScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem("blocky_flap_best") || "0", 10) || 0;
    } catch {
      return 0;
    }
  });
  const highScoreRef = useRef<number>(highScore);
  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);

  const [deathReason, setDeathReason] = useState<"deathWall" | "deathWrongRotation" | "deathCeiling" | "deathGround">("deathWall");
  const [isNewHigh, setIsNewHigh] = useState<boolean>(false);
  const [isShaking, setIsShaking] = useState<boolean>(false);

  // Audio toggles and volume levels
  const [isSoundOn, setIsSoundOn] = useState<boolean>(sound.enabled);
  const [isMusicOn, setIsMusicOn] = useState<boolean>(sound.musicEnabled);
  const [musicTrack, setMusicTrack] = useState<BgmTrackId>(() => sound.musicTrack);
  const [sfxVolume, setSfxVolume] = useState<number>(() => sound.sfxVolume);
  const [bgmVolume, setBgmVolume] = useState<number>(() => sound.bgmVolume);

  // Chosen starting tetromino block
  const [selectedShape, setSelectedShape] = useState<TetrominoType | "MORPH">("MORPH");
  const selectedShapeRef = useRef<TetrominoType | "MORPH">("MORPH");
  selectedShapeRef.current = selectedShape;

  // Active shape displayed in HUD
  const [activeShape, setActiveShape] = useState<TetrominoType>("O");
  const [activeRot, setActiveRot] = useState<number>(0);

  // Fullscreen support
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    const updateFsState = () => {
      const isFs = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      setIsFullscreen(isFs);
    };
    document.addEventListener("fullscreenchange", updateFsState);
    document.addEventListener("webkitfullscreenchange", updateFsState);
    document.addEventListener("mozfullscreenchange", updateFsState);
    document.addEventListener("MSFullscreenChange", updateFsState);
    return () => {
      document.removeEventListener("fullscreenchange", updateFsState);
      document.removeEventListener("webkitfullscreenchange", updateFsState);
      document.removeEventListener("mozfullscreenchange", updateFsState);
      document.removeEventListener("MSFullscreenChange", updateFsState);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      ) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if ((document as any).webkitExitFullscreen) await (document as any).webkitExitFullscreen();
        else if ((document as any).mozCancelFullScreen) await (document as any).mozCancelFullScreen();
        else if ((document as any).msExitFullscreen) await (document as any).msExitFullscreen();
        setIsFullscreen(false);
      } else {
        const el = containerRef.current || document.documentElement;
        if (el.requestFullscreen) await el.requestFullscreen();
        else if ((el as any).webkitRequestFullscreen) await (el as any).webkitRequestFullscreen();
        else if ((el as any).mozRequestFullScreen) await (el as any).mozRequestFullScreen();
        else if ((el as any).msRequestFullscreen) await (el as any).msRequestFullscreen();
        setIsFullscreen(true);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  // Combo multiplier state
  const [currentCombo, setCurrentCombo] = useState<number>(1);

  // Instructions & Guide
  const [showControlsGuide, setShowControlsGuide] = useState<boolean>(false);
  const guideTimerRef = useRef<any>(null);
  const [instructionViews, setInstructionViews] = useState<number>(() => {
    try {
      const v = localStorage.getItem("blocky_flap_instruction_views");
      return (v && parseInt(v, 10)) || 0;
    } catch {
      return 0;
    }
  });
  const [isInstructionsExpanded, setIsInstructionsExpanded] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem("blocky_flap_instruction_views");
      return ((v && parseInt(v, 10)) || 0) < 2;
    } catch {
      return true;
    }
  });

  // In-game Toast notification
  const [generalToast, setGeneralToast] = useState<string | null>(null);
  const [generalToastType, setGeneralToastType] = useState<"info" | "success" | "warning" | "error">("info");
  const toastType = generalToastType;
  const setToastType = setGeneralToastType;
  const toastTimerRef = useRef<any>(null);
  const showToastMessage = useCallback((msg: string, type: "info" | "success" | "warning" | "error" = "info", dur = 3500) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setGeneralToast(msg);
    setToastType(type);
    toastTimerRef.current = setTimeout(() => {
      setGeneralToast(null);
    }, dur);
  }, []);

  // Fast Fall & Speed HUD state
  const [isFastFalling, setIsFastFalling] = useState<boolean>(false);
  const [currentSpeed, setCurrentSpeed] = useState<number>(1.95);

  // Active Invincibility Shield Barrier state
  const [isShieldActive, setIsShieldActive] = useState<boolean>(false);
  const [shieldRemainingPct, setShieldRemainingPct] = useState<number>(1);

  // Play count & GameOver count tracking
  const [playCount, setPlayCount] = useState<number>(() => {
    try {
      const val = localStorage.getItem("blocky_flap_game_over_count");
      return (val && parseInt(val, 10)) || 0;
    } catch {
      return 0;
    }
  });
  const playCountRef = useRef<number>(playCount);
  const gameOverCountRef = useRef<number>(playCount);

  // Remove Ads Pass check
  const hasRemoveAdsPassRef = useRef<boolean>(
    (() => {
      try {
        return localStorage.getItem("blocky_flap_remove_ads_pass") === "true";
      } catch {
        return false;
      }
    })()
  );

  // Standalone PWA detection
  const [isStandaloneMode, setIsStandaloneMode] = useState<boolean>(() => {
    try {
      return (
        window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: fullscreen)").matches ||
        (window.navigator as any).standalone === true
      );
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      const m1 = window.matchMedia("(display-mode: standalone)");
      const m2 = window.matchMedia("(display-mode: fullscreen)");
      const update = () => {
        setIsStandaloneMode(m1.matches || m2.matches || (window.navigator as any).standalone === true);
      };
      m1.addEventListener?.("change", update);
      m2.addEventListener?.("change", update);
      window.addEventListener("resize", update);
      return () => {
        m1.removeEventListener?.("change", update);
        m2.removeEventListener?.("change", update);
        window.removeEventListener("resize", update);
      };
    } catch {
      // ignore
    }
  }, []);

  // VAST 3.0 Video Ad Integration states
  const [hasRevivedThisRun, setHasRevivedThisRun] = useState<boolean>(false);
  const hasRevivedThisRunRef = useRef<boolean>(false);
  const [isVideoAdOpen, setIsVideoAdOpen] = useState<boolean>(false);
  const [videoAdRewardType, setVideoAdRewardType] = useState<"revive" | "playAgain" | "interstitial">("revive");
  const adMode: "live" = "live";
  const [adAlertPrompt, setAdAlertPrompt] = useState<{
    isOpen: boolean;
    type: 'offline' | 'error';
    title: string;
    message: string;
    onRetry?: () => void;
  } | null>(null);

  // Synced dataset on document.body for clean HUD & ref for async guards
  const gameStateRef = useRef<"START" | "PLAYING" | "PAUSED" | "GAMEOVER">(gameState);
  gameStateRef.current = gameState;

  useEffect(() => {
    try {
      document.body.dataset.gameState = gameState;
    } catch {
      // ignore
    }
  }, [gameState]);

  // Safe optional app update check (ONLY on Title Screen or Game Over, never during gameplay)
  const [currentAppVersion, setCurrentAppVersion] = useState<string>(() => {
    try {
      return localStorage.getItem(APP_VERSION_STORAGE_KEY) || "1.0.2";
    } catch {
      return "1.0.2";
    }
  });
  const [availableUpdateVersion, setAvailableUpdateVersion] = useState<string | null>(null);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState<boolean>(false);
  const [updateCheckMessage, setUpdateCheckMessage] = useState<string | null>(null);
  const [isApplyingUpdate, setIsApplyingUpdate] = useState<boolean>(false);
  const isReloadingUpdateRef = useRef<boolean>(false);

  const evaluateFetchedVersion = useCallback((latestVersion: string) => {
    let savedVersion: string | null = null;
    let reloadedVersion: string | null = null;
    try {
      savedVersion = localStorage.getItem(APP_VERSION_STORAGE_KEY);
      reloadedVersion = sessionStorage.getItem(APP_RELOADED_SESSION_KEY);
    } catch {
      return false;
    }

    if (!savedVersion) {
      try {
        localStorage.setItem(APP_VERSION_STORAGE_KEY, latestVersion);
      } catch {
        // ignore storage errors
      }
      setCurrentAppVersion(latestVersion);
      setAvailableUpdateVersion(null);
      return false;
    }

    setCurrentAppVersion(savedVersion);

    if (savedVersion !== latestVersion) {
      if (reloadedVersion === latestVersion) {
        try {
          localStorage.setItem(APP_VERSION_STORAGE_KEY, latestVersion);
        } catch {
          // ignore storage errors
        }
        setCurrentAppVersion(latestVersion);
        setAvailableUpdateVersion(null);
        return false;
      }
      setAvailableUpdateVersion(latestVersion);
      return true;
    } else {
      setAvailableUpdateVersion(null);
      return false;
    }
  }, []);

  useEffect(() => {
    if (gameState !== "START" && gameState !== "GAMEOVER") {
      return;
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return;
    }

    const controller = new AbortController();
    let isCancelled = false;

    const checkForAppUpdate = async () => {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, {
          cache: "no-store",
          headers: {
            "Cache-Control": "no-cache, no-store, must-revalidate",
            Pragma: "no-cache",
          },
          signal: controller.signal,
        });
        if (!res.ok) return;

        const data = await res.json();
        const latestVersion = typeof data?.version === "string" ? data.version.trim() : "";
        if (!latestVersion || isCancelled) return;

        // Never update UI or trigger anything if player entered active gameplay
        if (gameStateRef.current !== "START" && gameStateRef.current !== "GAMEOVER") {
          return;
        }

        evaluateFetchedVersion(latestVersion);
      } catch {
        // Ignore network/abort/parse errors silently so gameplay is never interrupted
      }
    };

    checkForAppUpdate();

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [gameState, evaluateFetchedVersion]);

  const handleManualCheckUpdate = useCallback(async () => {
    if (gameStateRef.current === "PLAYING" || isCheckingUpdate) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setUpdateCheckMessage("Offline - connect to check updates");
      return;
    }

    setIsCheckingUpdate(true);
    setUpdateCheckMessage(null);
    try {
      const res = await fetch(`/version.json?t=${Date.now()}`, {
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          Pragma: "no-cache",
        },
      });
      if (!res.ok) {
        setUpdateCheckMessage("Could not check updates");
        return;
      }
      const data = await res.json();
      const latestVersion = typeof data?.version === "string" ? data.version.trim() : "";
      if (!latestVersion) {
        setUpdateCheckMessage("Invalid version info");
        return;
      }
      const hasUpdate = evaluateFetchedVersion(latestVersion);
      if (!hasUpdate) {
        setUpdateCheckMessage(`Up to date (v${latestVersion})`);
      }
    } catch {
      setUpdateCheckMessage("Could not check updates");
    } finally {
      setIsCheckingUpdate(false);
    }
  }, [isCheckingUpdate, evaluateFetchedVersion]);

  const handleApplyAppUpdate = useCallback(async () => {
    if (isReloadingUpdateRef.current) return;
    if (gameStateRef.current === "PLAYING") return;

    isReloadingUpdateRef.current = true;
    setIsApplyingUpdate(true);

    if (availableUpdateVersion) {
      try {
        localStorage.setItem(APP_VERSION_STORAGE_KEY, availableUpdateVersion);
        sessionStorage.setItem(APP_RELOADED_SESSION_KEY, availableUpdateVersion);
      } catch {
        // ignore storage errors
      }
    }

    try {
      const cleanupTasks: Promise<unknown>[] = [];

      if (typeof window !== "undefined" && "caches" in window) {
        cleanupTasks.push(
          window.caches
            .keys()
            .then((keys) => Promise.all(keys.map((key) => window.caches.delete(key))))
            .catch(() => {})
        );
      }

      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        cleanupTasks.push(
          navigator.serviceWorker
            .getRegistrations()
            .then((registrations) =>
              Promise.all(
                registrations.map(async (reg) => {
                  try {
                    reg.waiting?.postMessage({ type: "CLEAR_CACHE" });
                    reg.waiting?.postMessage({ type: "SKIP_WAITING" });
                    reg.active?.postMessage({ type: "CLEAR_CACHE" });
                    reg.active?.postMessage({ type: "SKIP_WAITING" });
                    await reg.update();
                  } catch {
                    // ignore SW errors
                  }
                })
              )
            )
            .catch(() => {})
        );
      }

      await Promise.race([
        Promise.allSettled(cleanupTasks),
        new Promise((resolve) => setTimeout(resolve, 900)),
      ]);
    } catch {
      // ignore cleanup errors
    }

    window.location.reload();
  }, [availableUpdateVersion]);

  // Audio background music sync
  useEffect(() => {
    if (isVideoAdOpen) {
      sound.pauseBgm();
      return;
    }
    if (gameState === "PLAYING") {
      sound.startBgm();
    } else if (gameState === "PAUSED") {
      sound.pauseBgm();
    } else if (gameState === "GAMEOVER") {
      sound.stopBgm();
    }
  }, [gameState, isVideoAdOpen]);

  useEffect(() => {
    return () => {
      sound.stopBgm();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (guideTimerRef.current) clearTimeout(guideTimerRef.current);
    };
  }, []);

  // Modals state
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isLegalOpen, setIsLegalOpen] = useState<boolean>(false);
  const [isTop100Expanded, setIsTop100Expanded] = useState<boolean>(false);

  // Daily Missions state
  const [missionsState, setMissionsState] = useState<DailyMissionsStorage>(() => loadDailyMissions());
  const [isMissionsOpen, setIsMissionsOpen] = useState<boolean>(false);
  const [unlockedToast, setUnlockedToast] = useState<{ icon: string; name: string } | null>(null);

  const showBadgeToast = useCallback((icon: string, name: string) => {
    setUnlockedToast({ icon, name });
    sound.playMissionClaim();
    setTimeout(() => {
      setUnlockedToast((prev) => (prev?.name === name ? null : prev));
    }, 3500);
  }, []);

  const handleClaimMission = useCallback(
    (missionId: MissionId) => {
      setMissionsState((prev) => {
        const next = claimMissionReward(prev, missionId);
        const def = MISSION_DEFINITIONS.find((m) => m.id === missionId);
        if (def) {
          showBadgeToast(def.badge.icon, (t as any)[def.badge.nameKey] || "Mission Complete");
        }
        return next;
      });
    },
    [t, showBadgeToast]
  );

  // Global Leaderboard tab & entries
  const [leaderboardTab, setLeaderboardTab] = useState<"local" | "global">("local");
  const [globalEntries, setGlobalEntries] = useState<GlobalLeaderboardEntry[]>(() => getCachedGlobalLeaderboard());
  const [isGlobalOffline, setIsGlobalOffline] = useState<boolean>(false);
  const [isLoadingGlobal, setIsLoadingGlobal] = useState<boolean>(false);

  // Player Tag submission
  const [playerTag, setPlayerTag] = useState<string>(() => getLastPlayerTag());
  const [isSubmittedGlobal, setIsSubmittedGlobal] = useState<boolean>(false);
  const [isSubmittingGlobal, setIsSubmittingGlobal] = useState<boolean>(false);
  const [submittedRank, setSubmittedRank] = useState<number | null>(null);

  // Fetch Cloudflare D1 Top 100 Leaderboard
  const loadGlobalScores = useCallback(async () => {
    setIsLoadingGlobal(true);
    try {
      const res = await fetchGlobalLeaderboard();
      setGlobalEntries(res.entries);
      setIsGlobalOffline(res.isOffline);
    } catch {
      setIsGlobalOffline(true);
    } finally {
      setIsLoadingGlobal(false);
    }
  }, []);

  useEffect(() => {
    const lb = getDailyLeaderboard();
    setDailyScores(lb.scores);
    setTodayDateStr(lb.date);
    loadGlobalScores();
  }, [gameState, loadGlobalScores]);

  // Submit high score to Cloudflare D1 Global Leaderboard
  const handleTagSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSubmittedGlobal || isSubmittingGlobal || finalScore <= 0) return;
    const tag = playerTag.trim().slice(0, 3).toUpperCase() || "AAA";
    setIsSubmittingGlobal(true);
    try {
      const res = await submitGlobalScore(tag, finalScore);
      setGlobalEntries(res.entries);
      setIsGlobalOffline(res.isOffline);
      setSubmittedRank(res.rank);
      setIsSubmittedGlobal(true);
      setLeaderboardTab("global");

      // Post-Score Video Ad placement with 2-minute cooldown & frequency cap
      if (canShowPostScoreVideoAd()) {
        markPostScoreAdShown();
        setVideoAdRewardType("interstitial");
        setIsVideoAdOpen(true);
      }
    } catch {
      setIsGlobalOffline(true);
    } finally {
      setIsSubmittingGlobal(false);
    }
  };

  // Clear global leaderboard on server & client
  const handleClearGlobalLeaderboard = useCallback(async () => {
    setIsLoadingGlobal(true);
    try {
      const cleared = await clearGlobalLeaderboard();
      setGlobalEntries(cleared);
      setGeneralToast(t.leaderboardClearedToast);
      setTimeout(() => setGeneralToast(null), 3000);
    } catch {
      // ignore
    } finally {
      setIsLoadingGlobal(false);
    }
  }, [t.leaderboardClearedToast]);

  const handleResetInstructions = useCallback(() => {
    try {
      localStorage.setItem("blocky_flap_instruction_views", "0");
    } catch {
      // ignore
    }
    setInstructionViews(0);
    setIsInstructionsExpanded(true);
    setGeneralToast(t.instructionsResetToast);
    setTimeout(() => setGeneralToast(null), 3500);
  }, [t.instructionsResetToast]);

  const langRef = useRef<Language>(lang);
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  const handleLanguageSelect = (newLang: Language) => {
    setLang(newLang);
    try {
      localStorage.setItem("blocky_flap_lang", newLang);
    } catch {
      // ignore
    }
  };

  // Physics engine reference
  const engineRef = useRef<GameEngineState>({
    gameState: "START",
    score: 0,
    frames: 0,
    speed: 1.9,
    player: {
      x: 96,
      y: 280,
      vx: 0,
      vy: 0,
      gravity: 0.19,
      jump: -5.5,
      shape: "O",
      rotation: 0,
      angle: 0,
    },
    obstacles: [],
    particles: [],
    floatingTexts: [],
    screenShake: 0,
    morphGrace: 0,
    rotatesThisRun: 0,
    combo: 1,
    comboFlash: 0,
    maxComboThisRun: 1,
    isFastFalling: false,
    speedTier: 1,
    bgScrollNear: 0,
    bgScrollFar: 0,
    bgScrollDust: 0,
    bgScrollSkylineFar: 0,
    bgScrollSkylineMid: 0,
    bgScrollStreak: 0,
    bgCamY: 0,
    bgBirdScrollX: 0,
    wallOffsetY: 0,
    bgTunnelOffsetY: 0,
    whiteFlash: 0,
    displayedProgress: 0,
    highScoreFlashTriggered: false,
    shieldPowerups: [],
    shieldActive: false,
    shieldTimer: 0,
    shieldMaxTimer: 750,
  });

  const toggleSound = () => {
    const next = !isSoundOn;
    sound.setEnabled(next);
    setIsSoundOn(next);
    setSfxVolume(sound.sfxVolume);
    if (next) sound.playRotate();
  };

  const toggleMusic = () => {
    const next = !isMusicOn;
    sound.setMusicEnabled(next);
    setIsMusicOn(sound.musicEnabled);
    setMusicTrack(sound.musicTrack);
    setBgmVolume(sound.bgmVolume);
  };

  const handleSelectMusicTrack = (trackId: BgmTrackId) => {
    sound.setMusicTrack(trackId);
    setMusicTrack(sound.musicTrack);
    setIsMusicOn(sound.musicEnabled);
    setBgmVolume(sound.bgmVolume);
  };

  const handleSfxVolumeChange = (newVol: number) => {
    sound.setSfxVolume(newVol);
    setSfxVolume(newVol);
    setIsSoundOn(sound.enabled);
    if (newVol > 0) {
      sound.playRotate();
    }
  };

  const handleBgmVolumeChange = (newVol: number) => {
    sound.setBgmVolume(newVol);
    setBgmVolume(newVol);
    setIsMusicOn(sound.musicEnabled);
    setMusicTrack(sound.musicTrack);
  };

  // Spawn obstacles
  const spawnObstacle = useCallback((xPos: number, scoreIndex: number) => {
    const eng = engineRef.current;
    const prevObs = eng.obstacles[eng.obstacles.length - 1];
    const prevGapY = prevObs ? prevObs.baseGapY || prevObs.gapY : 280;
    let gapY: number;

    if (scoreIndex < 4) {
      const offset = (Math.random() - 0.5) * 70;
      gapY = Math.floor(Math.max(220, Math.min(390, prevGapY + offset)));
    } else {
      const offset = (Math.random() - 0.5) * 100;
      gapY = Math.floor(Math.max(195, Math.min(425, prevGapY + offset)));
    }

    const currentShape: TetrominoType = eng.player.shape || "O";
    const targetRot = getRandomRotation(currentShape);
    const gapHalfH = getGapHalfHeight(scoreIndex);
    const spacing = getObstacleSpacing(scoreIndex);

    let oscAmp = 0;
    let oscSpeed = 0;
    let oscPhase = 0;
    if (scoreIndex >= 3) {
      const movingWallChance = Math.min(1, 0.45 + scoreIndex * 0.018);
      if (Math.random() < movingWallChance) {
        oscAmp = Math.min(28, Math.floor(8 + Math.min(18, scoreIndex * 0.24) + Math.random() * 4));
        oscSpeed = getWallVerticalSpeedForScore(scoreIndex);
        oscPhase = Math.random() * Math.PI * 2;
      }
    }

    // In-game floating shield power-ups collected by flying
    if (!eng.shieldActive && eng.shieldPowerups.length === 0 && scoreIndex >= 1 && Math.random() < 0.28) {
      const shieldX = xPos - spacing * 0.45;
      const shieldY = Math.floor(180 + Math.random() * 280);
      eng.shieldPowerups.push({
        id: Date.now() + Math.random(),
        x: shieldX,
        y: shieldY,
        baseY: shieldY,
        radius: 16,
        collected: false,
      });
    }

    eng.obstacles.push({
      x: xPos,
      width: 54,
      gapY,
      baseGapY: gapY,
      gapHalfHeight: gapHalfH,
      shape: currentShape,
      targetRotation: targetRot,
      passed: false,
      oscAmp,
      oscSpeed,
      oscPhase,
    });
  }, []);

  // Jump / Flap
  const flap = useCallback(() => {
    const eng = engineRef.current;
    if (eng.gameState === "PLAYING") {
      eng.player.vy = eng.player.jump;
      eng.player.vx = 2.8;
      eng.bgBirdScrollX += 4.5;
      sound.playFlap();
    }
  }, []);

  // Rotate Tetromino Block
  const rotateBlock = useCallback(() => {
    const eng = engineRef.current;
    if (eng.gameState !== "PLAYING") return;
    eng.player.rotation = (eng.player.rotation + 1) % 4;
    setActiveRot(eng.player.rotation);
    sound.playRotate();
    eng.rotatesThisRun = (eng.rotatesThisRun || 0) + 1;
    const count = eng.rotatesThisRun;
    setMissionsState((prev) => recordRunRotates(prev, count).next);

    const theme = themeRef.current;
    const def = TETROMINOES[eng.player.shape as TetrominoType];
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const spd = 2.2 + Math.random() * 1.5;
      eng.particles.push({
        x: eng.player.x,
        y: eng.player.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.8,
        decay: 0.045,
        color: i % 2 === 0 ? def.color : theme.primaryGlow,
        size: 2.5 + Math.random() * 2.5,
        type: "spark",
      });
    }
  }, []);

  // Fast Fall controls
  const fastFallStart = useCallback(() => {
    const eng = engineRef.current;
    if (eng.gameState === "PLAYING" && !eng.isFastFalling) {
      eng.isFastFalling = true;
      setIsFastFalling(true);
      sound.playFastFall();
    }
  }, []);

  const fastFallEnd = useCallback(() => {
    const eng = engineRef.current;
    eng.isFastFalling = false;
    setIsFastFalling(false);
  }, []);

  // Pause / Resume
  const togglePause = useCallback(() => {
    const eng = engineRef.current;
    if (eng.gameState === "PLAYING") {
      eng.gameState = "PAUSED";
      setGameState("PAUSED");
      sound.playPause();
    } else if (eng.gameState === "PAUSED") {
      eng.gameState = "PLAYING";
      setGameState("PLAYING");
      sound.playResume();
    }
  }, []);

  // Return to main menu
  const returnToStart = useCallback(() => {
    const eng = engineRef.current;
    eng.gameState = "START";
    eng.isFastFalling = false;
    eng.shieldActive = false;
    eng.shieldTimer = 0;
    eng.shieldPowerups = [];
    setIsFastFalling(false);
    setIsShieldActive(false);
    setShieldRemainingPct(1);
    setGameState("START");
  }, []);

  // Game over trigger
  const triggerGameOver = useCallback(
    (reason: "deathWall" | "deathWrongRotation" | "deathCeiling" | "deathGround") => {
      const eng = engineRef.current;
      eng.gameState = "GAMEOVER";
      sound.playGameOver();
      eng.screenShake = 24;
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);

      const sc = eng.score;
      setFinalScore(sc);
      setDeathReason(reason);

      const dailyRes = submitDailyScore(sc);
      setDailyScores(dailyRes.scores);
      setTodayRank(dailyRes.rank);

      setMissionsState((prev) => recordRunScore(recordGamePlayed(prev).next, sc).next);

      setHighScore((prev) => {
        if (sc > prev) {
          setIsNewHigh(true);
          try {
            localStorage.setItem("blocky_flap_best", sc.toString());
          } catch {
            // ignore
          }
          return sc;
        }
        setIsNewHigh(false);
        return prev;
      });

      const theme = themeRef.current;
      const def = TETROMINOES[eng.player.shape as TetrominoType];
      for (let i = 0; i < 35; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 6;
        eng.particles.push({
          x: eng.player.x,
          y: eng.player.y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 1,
          decay: 0.02 + Math.random() * 0.03,
          color: Math.random() > 0.4 ? def.color : theme.sparkPalette[Math.floor(Math.random() * theme.sparkPalette.length)],
          size: 4 + Math.random() * 6,
          type: "block",
        });
      }

      eng.combo = 1;
      eng.comboFlash = 0;
      eng.isFastFalling = false;
      setIsFastFalling(false);
      setCurrentCombo(1);

      if (guideTimerRef.current) {
        clearTimeout(guideTimerRef.current);
        guideTimerRef.current = null;
      }
      setShowControlsGuide(false);

      setIsSubmittedGlobal(false);
      setSubmittedRank(null);
      loadGlobalScores();

      gameOverCountRef.current += 1;
      const nextPlayCount = playCountRef.current + 1;
      playCountRef.current = nextPlayCount;
      setPlayCount(nextPlayCount);
      try {
        localStorage.setItem("blocky_flap_game_over_count", nextPlayCount.toString());
      } catch {
        // ignore
      }

      setTimeout(() => {
        setGameState("GAMEOVER");
      }, 400);
    },
    [loadGlobalScores]
  );

  // Watch video ad for Revive (+1 Extra Life)
  const handleReviveWatchAd = useCallback(() => {
    if (hasRevivedThisRunRef.current) return;

    // Requirement 2: Check navigator.onLine before opening ad modal
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAdAlertPrompt({
        isOpen: true,
        type: 'offline',
        title: t.offlineAdTitle,
        message: t.offlineAdMessage,
        onRetry: () => handleReviveWatchAd(),
      });
      return;
    }

    setVideoAdRewardType("revive");
    setIsVideoAdOpen(true);
  }, [t.offlineAdTitle, t.offlineAdMessage]);

  // Core Start Flight execution (Starts cleanly with zero free shield)
  const executeStartFlight = useCallback(() => {
    const eng = engineRef.current;
    eng.score = 0;
    eng.frames = 0;
    eng.speed = 1.95;
    eng.speedTier = 1;
    eng.isFastFalling = false;
    eng.player.x = 96;
    eng.player.y = 280;
    eng.player.vx = 0;
    eng.player.vy = 0;
    eng.player.gravity = 0.19;
    eng.player.jump = -5.5;
    eng.bgCamY = 0;
    eng.bgBirdScrollX = 0;
    eng.wallOffsetY = 0;
    eng.bgTunnelOffsetY = 0;

    const chosenShape = selectedShapeRef.current;
    const startShape: TetrominoType = chosenShape === "MORPH" ? "O" : chosenShape;
    eng.player.shape = startShape;
    eng.player.rotation = 0;
    eng.player.angle = 0;
    eng.obstacles = [];
    eng.particles = [];
    eng.floatingTexts = [];
    eng.screenShake = 0;
    eng.morphGrace = 0;
    eng.rotatesThisRun = 0;
    eng.combo = 1;
    eng.comboFlash = 0;
    eng.maxComboThisRun = 1;
    eng.whiteFlash = 0;
    eng.displayedProgress = 0;
    eng.highScoreFlashTriggered = false;
    eng.shieldPowerups = [];

    // Zero Free Shield at game start
    eng.shieldActive = false;
    eng.shieldTimer = 0;

    eng.gameState = "PLAYING";

    // Reset per-game Revive state
    hasRevivedThisRunRef.current = false;
    setHasRevivedThisRun(false);

    setCurrentScore(0);
    setCurrentCombo(1);
    setCurrentSpeed(1.95);
    setIsFastFalling(false);
    setIsShieldActive(false);
    setShieldRemainingPct(0);
    setActiveShape(startShape);
    setActiveRot(0);
    setIsNewHigh(false);
    setIsShaking(false);
    setTodayRank(null);
    setIsSubmittedGlobal(false);
    setSubmittedRank(null);
    setIsSettingsOpen(false);
    setIsMissionsOpen(false);
    setIsLegalOpen(false);
    setGameState("PLAYING");

    // Controls guide only twice across runs
    let currentViews = 0;
    try {
      const v = localStorage.getItem("blocky_flap_instruction_views");
      currentViews = (v && parseInt(v, 10)) || 0;
    } catch {
      currentViews = 0;
    }

    if (currentViews < 2) {
      setShowControlsGuide(true);
      const nextViews = currentViews + 1;
      try {
        localStorage.setItem("blocky_flap_instruction_views", nextViews.toString());
      } catch {
        // ignore
      }
      setInstructionViews(nextViews);
      if (guideTimerRef.current) clearTimeout(guideTimerRef.current);
      guideTimerRef.current = setTimeout(() => {
        setShowControlsGuide(false);
      }, 4000);
    } else {
      setShowControlsGuide(false);
    }

    spawnObstacle(400 + 100, 0);
    spawnObstacle(400 + 100 + getObstacleSpacing(0), 1);
  }, [spawnObstacle]);

  // Start / Restart game directly (No start vignette)
  const startGame = useCallback(() => {
    executeStartFlight();
  }, [executeStartFlight]);

  // Video ad reward granted handler (Revive, Play Again, or Post-Score Interstitial)
  const handleRewardGranted = useCallback(() => {
    if (videoAdRewardType === "playAgain") {
      setIsVideoAdOpen(false);
      startGame();
      return;
    }

    if (videoAdRewardType === "revive") {
      const eng = engineRef.current;
      hasRevivedThisRunRef.current = true;
      setHasRevivedThisRun(true);
      // Revive player and continue current score (+1 Extra Life)
      eng.player.x = 96;
      eng.player.y = 260;
      eng.player.vx = 0;
      eng.player.vy = -3.5;
      eng.player.angle = 0;
      eng.isFastFalling = false;
      eng.morphGrace = 150;
      eng.shieldActive = true;
      eng.shieldTimer = 300;
      eng.screenShake = 0;

      for (const obs of eng.obstacles) {
        if (obs.x > eng.player.x - 90 && obs.x < eng.player.x + 220) {
          obs.x += 220;
        }
      }

      eng.floatingTexts.push({
        x: eng.player.x + 30,
        y: eng.player.y - 30,
        text: TRANSLATIONS[langRef.current].revivedAlert,
        life: 1.4,
        color: "#34d399",
      });

      eng.gameState = "PLAYING";
      setIsFastFalling(false);
      setIsShieldActive(true);
      setShieldRemainingPct(1);
      setGameState("PLAYING");
      sound.playShieldPickup();
      showToastMessage("Reward Claimed! +1 Extra Life", "success", 3500);
    } else if (videoAdRewardType === "interstitial") {
      // Seamlessly navigate back to main menu after post-score video ad
      setIsVideoAdOpen(false);
      setGameState("START");
    }
  }, [videoAdRewardType, showToastMessage, startGame]);


  const handleJump = flap;
  const handleRotate = rotateBlock;
  const handleTogglePause = togglePause;
  const handleFastFallStart = fastFallStart;
  const handleFastFallEnd = fastFallEnd;
  const handleGoHome = returnToStart;
  const selectLanguage = handleLanguageSelect;
  const deathReasonKey = deathReason === "deathWrongRotation" ? "deathWrongRotation" : deathReason === "deathCeiling" ? "deathCeiling" : deathReason === "deathGround" ? "deathGround" : "deathWall";

  const handleCloseVideoAd = useCallback(() => {
    setIsVideoAdOpen(false);
    if (videoAdRewardType === "playAgain") {
      startGame();
    } else if (videoAdRewardType === "interstitial") {
      // Seamlessly navigate back to main menu when post-score video ad closes
      setGameState("START");
    }
  }, [videoAdRewardType, startGame]);

  // Play Again button handler on Game Over screen with Frequency Logic (Every 3 games)
  const handlePlayAgainFromGameOver = useCallback(() => {
    // 1. REMOVE ADS PASS CHECK: If player has pass, skip immediately
    if (hasRemoveAdsPassRef.current) {
      startGame();
      return;
    }

    // 2. FREQUENCY LOGIC: Check if playCount % 3 === 0 (3rd, 6th, 9th games)
    const count = playCountRef.current;
    if (count > 0 && count % 3 === 0) {
      // Requirement 2: Check navigator.onLine before opening ad modal
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setAdAlertPrompt({
          isOpen: true,
          type: 'offline',
          title: t.offlineAdTitle,
          message: t.offlineAdMessage,
          onRetry: () => handlePlayAgainFromGameOver(),
        });
        return;
      }

      // Trigger VAST video ad before restarting the game
      setVideoAdRewardType('playAgain');
      setIsVideoAdOpen(true);
    } else {
      // Not the 3rd game: start immediately without ad
      startGame();
    }
  }, [startGame, t.offlineAdTitle, t.offlineAdMessage]);

  const handleNoAdAvailable = useCallback((msg: string) => {
    setIsVideoAdOpen(false);
    showToastMessage(msg, 'warning', 3500);
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    setAdAlertPrompt((prev) => {
      if (prev?.isOpen && prev?.message === msg) return prev;
      return {
        isOpen: true,
        type: isOffline ? 'offline' : 'error',
        title: isOffline ? (t.offlineAdTitle || 'No internet connection') : 'Ad failed to load',
        message: msg || t.adBufferingTimeout,
        onRetry: () => {
          if (videoAdRewardType === 'revive') {
            handleReviveWatchAd();
          } else if (videoAdRewardType === 'playAgain') {
            handlePlayAgainFromGameOver();
          } else {
            if (typeof navigator !== 'undefined' && !navigator.onLine) {
              setAdAlertPrompt({
                isOpen: true,
                type: 'offline',
                title: t.offlineAdTitle,
                message: t.offlineAdMessage,
                onRetry: () => {
                  setVideoAdRewardType('interstitial');
                  setIsVideoAdOpen(true);
                },
              });
              return;
            }
            setVideoAdRewardType('interstitial');
            setIsVideoAdOpen(true);
          }
        },
      };
    });
  }, [showToastMessage, t.offlineAdTitle, t.offlineAdMessage, t.adFailedToLoad, t.adBufferingTimeout, videoAdRewardType, handleReviveWatchAd, handlePlayAgainFromGameOver]);

  // Main game loop in canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const WIDTH = 400;
    const HEIGHT = 640;

    const render = () => {
      const eng = engineRef.current;
      const currentT = TRANSLATIONS[langRef.current];
      const activeTheme = themeRef.current;

      eng.frames++;

      // PHYSICS & GAME LOGIC UPDATE (Background is 100% static)
      if (eng.gameState === 'PLAYING') {
        eng.bgScrollNear += eng.speed;
        eng.bgScrollFar += eng.speed * 0.45;
        eng.bgScrollDust += eng.speed * 0.25;
        eng.bgScrollSkylineMid += eng.speed * 0.30;
        eng.bgScrollSkylineFar += eng.speed * 0.12;
        eng.bgScrollStreak += eng.speed * 1.8 + 1.2;
        eng.bgTunnelOffsetY = (eng.bgTunnelOffsetY || 0) + eng.speed;
      } else {
        eng.bgScrollNear += 0.35;
        eng.bgScrollFar += 0.12;
        eng.bgScrollDust += 0.08;
        eng.bgScrollSkylineMid += 0.10;
        eng.bgScrollSkylineFar += 0.04;
        eng.bgScrollStreak += 1.4;
        eng.bgTunnelOffsetY = (eng.bgTunnelOffsetY || 0) + 0.6;
      }

      if (eng.gameState === 'PLAYING') {

        if (eng.screenShake > 0) eng.screenShake *= 0.93;
        if (eng.screenShake < 0.25) eng.screenShake = 0;

        if (eng.morphGrace > 0) eng.morphGrace--;

        // Decay combo multiplier visual pulse
        if (eng.comboFlash > 0) {
          eng.comboFlash = Math.max(0, eng.comboFlash - 0.035);
        }

        // Decay subtle milestone white flash effect
        if (eng.whiteFlash > 0) {
          eng.whiteFlash = Math.max(0, eng.whiteFlash - 0.035);
        }

        // Smoothly interpolate difficulty & speed scaling progress bar
        const scoreProgress = Math.min(1.0, eng.score / 80);
        const speedProgress = Math.min(1.0, Math.max(0, (eng.speed - 1.95) / 3.80));
        const targetProgress = Math.max(scoreProgress, speedProgress);
        eng.displayedProgress += (targetProgress - eng.displayedProgress) * 0.08;

        // Update particles
        for (let i = eng.particles.length - 1; i >= 0; i--) {
          const p = eng.particles[i];
          p.x += p.vx;
          p.y += p.vy;
          if (p.type === 'spark') {
            p.vy += 0.06;
          }
          p.life -= p.decay;
          if (p.life <= 0) eng.particles.splice(i, 1);
        }

        // Update floating texts
        for (let i = eng.floatingTexts.length - 1; i >= 0; i--) {
          const ft = eng.floatingTexts[i];
          ft.y -= 1.1;
          ft.life -= 0.025;
          if (ft.life <= 0) eng.floatingTexts.splice(i, 1);
        }

        // Player physics (with Fast Fall acceleration & forward flight propulsion)
        const effectiveGravity = eng.isFastFalling ? eng.player.gravity * 2.85 : eng.player.gravity;
        eng.player.vy += effectiveGravity;
        const maxTerminalVy = eng.isFastFalling ? 8.4 : 5.2;
        if (eng.player.vy > maxTerminalVy) eng.player.vy = maxTerminalVy;
        eng.player.y += eng.player.vy;

        // Horizontal flight surge & aerodynamic bobbing so the Tetris bird visibly moves forward
        const targetX = 96 + Math.sin(eng.frames * 0.08) * 3.5;
        eng.player.vx = (eng.player.vx || 0) + (targetX - eng.player.x) * 0.065;
        eng.player.vx *= 0.85;
        eng.player.x = Math.max(82, Math.min(126, eng.player.x + eng.player.vx));

        eng.player.angle = Math.min(Math.PI / 4, Math.max(-Math.PI / 5, eng.player.vy * 0.055 - (eng.player.vx || 0) * 0.03));

        // Ceiling and Ground bounds
        if (eng.player.y - 18 <= 12) {
          triggerGameOver('deathCeiling');
        } else if (eng.player.y + 18 >= HEIGHT - 20) {
          triggerGameOver('deathGround');
        }

        // Spawn obstacles with adaptive spacing
        const lastObs = eng.obstacles[eng.obstacles.length - 1];
        if (!lastObs || lastObs.x <= WIDTH + 40) {
          const projectedScore = eng.score + eng.obstacles.filter((o) => !o.passed).length;
          const spacing = getObstacleSpacing(projectedScore);
          const spawnX = lastObs ? lastObs.x + spacing : WIDTH + 100;
          spawnObstacle(spawnX, projectedScore);
        }

        // Update Floating Invincibility Shield Power-ups
        for (let i = eng.shieldPowerups.length - 1; i >= 0; i--) {
          const sp = eng.shieldPowerups[i];
          sp.x -= eng.speed;
          sp.y = sp.baseY + Math.sin((eng.frames + (sp.id % 50)) * 0.08) * 8;

          // Pickup collision check (radius 28 from player center)
          const dx = eng.player.x - sp.x;
          const dy = eng.player.y - sp.y;
          const dist = Math.hypot(dx, dy);

          if (dist < 28 && !sp.collected) {
            sp.collected = true;
            eng.shieldActive = true;
            eng.shieldTimer = 750; // ~12.5 seconds temporary window or until 1 obstacle collision
            eng.shieldMaxTimer = 750;
            setIsShieldActive(true);
            setShieldRemainingPct(1);
            sound.playShieldPickup();

            eng.whiteFlash = Math.max(eng.whiteFlash, 0.32);
            eng.floatingTexts.push({
              text: `🛡️ ${currentT.shieldPowerupName}!`,
              subtext: currentT.shieldActiveBadge,
              x: sp.x - 25,
              y: sp.y - 20,
              color: '#38bdf8',
              life: 1.6,
            });

            // Sparkle burst upon collecting shield power-up
            for (let k = 0; k < 28; k++) {
              const rad = Math.random() * Math.PI * 2;
              const spd = 2.0 + Math.random() * 4.0;
              eng.particles.push({
                x: sp.x,
                y: sp.y,
                vx: Math.cos(rad) * spd,
                vy: Math.sin(rad) * spd,
                life: 1,
                decay: 0.025,
                color: Math.random() > 0.4 ? '#38bdf8' : '#34d399',
                size: 3 + Math.random() * 3,
                type: 'spark',
              });
            }

            eng.shieldPowerups.splice(i, 1);
            continue;
          }

          // Despawn off-screen power-up
          if (sp.x + sp.radius < -50) {
            eng.shieldPowerups.splice(i, 1);
          }
        }

        // Active Shield timer countdown
        if (eng.shieldActive) {
          eng.shieldTimer--;
          if (eng.shieldTimer <= 0) {
            eng.shieldActive = false;
            setIsShieldActive(false);
            setShieldRemainingPct(0);
          } else if (eng.frames % 8 === 0) {
            setShieldRemainingPct(eng.shieldTimer / eng.shieldMaxTimer);
          }
        }

        // Obstacles collision & passing
        for (let i = eng.obstacles.length - 1; i >= 0; i--) {
          const obs = eng.obstacles[i];
          obs.x -= eng.speed;

          // Vertical oscillation for moving Tetris walls (speed & amplitude scale incrementally with player score)
          if (obs.oscAmp && obs.oscAmp > 0 && obs.baseGapY !== undefined) {
            const currentOscSpeed = Math.max(obs.oscSpeed || 0.024, getWallVerticalSpeedForScore(eng.score));
            const rawGapY = obs.baseGapY + Math.sin(eng.frames * currentOscSpeed + (obs.oscPhase || 0)) * obs.oscAmp;
            obs.gapY = Math.max(190, Math.min(430, rawGapY));
          }

          // Guaranteed Solvable: Cutout shape is ALWAYS unconditionally the player's EXACT current shape!
          obs.shape = eng.player.shape;

          // Forgiving inner-core horizontal & vertical pass-through check so every wall is 100% passable
          const inWallX = eng.player.x + 7 >= obs.x + 4 && eng.player.x - 7 <= obs.x + obs.width - 4;
          if (inWallX && eng.gameState === 'PLAYING') {
            if (eng.morphGrace <= 0 && !obs.passed) {
              const isRotationMatch = isRotationMatching(eng.player.shape, eng.player.rotation, obs.targetRotation);
              const isMatched = isRotationMatch;
              const gapHalf = obs.gapHalfHeight || 52;
              const yDist = Math.abs(eng.player.y - obs.gapY);
              // Extra forgiving vertical clearance (+4px) when rotation is matched so you never clip the edge of a green wall
              const isHittingBricks = yDist > (gapHalf + 4);

              if (!isMatched) {
                // RED WALL COLLISION (Maling rotation o block - Pula ang pader)
                if (eng.shieldActive) {
                  eng.shieldActive = false;
                  eng.shieldTimer = 0;
                  setIsShieldActive(false);
                  setShieldRemainingPct(0);
                  obs.passed = true;
                  eng.morphGrace = 45; // Invincibility frames

                  sound.playShieldBreak();
                  eng.whiteFlash = 0.42;
                  eng.screenShake = 14;

                  eng.floatingTexts.push({
                    text: `🛡️ ${currentT.shieldSavedAlert}`,
                    subtext: currentT.shieldPowerupName,
                    x: eng.player.x - 20,
                    y: eng.player.y - 30,
                    color: '#38bdf8',
                    life: 1.8,
                  });

                  for (let k = 0; k < 36; k++) {
                    const rad = Math.random() * Math.PI * 2;
                    const spd = 2.5 + Math.random() * 5.0;
                    eng.particles.push({
                      x: eng.player.x,
                      y: eng.player.y,
                      vx: Math.cos(rad) * spd,
                      vy: Math.sin(rad) * spd,
                      life: 1.2,
                      decay: 0.03,
                      color: Math.random() > 0.5 ? '#e0f2fe' : '#38bdf8',
                      size: 2.5 + Math.random() * 3.5,
                      type: 'spark',
                    });
                  }
                } else {
                  triggerGameOver('deathWrongRotation');
                  break;
                }
              } else if (isHittingBricks) {
                // GREEN WALL COLLISION (Tumugma ang rotation, ngunit sumalpok sa solidong pader)
                if (eng.shieldActive) {
                  eng.shieldActive = false;
                  eng.shieldTimer = 0;
                  setIsShieldActive(false);
                  setShieldRemainingPct(0);
                  obs.passed = true;
                  eng.morphGrace = 45;

                  sound.playShieldBreak();
                  eng.whiteFlash = 0.42;
                  eng.screenShake = 14;

                  eng.floatingTexts.push({
                    text: `🛡️ ${currentT.shieldSavedAlert}`,
                    subtext: currentT.shieldPowerupName,
                    x: eng.player.x - 20,
                    y: eng.player.y - 30,
                    color: '#38bdf8',
                    life: 1.8,
                  });

                  for (let k = 0; k < 36; k++) {
                    const rad = Math.random() * Math.PI * 2;
                    const spd = 2.5 + Math.random() * 5.0;
                    eng.particles.push({
                      x: eng.player.x,
                      y: eng.player.y,
                      vx: Math.cos(rad) * spd,
                      vy: Math.sin(rad) * spd,
                      life: 1.2,
                      decay: 0.03,
                      color: Math.random() > 0.5 ? '#e0f2fe' : '#38bdf8',
                      size: 2.5 + Math.random() * 3.5,
                      type: 'spark',
                    });
                  }
                } else {
                  triggerGameOver('deathWall');
                  break;
                }
              }
            }
          }

          // Mark obstacle as passed as soon as the player's center clears the gate midpoint
          if (eng.player.x >= obs.x + obs.width * 0.55 && !obs.passed) {
            obs.passed = true;

            // Combo Multiplier System:
            // The multiplier for clearing this gate:
            const multiplier = Math.max(1, eng.combo || 1);
            const pointsGained = multiplier;
            eng.score += pointsGained;
            setCurrentScore(eng.score);

            // Escalating arcade audio based on combo
            if (multiplier >= 2) {
              sound.playCombo(multiplier);
            } else {
              sound.playScore();
            }

            // Build combo streak for upcoming gate
            eng.combo = multiplier + 1;
            eng.comboFlash = 1.0;
            eng.maxComboThisRun = Math.max(eng.maxComboThisRun || 1, eng.combo);
            setCurrentCombo(eng.combo);

            // Milestone Flash: High-level combo multiplier (3x, 4x, 5x+)
            if (multiplier >= 3) {
              const comboFlashPower = Math.min(0.48, 0.35 + (multiplier - 3) * 0.05);
              eng.whiteFlash = Math.max(eng.whiteFlash, comboFlashPower);
            }

            // Milestone Flash: New High Score achieved during run
            const prevRecord = highScoreRef.current;
            if (!eng.highScoreFlashTriggered) {
              const isNewRecord = (prevRecord > 0 && eng.score > prevRecord) || (prevRecord === 0 && eng.score >= 5);
              if (isNewRecord) {
                eng.highScoreFlashTriggered = true;
                eng.whiteFlash = Math.max(eng.whiteFlash, 0.48);
                sound.playMissionClaim();
                eng.floatingTexts.push({
                  text: `🏆 ${currentT.newHighScoreBadge || 'NEW RECORD!'}`,
                  subtext: `${eng.score} PTS!`,
                  x: eng.player.x - 15,
                  y: eng.player.y - 35,
                  color: '#fbbf24',
                  life: 1.8,
                });
              }
            }

            // Track single run score for daily mission (Reach score of 5)
            const curScore = eng.score;
            setMissionsState((prev) => {
              const res = recordRunScore(prev, curScore);
              return res.next;
            });

            // Dynamic Difficulty System: Progressive speed scaling based on player score
            const newSpeed = getSpeedForScore(eng.score);
            eng.speed = newSpeed;
            setCurrentSpeed(newSpeed);

            // Dynamic Difficulty Tier milestone announcements
            const newDifficultyTier = getDifficultyTier(eng.score);
            if (newDifficultyTier > (eng.speedTier || 1)) {
              eng.speedTier = newDifficultyTier;
              sound.playSpeedUp();
              const badge = getTierBadgeText(newDifficultyTier, currentT);
              eng.floatingTexts.push({
                text: badge.title,
                subtext: `${newSpeed.toFixed(1)}x - ${badge.subtitle}`,
                x: 100,
                y: 130,
                color: badge.color,
                life: 1.8,
              });
            }

            eng.morphGrace = 45;

            // Guaranteed Solvable: Determine progressive shape evolution based on player score
            const isLocked = selectedShapeRef.current !== 'MORPH';
            const nextShape = getShapeForScore(eng.score, eng.player.shape, isLocked);
            const didMorph = nextShape !== eng.player.shape;

            if (didMorph) {
              eng.player.shape = nextShape;
              eng.player.rotation = 0;
              setActiveShape(nextShape);
              setActiveRot(0);
              sound.playSpeedUp();
            }

            // CRITICAL GUARANTEE: Synchronize upcoming unpassed obstacles so their cutouts match the player's shape,
            // WITHOUT randomly flipping rotations of walls that are already on screen unless the shape morphed!
            eng.obstacles.forEach((o) => {
              if (!o.passed) {
                o.shape = eng.player.shape;
                if (didMorph) {
                  // If the wall is already close on screen, match the player's current rotation so it's immediately passable
                  if (o.x < 280) {
                    o.targetRotation = eng.player.rotation;
                  } else {
                    o.targetRotation = getRandomRotation(eng.player.shape);
                  }
                }
              }
            });

            // Dynamic floating text displaying points and combo
            const mainText = multiplier >= 2
              ? `+${pointsGained} (${multiplier}x ${currentT.comboText}!)`
              : currentT.pointScored;
            const subText = didMorph
              ? `${currentT.morphedTo}${TETROMINOES[nextShape].name}`
              : `${TETROMINOES[eng.player.shape].name}`;

            eng.floatingTexts.push({
              text: mainText,
              subtext: subText,
              x: eng.player.x + 15,
              y: eng.player.y - 25,
              color: multiplier >= 3 ? '#fbbf24' : TETROMINOES[eng.player.shape].color,
              life: 1.2,
            });

            const sparkPalette = activeTheme.sparkPalette;
            const sparkCount = 34 + Math.min(30, (multiplier - 1) * 8);
            for (let k = 0; k < sparkCount; k++) {
              const rad = Math.random() * Math.PI * 2;
              const spd = 2.0 + Math.random() * (4.2 + Math.min(2.5, multiplier * 0.4));
              eng.particles.push({
                x: eng.player.x,
                y: eng.player.y,
                vx: Math.cos(rad) * spd,
                vy: Math.sin(rad) * spd - 0.5,
                life: 1,
                decay: 0.022 + Math.random() * 0.02,
                color: sparkPalette[Math.floor(Math.random() * sparkPalette.length)],
                size: 2.5 + Math.random() * 3.5,
                type: 'spark',
              });
            }
          }

          if (obs.x + obs.width < -60) {
            eng.obstacles.splice(i, 1);
          }
        }
      } else if (eng.gameState === 'GAMEOVER') {
        if (eng.whiteFlash > 0) {
          eng.whiteFlash = Math.max(0, eng.whiteFlash - 0.04);
        }
        if (eng.screenShake > 0) eng.screenShake *= 0.93;
        if (eng.screenShake < 0.25) eng.screenShake = 0;

        for (let i = eng.particles.length - 1; i >= 0; i--) {
          const p = eng.particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life -= p.decay;
          if (p.life <= 0) eng.particles.splice(i, 1);
        }
      }

      // RENDERING CANVAS:
      // Guarantee clean identity matrix (resets any residual canvas transforms)
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Track active wall vertical position and oscillation so background smoothly follows the Tetris wall ("sumusunod ang background sa pader na Tetris")
      const activeWall = eng.obstacles.find((o) => !o.passed && o.x + o.width >= eng.player.x - 30) || eng.obstacles[0];
      let wallTargetY = 0;
      if (activeWall) {
        // Altitude displacement of the Tetris wall gap from screen center
        const gapOffset = activeWall.gapY - HEIGHT / 2;
        // Dynamic sine oscillation offset of the moving wall
        const oscOffset = activeWall.baseGapY !== undefined ? activeWall.gapY - activeWall.baseGapY : 0;
        // Follow the Tetris wall with responsive natural vertical tracking
        wallTargetY = Math.max(-48, Math.min(48, gapOffset * 0.40 + oscOffset * 0.60));
      }

      // Smooth exponential damping (prevents visual stutter, screen shaking or frame drops on mobile)
      if (eng.bgCamY === undefined || Number.isNaN(eng.bgCamY)) eng.bgCamY = 0;
      eng.bgCamY += (wallTargetY - eng.bgCamY) * 0.12;
      eng.wallOffsetY = eng.bgCamY;

      // 1. FLUID ANIMATED PROCEDURAL NEON BACKGROUND LAYER (100% Canvas, strictly follows Tetris walls & pipes)
      ctx.save();
      drawCyberpunkBackground(ctx, WIDTH, HEIGHT, eng, activeTheme, bgThemeRef.current);
      ctx.restore();

      // 2. FOREGROUND & GAMEPLAY PLAYFIELD LAYER (OBSTACLES, PLAYER, PARTICLES):
      // Apply screen shake only to the gameplay elements
      ctx.save();
      if (eng.screenShake > 0) {
        const sx = (Math.random() - 0.5) * eng.screenShake;
        const sy = (Math.random() - 0.5) * eng.screenShake;
        ctx.translate(sx, sy);
      }

      // 2. OBSTACLES: SOLID 3D TETRIS BRICK WALLS
      eng.obstacles.forEach((obs) => {
        // Enforce: Cutout shape is ALWAYS the player block's exact current shape!
        obs.shape = eng.player.shape;

        // Green kapag match ang rotation, Pula kapag kailangan pang i-rotate
        const isRotationMatch = isRotationMatching(eng.player.shape, eng.player.rotation, obs.targetRotation);
        const isMatched = isRotationMatch;
        const gapHalf = obs.gapHalfHeight || 58;
        const gapTop = obs.gapY - gapHalf;
        const gapBottom = obs.gapY + gapHalf;
        const glowColor = isMatched ? activeTheme.wallMatched.glow : activeTheme.wallWarning.glow;
        const borderColor = isMatched ? activeTheme.wallMatched.color : activeTheme.wallWarning.color;
        const laserCapColor = isMatched ? activeTheme.wallMatched.laserCap : activeTheme.wallWarning.laserCap;

        // A. Draw Outer Neon Glow Backing
        ctx.save();
        ctx.shadowBlur = isMatched ? 16 : 22;
        ctx.shadowColor = glowColor;
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 2;
        // Upper wall boundary
        ctx.strokeRect(obs.x - 1, 11, obs.width + 2, Math.max(0, gapTop - 11));
        // Lower wall boundary
        ctx.strokeRect(obs.x - 1, gapBottom, obs.width + 2, Math.max(0, HEIGHT - gapBottom - 20));
        ctx.restore();

        // B. Render Upper Wall of Solid 3D Tetris Bricks
        ctx.save();
        ctx.beginPath();
        ctx.rect(obs.x, 12, obs.width, Math.max(0, gapTop - 12));
        ctx.clip();

        const numCols = Math.ceil(obs.width / WALL_BRICK_SIZE); // 3 columns
        const upperNumRows = Math.ceil(Math.max(0, gapTop - 12) / WALL_BRICK_SIZE);

        for (let r = 0; r < upperNumRows; r++) {
          const by = gapTop - (r + 1) * WALL_BRICK_SIZE;
          for (let c = 0; c < numCols; c++) {
            const bx = obs.x + c * WALL_BRICK_SIZE;
            draw3DTetrisBrick(ctx, bx, by, WALL_BRICK_SIZE, WALL_BRICK_SIZE, isMatched, r, c, activeTheme);
          }
        }
        ctx.restore();

        // C. Render Lower Wall of Solid 3D Tetris Bricks
        ctx.save();
        ctx.beginPath();
        ctx.rect(obs.x, gapBottom, obs.width, Math.max(0, HEIGHT - gapBottom - 20));
        ctx.clip();

        const lowerNumRows = Math.ceil(Math.max(0, HEIGHT - 20 - gapBottom) / WALL_BRICK_SIZE);
        for (let r = 0; r < lowerNumRows; r++) {
          const by = gapBottom + r * WALL_BRICK_SIZE;
          for (let c = 0; c < numCols; c++) {
            const bx = obs.x + c * WALL_BRICK_SIZE;
            draw3DTetrisBrick(ctx, bx, by, WALL_BRICK_SIZE, WALL_BRICK_SIZE, isMatched, r, c, activeTheme);
          }
        }
        ctx.restore();

        // D. Laser Aperture Cap Lips
        ctx.save();
        ctx.shadowBlur = 10;
        ctx.shadowColor = glowColor;
        ctx.fillStyle = laserCapColor;
        ctx.fillRect(obs.x, gapTop - 4, obs.width, 4);
        ctx.fillRect(obs.x, gapBottom, obs.width, 4);
        ctx.restore();

        // E. Gap Aperture Center Target: Tetromino Cutout Blueprint & Guide Indicator
        const targetPiece = TETROMINOES[eng.player.shape];
        const rotIndex = (obs.targetRotation % targetPiece.rotations.length + targetPiece.rotations.length) % targetPiece.rotations.length;
        const rotCoords = targetPiece.rotations[rotIndex];
        const centerX = obs.x + obs.width / 2;
        const centerY = obs.gapY;

        ctx.save();
        // Cutout background aura (Green when matched, Red when unmatched)
        ctx.fillStyle = glowColor;
        ctx.globalAlpha = isMatched ? 0.14 : 0.10;
        ctx.fillRect(obs.x + 2, gapTop, obs.width - 4, gapBottom - gapTop);
        ctx.globalAlpha = 1.0;

        // Target Tetromino 3D Blueprint Blocks inside cutout
        rotCoords.forEach((pt) => {
          const bx = centerX + pt.x * CELL_SIZE - CELL_SIZE / 2;
          const by = centerY + pt.y * CELL_SIZE - CELL_SIZE / 2;

          ctx.shadowBlur = isMatched ? 12 : 16;
          ctx.shadowColor = glowColor;
          ctx.strokeStyle = laserCapColor;
          ctx.lineWidth = 2;

          ctx.fillStyle = isMatched ? activeTheme.wallMatched.color : activeTheme.wallWarning.color;
          ctx.globalAlpha = isMatched ? 0.32 : 0.22;
          ctx.fillRect(bx, by, CELL_SIZE, CELL_SIZE);
          ctx.globalAlpha = 1.0;
          ctx.strokeRect(bx, by, CELL_SIZE, CELL_SIZE);

          // Center crosshair glint
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(bx + CELL_SIZE / 2 - 1, by + CELL_SIZE / 2 - 1, 2, 2);
        });

        // F. Target Status Text Banner: Green "✓ MATCHED!" vs Red "↻ ROTATE TO MATCH!"
        ctx.shadowBlur = 8;
        ctx.shadowColor = glowColor;
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = borderColor;
        if (isMatched) {
          ctx.fillText(currentT.wallMatched, centerX, Math.max(26, gapTop - 14));
        } else {
          ctx.fillText(currentT.wallRotate, centerX, Math.max(26, gapTop - 14));
        }
        ctx.restore();
      });

      // 2.5 Floating Invincibility Shield Power-ups
      eng.shieldPowerups.forEach((sp) => {
        ctx.save();
        ctx.translate(sp.x, sp.y);

        // Outer pulsing energy aura
        const pulse = 1 + 0.15 * Math.sin(eng.frames * 0.1 + (sp.id % 20));
        const auraGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, sp.radius * 1.8 * pulse);
        auraGrad.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
        auraGrad.addColorStop(0.5, 'rgba(14, 165, 233, 0.18)');
        auraGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, 0, sp.radius * 1.8 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Outer rotating energy ring
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.8;
        ctx.shadowColor = '#0284c7';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(0, 0, sp.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating dashed orbit
        ctx.save();
        ctx.rotate(eng.frames * 0.05);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#a5f3fc';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, sp.radius + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Inner solid core
        ctx.fillStyle = '#090d16';
        ctx.beginPath();
        ctx.arc(0, 0, sp.radius - 2, 0, Math.PI * 2);
        ctx.fill();

        // Shield Emblem drawn crisply
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(0, -7);
        ctx.lineTo(6, -3);
        ctx.lineTo(5, 4);
        ctx.lineTo(0, 8);
        ctx.lineTo(-5, 4);
        ctx.lineTo(-6, -3);
        ctx.closePath();
        ctx.fill();

        // High-light glint on shield
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(4, -3);
        ctx.lineTo(0, 2);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      });

      // 3. Ceiling & Bottom Tetris Floor Track ("ang sa baba sumusunod sa galaw ng pader")
      const brickTrackSize = 20;
      const trackOffset = ((eng.bgScrollNear) % brickTrackSize + brickTrackSize) % brickTrackSize;

      ctx.fillStyle = '#0a0d17';
      ctx.fillRect(0, 0, WIDTH, 12);
      ctx.strokeStyle = activeTheme.ceilingColor;
      ctx.shadowBlur = 10;
      ctx.shadowColor = activeTheme.ceilingColor;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(WIDTH, 12);
      ctx.stroke();

      // Bottom 3D Tetris Brick Floor Track locked 1:1 with the Tetris walls
      const floorY = HEIGHT - 20;
      ctx.fillStyle = '#060913';
      ctx.fillRect(0, floorY, WIDTH, 20);

      const floorColOffset = Math.floor(eng.bgScrollNear / brickTrackSize);
      const totalFloorCols = Math.ceil(WIDTH / brickTrackSize) + 2;
      for (let c = -1; c < totalFloorCols; c++) {
        const bx = c * brickTrackSize - trackOffset;
        const worldCol = c + floorColOffset;
        draw3DTetrisBrick(
          ctx,
          bx,
          floorY,
          brickTrackSize,
          20,
          true,
          0,
          Math.abs(worldCol),
          activeTheme
        );
      }

      ctx.strokeStyle = activeTheme.floorColor;
      ctx.shadowBlur = 10;
      ctx.shadowColor = activeTheme.floorColor;
      ctx.beginPath();
      ctx.moveTo(0, floorY);
      ctx.lineTo(WIDTH, floorY);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // 4. Particles (Dots and blocks with glowing halos)
      eng.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;

        if (p.type === 'spark') {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
        ctx.restore();
      });

      // 5. Active Falling Block with 3D Bevel and Morph Halo
      const piece = TETROMINOES[eng.player.shape];
      const rotCoords = piece.rotations[eng.player.rotation];

      ctx.save();
      ctx.translate(eng.player.x, eng.player.y);
      ctx.rotate(eng.player.angle);

      if (eng.morphGrace > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 28 + Math.sin(eng.frames * 0.3) * 4, 0, Math.PI * 2);
        ctx.strokeStyle = piece.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = eng.morphGrace / 45;
        ctx.stroke();
        ctx.globalAlpha = 1.0;
      }

      ctx.shadowBlur = 16;
      ctx.shadowColor = piece.glowColor;

      rotCoords.forEach((pt) => {
        const bx = pt.x * CELL_SIZE - CELL_SIZE / 2;
        const by = pt.y * CELL_SIZE - CELL_SIZE / 2;

        ctx.fillStyle = piece.color;
        ctx.fillRect(bx, by, CELL_SIZE - 2, CELL_SIZE - 2);

        // 3D Bevel highlight on player block
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.5;
        ctx.fillRect(bx + 2, by + 2, CELL_SIZE - 6, 2.5);
        ctx.fillRect(bx + 2, by + 2, 2.5, CELL_SIZE - 6);

        // 3D Shadow on player block
        ctx.fillStyle = '#000000';
        ctx.globalAlpha = 0.35;
        ctx.fillRect(bx + 2, by + CELL_SIZE - 4.5, CELL_SIZE - 4, 2.5);
        ctx.fillRect(bx + CELL_SIZE - 4.5, by + 2, 2.5, CELL_SIZE - 4);
        ctx.globalAlpha = 1.0;

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx, by, CELL_SIZE - 2, CELL_SIZE - 2);
      });

      ctx.restore();

      // 5.5 Active Invincibility Shield Barrier surrounding player
      if (eng.shieldActive) {
        ctx.save();
        ctx.translate(eng.player.x, eng.player.y);

        const shieldPulse = 1 + 0.08 * Math.sin(eng.frames * 0.15);
        const shieldRadius = 29 * shieldPulse;

        // Radiant forcefield glow aura
        const forcefieldGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, shieldRadius + 10);
        forcefieldGrad.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
        forcefieldGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.25)');
        forcefieldGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = forcefieldGrad;
        ctx.beginPath();
        ctx.arc(0, 0, shieldRadius + 10, 0, Math.PI * 2);
        ctx.fill();

        // Rotating hexagonal forcefield perimeter
        ctx.save();
        ctx.rotate(eng.frames * 0.035);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        for (let s = 0; s < 6; s++) {
          const angle = (s * Math.PI) / 3;
          const hx = Math.cos(angle) * shieldRadius;
          const hy = Math.sin(angle) * shieldRadius;
          if (s === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();

        // 6 Glowing Energy Nodes at hexagon vertices
        ctx.fillStyle = '#ffffff';
        for (let s = 0; s < 6; s++) {
          const angle = (s * Math.PI) / 3;
          const hx = Math.cos(angle) * shieldRadius;
          const hy = Math.sin(angle) * shieldRadius;
          ctx.beginPath();
          ctx.arc(hx, hy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Counter-rotating outer dashed orbital barrier ring
        ctx.save();
        ctx.rotate(-eng.frames * 0.025);
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = 'rgba(165, 243, 252, 0.7)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, shieldRadius + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      }

      // 6. Floating texts
      eng.floatingTexts.forEach((ft) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.shadowBlur = 10;
        ctx.shadowColor = ft.color;
        ctx.fillStyle = ft.color;
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(ft.text, ft.x, ft.y);

        if (ft.subtext) {
          ctx.font = 'bold 11px sans-serif';
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(ft.subtext, ft.x, ft.y + 16);
        }
        ctx.restore();
      });

      // 7. Dynamic Combo Multiplier Canvas Badge (Radiant Neon Glow & Dynamic Scaling)
      if (eng.gameState === 'PLAYING' && eng.combo >= 2) {
        ctx.save();
        const combo = eng.combo;
        const flash = eng.comboFlash || 0;

        // Dynamic scale & rhythmic neon pulse
        const baseScale = Math.min(1.4, 1.0 + (combo - 2) * 0.08);
        const pulse = Math.sin(eng.frames * 0.12) * 0.04;
        const totalScale = baseScale + pulse + flash * 0.25;

        // Tiered Neon Colors & Glows
        let glowColor = '#06b6d4'; // 2x: Electric Cyan
        let badgeBg = 'rgba(8, 47, 73, 0.9)';
        let textGlow = '#67e8f9';
        let icon = '⚡';

        if (combo === 3) {
          glowColor = '#f59e0b'; // 3x: Radiant Amber Gold
          badgeBg = 'rgba(69, 26, 3, 0.9)';
          textGlow = '#fde68a';
          icon = '🔥';
        } else if (combo === 4) {
          glowColor = '#f97316'; // 4x: Blazing Orange
          badgeBg = 'rgba(67, 20, 7, 0.92)';
          textGlow = '#fed7aa';
          icon = '💥';
        } else if (combo >= 5) {
          glowColor = '#ec4899'; // 5x+: Hyper Pink/Magenta Aura
          badgeBg = 'rgba(76, 5, 45, 0.94)';
          textGlow = '#fbcfe8';
          icon = '🌟';
        }

        // Growing dynamic neon glow blur based on combo tier and flash
        const glowBlur = 14 + Math.min(26, (combo - 2) * 5) + flash * 20;

        ctx.translate(WIDTH / 2, 78);
        ctx.scale(totalScale, totalScale);

        const badgeWidth = 116 + Math.min(40, (combo - 2) * 8);
        const badgeHeight = 28;
        const rad = badgeHeight / 2;

        // Radiant Outer Glow Badge
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = glowBlur;
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 2 + flash * 1.5;

        ctx.beginPath();
        drawRoundedRect(ctx, -badgeWidth / 2, -badgeHeight / 2, badgeWidth, badgeHeight, rad);
        ctx.fillStyle = badgeBg;
        ctx.fill();
        ctx.stroke();

        // Inner metallic bevel sheen
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        drawRoundedRect(ctx, -badgeWidth / 2 + 1.5, -badgeHeight / 2 + 1.5, badgeWidth - 3, badgeHeight - 3, rad - 1.5);
        ctx.stroke();

        // Neon Glow Text: e.g. "🔥 3x COMBO!"
        ctx.shadowColor = textGlow;
        ctx.shadowBlur = 10 + flash * 8;
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${icon} ${combo}x ${currentT.comboText}!`, 0, 0);

        ctx.restore();
      }

      // 8. Subtle White Flash Effect on Milestones (New High Score / High-Level Combo Multipliers)
      if (eng.whiteFlash > 0.005) {
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = Math.min(0.48, eng.whiteFlash);
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
        ctx.restore();
      }

      ctx.restore();

      // 9. Subtle Difficulty & Speed Scaling Progress Bar at the top of the canvas
      {
        const barHeight = 4.5;
        const progress = Math.max(0, Math.min(1.0, eng.displayedProgress));

        ctx.save();
        // Track background
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(0, 0, WIDTH, barHeight);

        // Track lower hairline border
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(0, barHeight, WIDTH, 0.8);

        // Milestone Tier Dividers (Notches at 20%, 40%, 60%, 80%)
        const tierTicks = [0.2, 0.4, 0.6, 0.8];
        tierTicks.forEach((pct) => {
          const notchX = pct * WIDTH;
          ctx.fillStyle = progress >= pct ? 'rgba(255, 255, 255, 0.45)' : 'rgba(255, 255, 255, 0.16)';
          ctx.fillRect(notchX - 0.5, 0, 1, barHeight + 1.2);
        });

        // Dynamic filled gradient reflecting rising difficulty & speed scaling
        const fillW = WIDTH * progress;
        if (fillW > 0) {
          const grad = ctx.createLinearGradient(0, 0, WIDTH, 0);
          grad.addColorStop(0, activeTheme.primaryGlow);
          grad.addColorStop(0.3, '#06b6d4');   // Electric Cyan
          grad.addColorStop(0.6, '#f59e0b');   // Radiant Amber
          grad.addColorStop(0.85, '#f97316');  // Blazing Orange
          grad.addColorStop(1.0, '#ec4899');   // Hyper Neon Rose / Maximum Speed

          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, fillW, barHeight);

          // Subtle ambient glow underneath the progress bar
          ctx.fillStyle = grad;
          ctx.globalAlpha = 0.25;
          ctx.fillRect(0, barHeight, fillW, 1.5);
          ctx.globalAlpha = 1.0;

          // Glowing leading edge indicator
          ctx.shadowColor = progress > 0.75 ? '#ec4899' : progress > 0.4 ? '#f59e0b' : activeTheme.primaryGlow;
          ctx.shadowBlur = 6;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.max(0, fillW - 2.5), 0, 2.5, barHeight);
          ctx.shadowBlur = 0;
        }
        ctx.restore();
      }

      // 10. Pause UI / HUD elements rendered at the VERY END of the canvas render loop
      // (Guaranteed on top of all pipes/walls, game elements, particles, and background)
      if (eng.gameState === 'PAUSED') {
        ctx.save();
        // Dark backdrop scrim covering playfield
        ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        const cx = WIDTH / 2;
        const cy = HEIGHT / 2 - 45;

        // Glowing golden neon pause ring
        const ringPulse = 1 + 0.04 * Math.sin(eng.frames * 0.12);
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 18;
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 32 * ringPulse, 0, Math.PI * 2);
        ctx.stroke();

        // Pause Bars ||
        ctx.fillStyle = '#fde047';
        ctx.fillRect(cx - 10, cy - 13, 6, 26);
        ctx.fillRect(cx + 4, cy - 13, 6, 26);

        // Pause status text banner
        ctx.font = '900 15px monospace';
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(currentT.pauseTitle || 'PAUSED', cx, cy + 50);
        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [spawnObstacle, triggerGameOver]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // If typing in player tag input, do not trigger game controls
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
        if (e.code === 'Escape') {
          (activeEl as HTMLElement).blur();
        }
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        if (isLegalOpen) {
          setIsLegalOpen(false);
          return;
        }
        if (isMissionsOpen) {
          setIsMissionsOpen(false);
          return;
        }
        if (isSettingsOpen) {
          setIsSettingsOpen(false);
          return;
        }
        if (gameState === 'PLAYING' || gameState === 'PAUSED') {
          handleTogglePause();
        }
        return;
      }

      if (isSettingsOpen || isMissionsOpen || isLegalOpen) {
        return;
      }

      if (e.code === 'KeyP') {
        e.preventDefault();
        if (gameState === 'PLAYING' || gameState === 'PAUSED') {
          handleTogglePause();
        }
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.code === 'KeyT') {
        e.preventDefault();
        cycleTheme();
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (gameState === 'START') {
          startGame();
        } else if (gameState === 'GAMEOVER') {
          handlePlayAgainFromGameOver();
        } else if (gameState === 'PLAYING') {
          handleJump();
        } else if (gameState === 'PAUSED') {
          handleTogglePause();
        }
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        if (gameState === 'PLAYING') {
          handleFastFallStart();
        }
      } else if (
        e.code === 'KeyR' ||
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        e.code === 'Enter' ||
        e.code === 'KeyZ'
      ) {
        e.preventDefault();
        if (gameState === 'PLAYING') {
          handleRotate();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        handleFastFallEnd();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    gameState,
    isSettingsOpen,
    isMissionsOpen,
    isLegalOpen,
    handleJump,
    handleFastFallStart,
    handleFastFallEnd,
    handleRotate,
    handleTogglePause,
    toggleFullscreen,
    startGame,
    cycleTheme,
  ]);

  const bgWrapperGradient =
    bgTheme === 'deep_cosmos'
      ? 'from-[#0b0726] via-[#060417] to-[#020108]'
      : bgTheme === 'floating_tetris_3d'
      ? 'from-[#0d152b] via-[#080e1e] to-[#03060f]'
      : bgTheme === 'arcade'
      ? 'from-[#140624] via-[#090316] to-[#030109]'
      : bgTheme === 'minimal'
      ? 'from-[#070e1e] via-[#040712] to-[#010208]'
      : bgTheme === 'glass'
      ? 'from-[#070e20] via-[#030713] to-[#010208]'
      : bgTheme === 'wall3d'
      ? 'from-[#0d1f30] via-[#06101c] to-[#02050a]'
      : bgTheme === 'flappy3d'
      ? 'from-[#180d28] via-[#0b0514] to-[#030108]'
      : currentTheme.bgGradientClass;

  return (
    <div
      id="blocky-flap-wrapper"
      ref={wrapperRef}
      style={{
        width: '100%',
        height: '100vh',
        margin: 0,
        borderRadius: 0,
        border: 'none',
        boxShadow: 'none',
      }}
      className={`relative w-full h-full min-h-screen h-[100dvh] m-0 p-0 border-0 rounded-none shadow-none flex flex-col items-center justify-center bg-gradient-to-b ${bgWrapperGradient} overflow-hidden select-none transition-colors duration-300 ${
        isShaking ? 'animate-shake' : ''
      }`}
    >

      <canvas
        id="game-canvas"
        ref={canvasRef}
        width={400}
        height={640}
        className="relative z-10 w-full h-full max-h-screen max-w-full aspect-[400/640] object-contain block cursor-pointer transition-all"
        onPointerDown={(e) => {
          e.preventDefault();
          if (gameState === 'START') startGame();
          else if (gameState === 'PLAYING') handleJump();
          else if (gameState === 'PAUSED') handleTogglePause();
        }}
      />

      {/* Celebration Toast for Unlocked Badges */}
      {unlockedToast && (
        <div
          id="badge-unlocked-toast"
          className="absolute top-14 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1.5 rounded-full bg-slate-900/95 border border-amber-400 text-amber-300 font-extrabold text-xs flex items-center gap-2 shadow-[0_0_20px_rgba(250,204,21,0.6)] animate-bounce"
        >
          <span className="text-base">{unlockedToast.icon}</span>
          <span>{t.missionsBadgeUnlocked}</span>
          <span className="text-white font-mono bg-amber-500/20 px-1.5 py-0.5 rounded">
            {unlockedToast.name}
          </span>
        </div>
      )}

      {/* Top HUD Bar */}
      <div
        id="game-hud-bar"
        className="absolute top-0 left-0 w-full px-2.5 sm:px-3 pt-[max(0.6rem,env(safe-area-inset-top))] flex justify-between items-center z-10 pointer-events-none"
      >
        {/* Left Side: Score & Shape */}
        <div className="flex items-center gap-1 sm:gap-1.5 pointer-events-auto min-w-0 flex-shrink">
          {/* Score Badge */}
          <div
            className="bg-slate-900/85 backdrop-blur border rounded-full px-2 sm:px-2.5 py-0.5 sm:py-1 font-extrabold text-xs sm:text-sm flex items-center gap-1 shadow-sm transition-all shrink-0"
            style={{
              borderColor: `${currentTheme.primaryGlow}66`,
              color: currentTheme.primaryGlow,
            }}
          >
            <span className="text-[10px] text-slate-400">{t.hudScore}:</span>
            <span>{currentScore}</span>
            {currentCombo >= 2 && gameState === 'PLAYING' && (
              <span
                id="hud-combo-badge"
                className="ml-0.5 px-1.5 py-0.2 rounded-full text-[9px] font-black tracking-wider animate-pulse flex items-center gap-0.5 border shrink-0"
                style={{
                  backgroundColor:
                    currentCombo >= 4
                      ? 'rgba(236, 72, 153, 0.25)'
                      : currentCombo === 3
                      ? 'rgba(245, 158, 11, 0.25)'
                      : 'rgba(6, 182, 212, 0.25)',
                  borderColor:
                    currentCombo >= 4
                      ? '#ec4899'
                      : currentCombo === 3
                      ? '#f59e0b'
                      : '#06b6d4',
                  color:
                    currentCombo >= 4
                      ? '#f472b6'
                      : currentCombo === 3
                      ? '#fbbf24'
                      : '#67e8f9',
                }}
              >
                <span>{currentCombo >= 3 ? '🔥' : '⚡'}</span>
                <span>{currentCombo}x</span>
              </span>
            )}
          </div>

          {/* Current Block Shape & Angle Indicator */}
          <div className="bg-slate-900/80 backdrop-blur border border-slate-700/60 rounded-full px-1.5 sm:px-2 py-0.5 text-slate-200 font-semibold text-[10px] sm:text-[11px] flex items-center gap-1 shrink-0">
            <span
              className="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-sm"
              style={{ backgroundColor: TETROMINOES[activeShape].color }}
            />
            <span className="text-slate-400 text-[9px] sm:text-[10px]">({activeRot * 90}°)</span>
          </div>

          {/* Dynamic Speed Indicator Badge (Only shown on wider screens or elevated speeds) */}
          {gameState === 'PLAYING' && currentSpeed > 2.4 && (
            <div
              id="hud-speed-badge"
              className="bg-slate-900/80 backdrop-blur border border-sky-500/50 rounded-full px-1.5 py-0.5 text-sky-300 font-mono font-bold text-[9px] sm:text-[10px] hidden sm:flex items-center gap-0.5 shadow-[0_0_8px_rgba(56,189,248,0.3)] shrink-0"
              title={`${t.speedLevel}: ${currentSpeed.toFixed(1)}x`}
            >
              <span className="text-sky-400">⚡</span>
              <span>{currentSpeed.toFixed(1)}x</span>
            </div>
          )}
        </div>

        {/* Right Side: High Score, Actions, Settings & Pause Button (Inline in single row) */}
        <div className="flex items-center gap-1 pointer-events-auto shrink-0">
          {/* Best Score Trophy */}
          <div className="bg-slate-900/85 backdrop-blur border border-yellow-400/40 rounded-full px-1.5 sm:px-2 py-0.5 sm:py-1 text-yellow-400 font-bold text-[11px] sm:text-xs flex items-center gap-1 shadow-[0_0_8px_rgba(255,215,0,0.25)] shrink-0">
            <span>🏆</span>
            <span>{highScore}</span>
          </div>

          {/* Daily Missions Trigger Button (🎯) */}
          <button
            id="hud-missions-btn"
            type="button"
            onClick={() => setIsMissionsOpen(true)}
            title={t.missionsTitle}
            className="relative w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-slate-900/80 border border-slate-700 hover:border-amber-400 flex items-center justify-center text-slate-300 hover:text-white transition text-xs shadow-sm hover:scale-105 shrink-0"
          >
            <span>🎯</span>
            {MISSION_DEFINITIONS.filter(
              (m) => missionsState.missions[m.id]?.completed && !missionsState.missions[m.id]?.claimed
            ).length > 0 && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-rose-500 text-[9px] font-black text-white flex items-center justify-center animate-pulse">
                {
                  MISSION_DEFINITIONS.filter(
                    (m) => missionsState.missions[m.id]?.completed && !missionsState.missions[m.id]?.claimed
                  ).length
                }
              </span>
            )}
          </button>



          {/* Settings Button (⚙️) */}
          <button
            id="hud-settings-btn"
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            title={t.settingsTitle}
            className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-slate-900/80 border border-slate-700 hover:border-slate-500 flex items-center justify-center text-slate-300 hover:text-white transition text-xs shadow-sm hover:scale-105 shrink-0"
            style={{
              borderColor: `${currentTheme.primaryGlow}55`,
              color: currentTheme.primaryGlow,
            }}
          >
            <Settings className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          </button>

          {/* Dedicated Pause / Resume Button (Integrated cleanly inline, no overlap) */}
          {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
            <button
              id="pause-toggle-btn"
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleTogglePause();
              }}
              title={t.pauseTooltip}
              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border flex items-center justify-center transition text-xs sm:text-xs font-black shadow-md shrink-0 select-none ${
                gameState === 'PAUSED'
                  ? 'bg-yellow-500/30 border-yellow-400 text-yellow-300 shadow-[0_0_12px_rgba(250,204,21,0.6)] scale-105 ring-1 ring-yellow-400/50'
                  : 'bg-amber-500/15 border-amber-500/40 hover:border-amber-400 text-amber-300 hover:text-white active:scale-95'
              }`}
            >
              {gameState === 'PAUSED' ? '▶' : '⏸'}
            </button>
          )}
        </div>
      </div>

      {/* Active Invincibility Shield HUD Indicator */}
      {gameState === 'PLAYING' && isShieldActive && (
        <div
          id="hud-shield-active-pill"
          className="absolute top-12 left-1/2 -translate-x-1/2 z-20 pointer-events-none flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/85 backdrop-blur-md border border-cyan-400 shadow-[0_0_15px_rgba(56,189,248,0.5)] animate-pulse"
        >
          <Shield className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-[10px] font-black uppercase tracking-wider text-cyan-200">
            {t.shieldActiveBadge}
          </span>
          <div className="w-10 h-1.5 rounded-full bg-slate-800 overflow-hidden ml-1 border border-cyan-400/40">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-sky-300 transition-all duration-200"
              style={{ width: `${Math.max(0, Math.min(100, shieldRemainingPct * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* General Notification Toast (Supports Info, Success, and Warning styles) */}
      {generalToast && (
        <div
          id="general-notification-toast"
          className={`absolute top-14 left-1/2 -translate-x-1/2 z-50 max-w-[90%] px-3.5 py-2 font-bold text-xs rounded-xl flex items-center gap-2 backdrop-blur text-center animate-bounce ${
            generalToastType === 'warning'
              ? 'bg-rose-950/95 border border-rose-400 text-rose-200 shadow-[0_0_22px_rgba(244,63,94,0.55)]'
              : generalToastType === 'success'
              ? 'bg-emerald-950/95 border border-emerald-400 text-emerald-200 shadow-[0_0_22px_rgba(52,211,153,0.55)]'
              : 'bg-slate-900/95 border border-cyan-400 text-cyan-200 shadow-[0_0_20px_rgba(6,182,212,0.4)]'
          }`}
        >
          <span>
            {generalToastType === 'warning' ? '⚠️' : generalToastType === 'success' ? '✅' : '✨'}
          </span>
          <span>{generalToast}</span>
        </div>
      )}

      {/* Floating Instructional Guide with Smooth 5s Auto Fade-out */}
      {gameState === 'PLAYING' && (
        <div
          id="floating-instructions-guide"
          className={`absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none transition-all duration-1000 transform ${
            showControlsGuide
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-0 translate-y-3 scale-95 pointer-events-none'
          }`}
          style={{
            bottom: isStandaloneMode
              ? 'calc(195px + env(safe-area-inset-bottom, 0px))'
              : 'calc(165px + env(safe-area-inset-bottom, 0px))',
          }}
        >
          <div
            className="px-4 py-2 rounded-full bg-slate-950/90 backdrop-blur-md border flex items-center gap-2 font-bold text-[11px] sm:text-xs tracking-wide shadow-xl whitespace-nowrap"
            style={{
              borderColor: `${currentTheme.primaryGlow}99`,
              color: '#ffffff',
              boxShadow: `0 0 20px ${currentTheme.primaryGlow}55`,
            }}
          >
            <span className="text-sm animate-pulse">🕹️</span>
            <span>{t.floatingControlsGuide}</span>
          </div>
        </div>
      )}

      {/* Touch Buttons for Mobile & Onscreen Play */}
      {gameState === 'PLAYING' && (
        <div
          id="touch-controls-container"
          className="touch-controls absolute left-0 w-full px-4 sm:px-6 flex justify-between items-center pointer-events-none z-10"
          style={{
            bottom: isStandaloneMode
              ? 'calc(98px + env(safe-area-inset-bottom, 0px))'
              : 'calc(68px + env(safe-area-inset-bottom, 0px))',
          }}
        >
          {/* Left Thumb: Jump */}
          <button
            id="touch-jump-btn"
            type="button"
            className="pointer-events-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 bg-slate-950/85 backdrop-blur active:scale-90 flex flex-col items-center justify-center transition shadow-lg"
            style={{
              borderColor: currentTheme.primaryGlow,
              color: currentTheme.primaryGlow,
              boxShadow: `0 0 20px ${currentTheme.primaryGlow}55`,
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              handleJump();
            }}
          >
            <span className="text-xl sm:text-2xl leading-none">▲</span>
            <span className="text-[9px] sm:text-[10px] font-extrabold tracking-wider mt-0.5">{t.ctrlJump}</span>
          </button>

          {/* Center Thumb: Fast Fall (Hold to dive quickly) */}
          <button
            id="touch-fastfall-btn"
            type="button"
            className={`pointer-events-auto w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 bg-slate-950/85 backdrop-blur flex flex-col items-center justify-center transition shadow-lg select-none touch-none ${
              isFastFalling
                ? 'scale-95 ring-2 ring-sky-400 bg-sky-950/90 shadow-[0_0_22px_#38bdf8aa]'
                : 'active:scale-90 shadow-[0_0_12px_rgba(2,132,199,0.35)]'
            }`}
            style={{
              borderColor: isFastFalling ? '#38bdf8' : '#0284c7',
              color: isFastFalling ? '#38bdf8' : '#7dd3fc',
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              handleFastFallStart();
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              e.preventDefault();
              handleFastFallEnd();
            }}
            onPointerCancel={(e) => {
              e.stopPropagation();
              e.preventDefault();
              handleFastFallEnd();
            }}
            onPointerLeave={(e) => {
              e.stopPropagation();
              e.preventDefault();
              handleFastFallEnd();
            }}
          >
            <span className="text-lg sm:text-xl leading-none">▼</span>
            <span className="text-[8px] sm:text-[9px] font-extrabold tracking-wider mt-0.5">{t.ctrlFastFall}</span>
          </button>

          {/* Right Thumb: Rotate */}
          <button
            id="touch-rotate-btn"
            type="button"
            className="pointer-events-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 bg-slate-950/85 backdrop-blur active:scale-90 flex flex-col items-center justify-center transition shadow-lg"
            style={{
              borderColor: currentTheme.secondaryGlow,
              color: currentTheme.secondaryGlow,
              boxShadow: `0 0 20px ${currentTheme.secondaryGlow}55`,
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              handleRotate();
            }}
          >
            <span className="text-xl sm:text-2xl leading-none">↻</span>
            <span className="text-[8px] sm:text-[9px] font-extrabold tracking-wider mt-0.5">{t.ctrlRotate}</span>
          </button>
        </div>
      )}

      {/* Start Screen Overlay (Clean & Minimalist with Settings Modal Trigger) */}
      {gameState === 'START' && (
        <div
          id="start-screen-overlay"
          className="absolute inset-0 w-full h-full bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-start sm:justify-center px-3.5 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center z-20 overflow-y-auto overscroll-contain"
        >
          <div className="w-full max-w-sm my-auto flex flex-col items-center py-2">
            {/* Top Quick Bar */}
            <div className="w-full max-w-xs flex items-center justify-end mb-2">
              {/* ⚙️ Settings Button in Top-Right */}
            <button
              id="start-screen-settings-btn"
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              title={t.settingsTitle}
              className="px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-700/80 hover:border-slate-500 text-slate-200 hover:text-white font-bold text-xs flex items-center gap-1.5 transition shadow-sm hover:scale-105 active:scale-95"
              style={{
                borderColor: `${currentTheme.primaryGlow}77`,
                color: currentTheme.primaryGlow,
                boxShadow: `0 0 10px ${currentTheme.primaryGlow}22`,
              }}
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="text-[11px] font-mono tracking-wider">{t.settingsTitle}</span>
            </button>
          </div>

          {availableUpdateVersion && (
            <div
              id="start-update-banner"
              className="w-full max-w-xs mb-2.5 px-3 py-1.5 rounded-xl bg-cyan-950/80 border border-cyan-400/50 shadow-lg flex items-center justify-between gap-2 animate-fadeIn"
            >
              <span className="text-xs font-semibold text-cyan-200 flex items-center gap-1.5 text-left">
                <RefreshCw className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>New update available</span>
              </span>
              <button
                type="button"
                onClick={handleApplyAppUpdate}
                disabled={isApplyingUpdate}
                className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-extrabold text-[11px] tracking-wide transition active:scale-95 shrink-0"
              >
                {isApplyingUpdate ? "..." : "Reload"}
              </button>
            </div>
          )}

          <div className="relative mb-1">
            <h1
              className="text-3xl sm:text-4xl font-black tracking-widest uppercase"
              style={{
                color: currentTheme.primaryGlow,
                filter: `drop-shadow(0 0 16px ${currentTheme.primaryGlow}99)`,
              }}
            >
              {t.gameTitle}
            </h1>
          </div>
          <p className="text-xs font-semibold text-slate-300 tracking-wider mb-2.5">
            {t.gameSubtitle}
          </p>

          {/* Quick Instructions Card (Visible by default for first 2 runs; after 2 runs, collapses into clean toggle) */}
          {instructionViews >= 2 && (
            <button
              id="toggle-instructions-btn"
              type="button"
              onClick={() => setIsInstructionsExpanded((prev) => !prev)}
              className="w-full max-w-xs py-1.5 px-3 mb-2 rounded-xl bg-slate-900/85 border border-slate-700/60 hover:border-slate-500 text-slate-300 text-xs font-semibold flex items-center justify-between transition active:scale-95 shadow-md"
            >
              <span className="flex items-center gap-1.5 text-cyan-400">
                <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                <span>{t.howToPlayToggle}</span>
              </span>
              <span className="text-slate-400 text-[10px] font-mono">
                {isInstructionsExpanded ? t.howToPlayHide : '▼'}
              </span>
            </button>
          )}

          {(isInstructionsExpanded || instructionViews < 2) && (
            <div className="w-full max-w-xs bg-slate-900/80 border border-slate-700/60 rounded-xl p-2.5 mb-2.5 text-left text-xs text-slate-300 space-y-1.5 shadow-xl transition-all">
              <div className="flex items-start gap-2">
                <span
                  className="px-1.5 py-0.5 rounded font-mono font-bold text-[10px] shrink-0 border"
                  style={{
                    backgroundColor: `${currentTheme.primaryGlow}22`,
                    color: currentTheme.primaryGlow,
                    borderColor: `${currentTheme.primaryGlow}55`,
                  }}
                >
                  {t.tapLabel}
                </span>
                <span className="text-[11px]">{t.tapDesc}</span>
              </div>
              <div className="flex items-start gap-2">
                <span
                  className="px-1.5 py-0.5 rounded font-mono font-bold text-[10px] shrink-0 border"
                  style={{
                    backgroundColor: `${currentTheme.secondaryGlow}22`,
                    color: currentTheme.secondaryGlow,
                    borderColor: `${currentTheme.secondaryGlow}55`,
                  }}
                >
                  {t.rotateLabel}
                </span>
                <span className="text-[11px]">{t.rotateDesc}</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="bg-sky-500/20 text-sky-300 border border-sky-500/40 px-1.5 py-0.5 rounded font-mono font-bold text-[10px] shrink-0">
                  {t.fastFallLabel}
                </span>
                <span className="text-[11px]">{t.fastFallDesc}</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-1.5 py-0.5 rounded font-mono font-bold text-[10px] shrink-0">
                  {t.pointsLabel}
                </span>
                <span className="text-[11px]">{t.pointsDesc}</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.5 rounded font-mono font-bold text-[10px] shrink-0">
                  {t.comboGuideLabel}
                </span>
                <span className="text-[11px]">{t.comboGuideDesc}</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 px-1.5 py-0.5 rounded font-mono font-bold text-[10px] shrink-0">
                  🛡️ {t.shieldPowerupName}
                </span>
                <span className="text-[11px]">{t.shieldDesc}</span>
              </div>
            </div>
          )}

          {/* Daily Missions Panel BELOW Instructions */}
          <DailyMissionsCard
            missionsState={missionsState}
            onOpenModal={() => setIsMissionsOpen(true)}
            onClaim={handleClaimMission}
            t={t}
            currentTheme={currentTheme}
          />

          {/* Leaderboard Card with Local / Global Toggle */}
          <div className="w-full max-w-xs bg-slate-900/90 border border-amber-500/35 rounded-xl p-2.5 mb-2.5 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-2">
              {/* Tab Selector Buttons */}
              <div className="flex items-center gap-1 bg-slate-950/70 p-0.5 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => setLeaderboardTab('local')}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition flex items-center gap-1 ${
                    leaderboardTab === 'local'
                      ? 'bg-amber-500/25 text-amber-300 border border-amber-400/50 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>{t.tabLocal}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLeaderboardTab('global');
                    loadGlobalScores();
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition flex items-center gap-1 ${
                    leaderboardTab === 'global'
                      ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-400/50 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>{t.tabGlobal}</span>
                </button>
              </div>

              {leaderboardTab === 'local' ? (
                <span className="text-[10px] text-slate-400 font-mono">
                  {todayDateStr} • {t.resetsDaily}
                </span>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-cyan-400/90 font-mono">
                    {isGlobalOffline ? (
                      <span className="text-amber-400 text-[9px]">{t.offlineNotice}</span>
                    ) : (
                      <span>{t.globalTop5Title}</span>
                    )}
                  </span>
                  {globalEntries.length > 0 && !isGlobalOffline && (
                    <button
                      type="button"
                      onClick={handleClearGlobalLeaderboard}
                      title={t.clearLeaderboardBtn}
                      className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Local View */}
            {leaderboardTab === 'local' ? (
              dailyScores.length === 0 ? (
                <p className="text-[11px] text-slate-400 text-center py-1">
                  {t.dailyLeaderboardEmpty}
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-1.5 text-center">
                  {[0, 1, 2].map((idx) => {
                    const sc = dailyScores[idx];
                    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉';
                    const labelColor =
                      idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-slate-200' : 'text-amber-500';
                    return (
                      <div
                        key={idx}
                        className={`rounded-lg py-1 px-1 border ${
                          sc !== undefined
                            ? 'bg-slate-800/80 border-slate-700'
                            : 'bg-slate-950/40 border-slate-800/40'
                        }`}
                      >
                        <div className="text-[10px] text-slate-400 font-bold">{medal} #{idx + 1}</div>
                        <div className={`font-mono font-black text-xs sm:text-sm ${labelColor}`}>
                          {sc !== undefined ? sc : '--'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              /* Global View */
              <div className="space-y-1">
                {isLoadingGlobal && globalEntries.length === 0 ? (
                  <p className="text-[11px] text-slate-400 text-center py-2 animate-pulse">Loading scores...</p>
                ) : globalEntries.length === 0 ? (
                  <div className="py-2 px-2 text-center rounded-lg bg-slate-950/60 border border-slate-800/80">
                    <p className="text-[10px] text-slate-400">{t.globalLeaderboardEmpty}</p>
                    <div className="grid grid-cols-3 gap-1 mt-1.5 text-[10px] font-mono text-slate-500">
                      <div className="py-0.5 rounded bg-slate-900/60 border border-slate-800/50">🥇 #1 --</div>
                      <div className="py-0.5 rounded bg-slate-900/60 border border-slate-800/50">🥈 #2 --</div>
                      <div className="py-0.5 rounded bg-slate-900/60 border border-slate-800/50">🥉 #3 --</div>
                    </div>
                  </div>
                ) : (
                  <>
                    {(isTop100Expanded ? globalEntries.slice(0, 100) : globalEntries.slice(0, 5)).map((entry, idx) => {
                    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                    const displayName = entry.name || entry.tag || 'AAA';
                    return (
                      <div
                        key={`${displayName}-${entry.score}-${idx}`}
                        className="flex items-center justify-between px-2 py-0.5 rounded text-xs bg-slate-950/50 border border-slate-800/70 text-slate-300"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 text-center text-[10px] font-bold text-slate-400">{medal}</span>
                          <span className="font-mono font-black tracking-widest text-cyan-300">{displayName}</span>
                        </div>
                        <span className="font-mono font-bold text-slate-100 text-xs">{entry.score} pts</span>
                      </div>
                    );
                  })
                    }
                    {globalEntries.length > 5 && (
                      <button
                        type="button"
                        onClick={() => setIsTop100Expanded((prev) => !prev)}
                        className="w-full mt-1.5 py-1 px-2.5 rounded-lg bg-slate-950/80 border border-slate-800 hover:border-cyan-500/50 text-[10px] text-cyan-300 font-mono font-bold flex items-center justify-between transition cursor-pointer"
                      >
                        <span>{isTop100Expanded ? "▲ Hide Top 100" : `▼ View Top 100 (${globalEntries.length})`}</span>
                        <span className="text-[9px] text-slate-500">Cloudflare D1</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Starting Tetromino Block Selector */}
          <div className="w-full max-w-xs bg-slate-900/90 border border-slate-700/60 rounded-xl p-2 mb-2.5 shadow-md">
            <div className="flex items-center justify-between mb-1.5 px-0.5">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
                🧩 {t.chooseBlockTitle}
              </span>
              <span className="text-[9px] font-mono text-cyan-400 font-bold">
                {selectedShape === 'MORPH' ? t.blockAdaptive : TETROMINOES[selectedShape].name}
              </span>
            </div>

            <div className="grid grid-cols-8 gap-1">
              {/* Adaptive Morph option */}
              <button
                id="block-select-morph"
                type="button"
                onClick={() => setSelectedShape('MORPH')}
                title={t.blockAdaptive}
                className={`col-span-1 h-9 rounded-lg border flex flex-col items-center justify-center transition active:scale-95 ${
                  selectedShape === 'MORPH'
                    ? 'bg-cyan-500/25 border-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.5)] text-cyan-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-600'
                }`}
              >
                <span className="text-xs">🔄</span>
                <span className="text-[7px] font-bold uppercase tracking-tight">Auto</span>
              </button>

              {/* 7 Tetromino types: O, I, T, L, J, S, Z */}
              {(['O', 'I', 'T', 'L', 'J', 'S', 'Z'] as TetrominoType[]).map((shapeKey) => {
                const isSelected = selectedShape === shapeKey;
                const def = TETROMINOES[shapeKey];
                return (
                  <button
                    key={shapeKey}
                    id={`block-select-${shapeKey.toLowerCase()}`}
                    type="button"
                    onClick={() => setSelectedShape(shapeKey)}
                    title={def.name}
                    className={`col-span-1 h-9 rounded-lg border flex flex-col items-center justify-center transition active:scale-95 ${
                      isSelected
                        ? 'border-2 scale-105 shadow-md'
                        : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-600 opacity-75 hover:opacity-100'
                    }`}
                    style={{
                      borderColor: isSelected ? def.color : undefined,
                      backgroundColor: isSelected ? `${def.color}25` : undefined,
                      boxShadow: isSelected ? `0 0 12px ${def.glowColor}` : undefined,
                    }}
                  >
                    <span className="text-xs font-black font-mono" style={{ color: def.color }}>
                      {shapeKey}
                    </span>
                    <span className="text-[6.5px] font-mono text-slate-400 uppercase">
                      {shapeKey === 'O' ? 'Sq' : shapeKey}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="text-xs text-amber-300 mb-2 font-bold flex items-center gap-1.5">
            <span>🏆 {t.highScorePrefix}</span>
            <span className="text-sm text-yellow-300">{highScore}</span>
          </div>


          <button
            id="start-game-btn"
            type="button"
            onClick={startGame}
            className="w-full max-w-xs py-3 px-6 rounded-full font-black text-sm uppercase tracking-widest text-slate-950 shadow-lg active:scale-95 transition"
            style={{
              background: `linear-gradient(135deg, ${currentTheme.primaryGlow}, ${currentTheme.secondaryGlow})`,
              boxShadow: `0 0 25px ${currentTheme.primaryGlow}88`,
            }}
          >
            {t.startBtn}
          </button>

            {/* Start Screen Footer Legal Links */}
            <div className="mt-3 flex items-center justify-center gap-2 text-[10px] text-slate-400">
              <button
                id="start-screen-legal-btn"
                type="button"
                onClick={() => setIsLegalOpen(true)}
                className="hover:text-cyan-300 transition flex items-center gap-1 underline underline-offset-2 decoration-slate-700 hover:decoration-cyan-400"
              >
                <Shield className="w-3 h-3 text-cyan-400" />
                <span>{t.legalLink}</span>
              </button>
              <span>•</span>
              <button
                id="start-screen-settings-link"
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="hover:text-slate-200 transition"
              >
                {t.settingsTitle}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pause Screen Overlay */}
      {gameState === 'PAUSED' && (
        <div
          id="pause-screen-overlay"
          className="absolute inset-0 w-full h-full bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-start sm:justify-center px-3.5 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center z-20 overflow-y-auto overscroll-contain animate-fadeIn"
        >
          <div className="w-full max-w-sm my-auto flex flex-col items-center py-2">
            <div className="w-16 h-16 rounded-full border-2 border-yellow-400/60 bg-yellow-500/10 flex items-center justify-center mb-3 shadow-[0_0_20px_rgba(250,204,21,0.4)]">
            <span className="text-3xl text-yellow-400 font-mono tracking-widest">||</span>
          </div>

          <h2 className="text-3xl font-black tracking-widest text-yellow-400 uppercase mb-1 drop-shadow-[0_0_15px_rgba(250,204,21,0.7)]">
            {t.pauseTitle}
          </h2>
          <p className="text-xs text-slate-300 mb-2.5">{t.pauseDesc}</p>

          {/* Daily Missions Panel at the TOP of Pause Screen */}
          <div className="w-full max-w-xs bg-slate-900/80 border border-slate-700/60 rounded-xl p-2.5 mb-2.5 shadow-xl flex justify-between items-center text-sm">
            <span className="text-slate-400">{t.hudScore}:</span>
            <span className="font-extrabold text-base" style={{ color: currentTheme.primaryGlow }}>
              {currentScore}
            </span>
          </div>

          <DailyMissionsCard
            missionsState={missionsState}
            onOpenModal={() => setIsMissionsOpen(true)}
            onClaim={handleClaimMission}
            t={t}
            currentTheme={currentTheme}
          />

          <button
            id="resume-game-btn"
            type="button"
            onClick={handleTogglePause}
            className="w-full max-w-xs py-3 px-6 rounded-full font-black text-sm uppercase tracking-widest text-slate-950 bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 shadow-[0_0_25px_rgba(250,204,21,0.6)] active:scale-95 transition mb-2"
          >
            {t.resumeBtn}
          </button>

            {/* Action Row: Home & Settings */}
            <div className="w-full max-w-xs grid grid-cols-2 gap-2">
              <button
                id="pause-home-btn"
                type="button"
                onClick={handleGoHome}
                className="py-2.5 px-3 rounded-xl border border-sky-500/50 bg-sky-950/60 hover:bg-sky-900/80 text-sky-200 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 shadow-md"
              >
                <Home className="w-4 h-4 text-sky-400" />
                <span>{t.homeBtn}</span>
              </button>

              <button
                id="pause-settings-btn"
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="py-2.5 px-3 rounded-xl border border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 shadow-md"
              >
                <Settings className="w-4 h-4 text-slate-400" />
                <span>{t.settingsTitle}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Screen Overlay */}
      {gameState === 'GAMEOVER' && (
        <div
          id="game-over-overlay"
          className="absolute inset-0 w-full h-full bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-start sm:justify-center px-3.5 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center z-20 overflow-y-auto overscroll-contain animate-fadeIn"
        >
          <div className="w-full max-w-sm my-auto flex flex-col items-center py-2">
            {availableUpdateVersion && (
              <div
                id="gameover-update-banner"
                className="w-full max-w-xs mb-2.5 px-3 py-1.5 rounded-xl bg-cyan-950/80 border border-cyan-400/50 shadow-lg flex items-center justify-between gap-2 animate-fadeIn"
              >
                <span className="text-xs font-semibold text-cyan-200 flex items-center gap-1.5 text-left">
                  <RefreshCw className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>New update available</span>
                </span>
                <button
                  type="button"
                  onClick={handleApplyAppUpdate}
                  disabled={isApplyingUpdate}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-extrabold text-[11px] tracking-wide transition active:scale-95 shrink-0"
                >
                  {isApplyingUpdate ? "..." : "Reload"}
                </button>
              </div>
            )}
            <h2 className="text-3xl font-black text-rose-500 tracking-wider uppercase mb-1 drop-shadow-[0_0_15px_rgba(244,63,94,0.7)]">
            {t.gameOverTitle}
          </h2>
          <p className="text-xs text-rose-300 mb-2.5">{t[deathReasonKey]}</p>

          {/* Scores Panel */}
          <div className="w-full max-w-xs bg-slate-900/90 border border-rose-500/30 rounded-xl p-3 mb-2 shadow-2xl">
            <div className="flex justify-between items-center py-0.5 text-sm text-slate-300">
              <span>{t.finalScoreLabel}</span>
              <span className="font-extrabold text-lg" style={{ color: currentTheme.primaryGlow }}>
                {finalScore}
              </span>
            </div>
            <div className="flex justify-between items-center py-0.5 text-sm text-slate-300 border-t border-slate-800">
              <span>{t.highScoreLabel}</span>
              <span className="font-extrabold text-yellow-400 text-lg">{highScore}</span>
            </div>
            {isNewHigh && (
              <div className="mt-1 text-xs font-black text-emerald-400 animate-pulse">
                {t.newHighScoreBadge}
              </div>
            )}
          </div>

          {/* 3-Letter Tag Arcade Submission (Top Score Prompt) */}
          {finalScore > 0 && (
            <div className="w-full max-w-xs bg-slate-900/90 border border-cyan-500/30 rounded-xl p-2.5 mb-2 shadow-xl">
              {!isSubmittedGlobal ? (
                <form onSubmit={handleTagSubmit} className="flex flex-col gap-1.5">
                  <label
                    htmlFor="player-tag-input"
                    className="text-[11px] font-bold text-cyan-300 flex items-center justify-center gap-1"
                  >
                    <span>🏷️</span>
                    <span>{t.enterTagPrompt}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="player-tag-input"
                      type="text"
                      maxLength={3}
                      value={playerTag}
                      onChange={(e) =>
                        setPlayerTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3))
                      }
                      placeholder={t.tagPlaceholder}
                      className="w-24 py-2 px-2 rounded-lg bg-slate-950 border border-cyan-400 text-center font-mono font-black text-base text-cyan-300 tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.4)]"
                    />
                    <button
                      id="submit-tag-btn"
                      type="submit"
                      disabled={isSubmittingGlobal}
                      className="flex-1 py-2 px-3 rounded-lg font-black text-xs uppercase tracking-wider text-slate-950 bg-gradient-to-r from-cyan-400 via-teal-300 to-cyan-300 hover:from-cyan-300 hover:to-teal-200 shadow-[0_0_15px_rgba(6,182,212,0.6)] active:scale-95 transition disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer ring-1 ring-cyan-200/60"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmittingGlobal ? '...' : t.submitBtn}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="text-center py-1">
                  <div className="text-xs font-black text-emerald-400 flex items-center justify-center gap-1">
                    <Check className="w-4 h-4" />
                    <span>{t.submittedBadge}</span>
                    {submittedRank && (
                      <span className="text-cyan-300 font-mono ml-1">
                        {t.globalRankBadge}{submittedRank}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Leaderboard Card in Game Over */}
          <div className="w-full max-w-xs bg-slate-900/90 border border-slate-700/60 rounded-xl p-2.5 mb-2.5 text-xs shadow-xl">
            <div className="flex justify-between items-center mb-1.5 pb-1 border-b border-slate-800">
              <div className="flex items-center gap-1 bg-slate-950/70 p-0.5 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => setLeaderboardTab('local')}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition ${
                    leaderboardTab === 'local'
                      ? 'bg-amber-500/25 text-amber-300 border border-amber-400/50'
                      : 'text-slate-400'
                  }`}
                >
                  {t.tabLocal}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLeaderboardTab('global');
                    loadGlobalScores();
                  }}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition ${
                    leaderboardTab === 'global'
                      ? 'bg-cyan-500/25 text-cyan-300 border border-cyan-400/50'
                      : 'text-slate-400'
                  }`}
                >
                  {t.tabGlobal}
                </button>
              </div>

              {leaderboardTab === 'local' ? (
                <span className="text-[10px] text-slate-400">{todayDateStr}</span>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-cyan-400/80">
                    {isGlobalOffline ? t.offlineNotice : t.globalTop5Title}
                  </span>
                  {globalEntries.length > 0 && !isGlobalOffline && (
                    <button
                      type="button"
                      onClick={handleClearGlobalLeaderboard}
                      title={t.clearLeaderboardBtn}
                      className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Local Daily Leaderboard */}
            {leaderboardTab === 'local' ? (
              <>
                <div className="grid grid-cols-3 gap-1.5 text-center mb-1">
                  {[0, 1, 2].map((idx) => {
                    const sc = dailyScores[idx];
                    const isCurrentGameRank = todayRank === idx + 1;
                    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉';
                    return (
                      <div
                        key={idx}
                        className={`rounded-lg py-1 px-1 border transition ${
                          isCurrentGameRank
                            ? 'bg-amber-500/20 border-amber-400 text-amber-300 ring-1 ring-amber-400/50'
                            : sc !== undefined
                            ? 'bg-slate-800/80 border-slate-700 text-slate-200'
                            : 'bg-slate-950/50 border-slate-800/40 text-slate-500'
                        }`}
                      >
                        <div className="text-[10px] font-bold">{medal} #{idx + 1}</div>
                        <div className="font-mono font-black text-xs sm:text-sm">
                          {sc !== undefined ? sc : '--'}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {todayRank && (
                  <div className="text-center text-[11px] font-bold text-amber-300 pt-0.5 border-t border-slate-800 animate-pulse">
                    ⭐ {t.dailyRankBadge}{todayRank}!
                  </div>
                )}
              </>
            ) : (
              /* Global Leaderboard View */
              <div className="space-y-1">
                {globalEntries.length === 0 ? (
                  <div className="py-2.5 px-2 text-center rounded-lg bg-slate-950/60 border border-slate-800/80">
                    <p className="text-[11px] text-slate-400 font-medium">{t.globalLeaderboardEmpty}</p>
                    <div className="grid grid-cols-3 gap-1.5 mt-2 text-[10px] font-mono text-slate-500">
                      <div className="py-1 rounded bg-slate-900/60 border border-slate-800/50">🥇 #1 --</div>
                      <div className="py-1 rounded bg-slate-900/60 border border-slate-800/50">🥈 #2 --</div>
                      <div className="py-1 rounded bg-slate-900/60 border border-slate-800/50">🥉 #3 --</div>
                    </div>
                  </div>
                ) : (
                  globalEntries.slice(0, 5).map((entry, idx) => {
                    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                    const displayName = entry.name || entry.tag || 'AAA';
                    const isUser = isSubmittedGlobal && displayName === playerTag.toUpperCase();
                    return (
                      <div
                        key={`${displayName}-${entry.score}-${idx}`}
                        className={`flex items-center justify-between px-2 py-0.5 rounded text-xs transition ${
                          isUser
                            ? 'bg-cyan-500/25 border border-cyan-400 text-cyan-200 font-bold ring-1 ring-cyan-400/40'
                            : 'bg-slate-950/50 border border-slate-800/70 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 text-center text-[10px] font-bold text-slate-400">{medal}</span>
                          <span className="font-mono font-black tracking-widest text-cyan-300">{displayName}</span>
                        </div>
                        <span className="font-mono font-bold text-slate-100 text-xs">{entry.score} pts</span>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Rewarded Video Ad Button: FREE REVIVE ▶ - 1x per game */}
          {!hasRevivedThisRun && (
            <button
              id="revive-watch-ad-btn"
              type="button"
              onClick={handleReviveWatchAd}
              className="w-full max-w-xs py-3 px-6 rounded-full font-black text-sm uppercase tracking-widest text-slate-950 bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_22px_rgba(52,211,153,0.7)] hover:shadow-[0_0_30px_rgba(52,211,153,0.9)] ring-1 ring-emerald-300/60 active:scale-95 transition-all duration-150 mb-2.5 flex items-center justify-center gap-2 cursor-pointer animate-pulse"
            >
              <span className="font-mono">{t.reviveWatchAdBtn}</span>
            </button>
          )}

          <button
            id="restart-game-btn"
            type="button"
            onClick={handlePlayAgainFromGameOver}
            className="w-full max-w-xs py-3 px-6 rounded-full font-black text-sm uppercase tracking-widest text-white bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 shadow-[0_0_25px_rgba(244,63,94,0.6)] active:scale-95 transition mb-2"
          >
            {t.playAgainBtn}
          </button>

            {/* Action Row: Home & Settings */}
            <div className="w-full max-w-xs grid grid-cols-2 gap-2">
              <button
                id="gameover-home-btn"
                type="button"
                onClick={handleGoHome}
                className="py-2.5 px-3 rounded-xl border border-sky-500/50 bg-sky-950/60 hover:bg-sky-900/80 text-sky-200 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 shadow-md"
              >
                <Home className="w-4 h-4 text-sky-400" />
                <span>{t.homeBtn}</span>
              </button>

              <button
                id="gameover-settings-btn"
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="py-2.5 px-3 rounded-xl border border-slate-700 bg-slate-900/80 hover:bg-slate-800 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 shadow-md"
              >
                <Settings className="w-4 h-4 text-slate-400" />
                <span>{t.settingsTitle}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pop-up Settings Modal (⚙️) */}
      {isSettingsOpen && (
        <div
          id="settings-modal-overlay"
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setIsSettingsOpen(false)}
        >
          <div
            id="settings-modal-card"
            className="relative w-full max-w-sm max-h-[88vh] overflow-y-auto bg-slate-900/95 border rounded-2xl p-5 shadow-2xl text-slate-200 space-y-4"
            style={{
              borderColor: `${currentTheme.primaryGlow}77`,
              boxShadow: `0 0 30px ${currentTheme.primaryGlow}33`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center border"
                  style={{
                    borderColor: `${currentTheme.primaryGlow}88`,
                    backgroundColor: `${currentTheme.primaryGlow}22`,
                    color: currentTheme.primaryGlow,
                  }}
                >
                  <Settings className="w-4 h-4" />
                </div>
                <h3
                  className="font-black text-base tracking-wider uppercase"
                  style={{ color: currentTheme.primaryGlow }}
                >
                  {t.settingsTitle}
                </h3>
              </div>
              <button
                id="close-settings-btn"
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition"
                title={t.settingsClose}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Language Section */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <span>{t.settingsLangHeader}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {LANGUAGE_OPTIONS.map((item) => {
                  const isSelected = lang === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectLanguage(item.id)}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-between ${
                        isSelected
                          ? 'bg-slate-800 text-white shadow-md'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                      style={{
                        borderColor: isSelected ? currentTheme.primaryGlow : undefined,
                        boxShadow: isSelected ? `0 0 12px ${currentTheme.primaryGlow}44` : undefined,
                        color: isSelected ? currentTheme.primaryGlow : undefined,
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-base">{item.flag}</span>
                        <span>{item.name}</span>
                      </div>
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theme Section */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                <Palette className="w-3.5 h-3.5 text-slate-400" />
                <span>{t.settingsThemeHeader}</span>
              </div>
              <div className="space-y-1.5">
                {THEME_OPTIONS.map((item) => {
                  const isSelected = themeId === item.id;
                  const th = NEON_THEMES[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectTheme(item.id)}
                      className={`w-full py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-between ${
                        isSelected
                          ? 'bg-slate-800 text-white shadow-md'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                      style={{
                        borderColor: isSelected ? th.primaryGlow : undefined,
                        boxShadow: isSelected ? `0 0 14px ${th.primaryGlow}44` : undefined,
                      }}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex items-center gap-1">
                          <span
                            className="w-3.5 h-3.5 rounded-full inline-block shadow-sm"
                            style={{ backgroundColor: th.primaryGlow, boxShadow: `0 0 8px ${th.primaryGlow}` }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full inline-block shadow-sm"
                            style={{ backgroundColor: th.secondaryGlow, boxShadow: `0 0 8px ${th.secondaryGlow}` }}
                          />
                        </div>
                        <span className={isSelected ? 'text-white' : 'text-slate-300'}>{item.name}</span>
                      </div>
                      {isSelected ? (
                        <span
                          className="text-[10px] font-mono px-2 py-0.5 rounded-full border"
                          style={{ borderColor: th.primaryGlow, color: th.primaryGlow }}
                        >
                          ACTIVE
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-mono">{item.badge}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Background Theme Section (Cyber Matrix, Tech Blueprint, Sunset 80s, Deep Cosmos, Cyber City) */}
            <div className="space-y-2 pt-2.5 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t.settingsBgHeader}</span>
                </div>
                <span
                  className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border"
                  style={{
                    borderColor: `${currentTheme.primaryGlow}55`,
                    color: currentTheme.primaryGlow,
                  }}
                >
                  {BACKGROUND_THEME_OPTIONS.find((b) => b.id === bgTheme || (b.id === 'cyber_matrix' && bgTheme === 'classic'))?.badge || 'THEMES'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {BACKGROUND_THEME_OPTIONS.map((item) => {
                  const isSelected = bgTheme === item.id || (item.id === 'cyber_matrix' && bgTheme === 'classic');
                  const label = t[item.nameKey] || item.desc;
                  return (
                    <button
                      key={item.id}
                      id={`settings-bg-theme-${item.id}`}
                      type="button"
                      onClick={() => selectBgTheme(item.id)}
                      className={`w-full p-2.5 rounded-xl border text-left transition flex items-center justify-between gap-3 relative overflow-hidden active:scale-[0.98] ${
                        isSelected
                          ? 'bg-slate-800/95 text-white shadow-md'
                          : 'bg-slate-900/60 hover:bg-slate-800/60 text-slate-300 border-slate-700/60'
                      }`}
                      style={
                        isSelected
                          ? {
                              borderColor: currentTheme.primaryGlow,
                              boxShadow: `0 0 14px ${currentTheme.primaryGlow}44`,
                            }
                          : undefined
                      }
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl shrink-0">{item.icon}</span>
                        <div className="min-w-0">
                          <div className="text-xs font-black tracking-wide text-white truncate flex items-center gap-2">
                            <span>{label}</span>
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300 font-normal">
                              {item.badge}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">
                            {item.desc}
                          </div>
                        </div>
                      </div>
                      {isSelected ? (
                        <span
                          className="text-[9px] font-mono font-bold px-2 py-0.5 rounded border shrink-0"
                          style={{
                            borderColor: currentTheme.primaryGlow,
                            color: currentTheme.primaryGlow,
                            backgroundColor: `${currentTheme.primaryGlow}22`,
                          }}
                        >
                          ACTIVE
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-mono shrink-0 hover:text-slate-300">
                          SELECT
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Audio Settings Rows (BGM Music & Sound FX Toggles + Volume Sliders) */}
            <div className="pt-2.5 border-t border-slate-800 space-y-2.5 text-left">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5 uppercase tracking-wider">
                  <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                  <span>{t.audioSettingsHeader || 'Audio Controls'}</span>
                </span>
              </div>

              {/* Background Music Card */}
              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20">
                      <Music className="w-3.5 h-3.5" />
                    </span>
                    <span className="text-xs font-bold text-slate-200">{t.musicTitle}</span>
                  </div>
                  <button
                    id="settings-music-toggle-btn"
                    type="button"
                    onClick={toggleMusic}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1 transition ${
                      isMusicOn
                        ? 'bg-sky-500/20 border-sky-500/50 text-sky-300 shadow-[0_0_10px_rgba(56,189,248,0.25)]'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    <span>{isMusicOn ? t.musicOn : t.musicOff}</span>
                  </button>
                </div>
                {/* BGM Volume Slider */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>Volume</span>
                    <span className="text-sky-300 font-bold">{Math.round(bgmVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={Math.round(bgmVolume * 100)}
                    onChange={(e) => handleBgmVolumeChange(Number(e.target.value) / 100)}
                    className="w-full accent-sky-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg appearance-none"
                    aria-label="Background Music Volume"
                  />
                </div>
                {/* Music Track Selector */}
                <div className="pt-1 border-t border-slate-800/80 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>Music Track</span>
                    <span className="text-sky-300 font-bold">
                      {BGM_TRACK_OPTIONS.find((tr) => tr.id === (!isMusicOn ? 'off' : musicTrack))?.label || 'Off'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BGM_TRACK_OPTIONS.map((track) => {
                      const activeTrackId: BgmTrackId = !isMusicOn ? 'off' : musicTrack;
                      const isSelected = activeTrackId === track.id;
                      return (
                        <button
                          key={track.id}
                          id={`settings-music-track-${track.id}`}
                          type="button"
                          onClick={() => handleSelectMusicTrack(track.id)}
                          className={`px-2.5 py-1.5 rounded-lg border text-left transition active:scale-95 ${
                            isSelected
                              ? 'bg-sky-500/20 border-sky-400 text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.25)]'
                              : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                          }`}
                        >
                          <div className="text-[11px] font-bold leading-tight">{track.label}</div>
                          <div className="text-[9px] text-slate-400/90 leading-tight truncate">{track.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Sound Effects (SFX) Card */}
              <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {isSoundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                    </span>
                    <span className="text-xs font-bold text-slate-200">{t.soundTitle || '8-BIT SFX'}</span>
                  </div>
                  <button
                    id="settings-sound-toggle-btn"
                    type="button"
                    onClick={toggleSound}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border flex items-center gap-1 transition ${
                      isSoundOn
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.25)]'
                        : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    <span>{isSoundOn ? t.soundOn : t.soundOff}</span>
                  </button>
                </div>
                {/* SFX Volume Slider */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>Volume</span>
                    <span className="text-emerald-300 font-bold">{Math.round(sfxVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={Math.round(sfxVolume * 100)}
                    onChange={(e) => handleSfxVolumeChange(Number(e.target.value) / 100)}
                    className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg appearance-none"
                    aria-label="Sound Effects Volume"
                  />
                </div>
              </div>
            </div>

            {/* Game Guide Section */}
            <div className="pt-2.5 border-t border-slate-800 space-y-1.5 text-left">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-sky-400" />
                  <span>GAME INSTRUCTIONS</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {instructionViews >= 2 ? '2/2 (Hidden)' : `${instructionViews}/2 (Active)`}
                </span>
              </div>
              <button
                type="button"
                onClick={handleResetInstructions}
                className="w-full py-1.5 px-3 rounded-xl border border-sky-500/40 bg-sky-950/40 hover:bg-sky-900/50 text-sky-300 text-xs font-bold flex items-center justify-center gap-2 transition active:scale-95 shadow-sm"
              >
                <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
                <span>{t.resetInstructionsBtn}</span>
              </button>
            </div>

            {/* Global Leaderboard Clear Section */}
            <div className="pt-2 border-t border-slate-800 space-y-1.5 text-left">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  <span>GLOBAL LEADERBOARD</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {globalEntries.length} {globalEntries.length === 1 ? 'score' : 'scores'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearGlobalLeaderboard}
                disabled={isLoadingGlobal}
                className="w-full py-1.5 px-3 rounded-xl border border-rose-500/40 bg-rose-950/40 hover:bg-rose-900/50 text-rose-300 text-xs font-bold flex items-center justify-center gap-2 transition active:scale-95 disabled:opacity-50 shadow-sm"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>{isLoadingGlobal ? '...' : t.clearLeaderboardBtn}</span>
              </button>
            </div>

            {/* App Version & Updates Section */}
            <div className="pt-2 border-t border-slate-800 space-y-1.5 text-left">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                  <span>APP VERSION</span>
                </span>
                <span className="text-[10px] font-mono text-cyan-400">v{currentAppVersion}</span>
              </div>

              {availableUpdateVersion ? (
                <div
                  id="settings-update-banner"
                  className="w-full px-3 py-2 rounded-xl bg-cyan-950/80 border border-cyan-400/50 flex items-center justify-between gap-2"
                >
                  <div className="text-left">
                    <div className="text-xs font-bold text-cyan-200">New update available</div>
                    <div className="text-[10px] font-mono text-cyan-400">v{availableUpdateVersion}</div>
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyAppUpdate}
                    disabled={isApplyingUpdate}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-extrabold text-xs tracking-wide transition active:scale-95 shrink-0"
                  >
                    {isApplyingUpdate ? "..." : "Reload"}
                  </button>
                </div>
              ) : (
                <button
                  id="settings-check-update-btn"
                  type="button"
                  onClick={handleManualCheckUpdate}
                  disabled={isCheckingUpdate}
                  className="w-full py-1.5 px-3 rounded-xl border border-cyan-500/40 bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-300 text-xs font-bold flex items-center justify-center gap-2 transition active:scale-95 disabled:opacity-50 shadow-sm"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
                  <span>{isCheckingUpdate ? 'Checking...' : 'Check for Updates'}</span>
                </button>
              )}

              {!availableUpdateVersion && updateCheckMessage && (
                <p className="text-[11px] font-mono text-slate-400 text-center pt-0.5">
                  {updateCheckMessage}
                </p>
              )}
            </div>

            {/* Legal & Privacy Policy Section */}
            <div className="pt-2 border-t border-slate-800 space-y-1.5 text-left">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{t.legalLink}</span>
                </span>
                <span className="text-[10px] font-mono text-cyan-400">v{currentAppVersion}</span>
              </div>
              <button
                id="settings-legal-btn"
                type="button"
                onClick={() => {
                  setIsSettingsOpen(false);
                  setIsLegalOpen(true);
                }}
                className="w-full py-2 px-3 rounded-xl border border-cyan-500/40 bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-300 text-xs font-bold flex items-center justify-between transition active:scale-95 shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{t.privacyPolicy} & {t.termsOfService}</span>
                </div>
                <span className="text-xs text-cyan-400">➔</span>
              </button>
            </div>

            {/* Close Button */}
            <button
              id="settings-done-btn"
              type="button"
              onClick={() => setIsSettingsOpen(false)}
              className="w-full py-2.5 px-4 rounded-xl font-black text-xs uppercase tracking-wider text-slate-950 shadow-md active:scale-95 transition"
              style={{
                background: `linear-gradient(135deg, ${currentTheme.primaryGlow}, ${currentTheme.secondaryGlow})`,
                boxShadow: `0 0 15px ${currentTheme.primaryGlow}55`,
              }}
            >
              {t.settingsClose} (✖)
            </button>
          </div>
        </div>
      )}

      {/* Daily Missions Modal */}
      <DailyMissionsModal
        isOpen={isMissionsOpen}
        onClose={() => setIsMissionsOpen(false)}
        missionsState={missionsState}
        onClaim={handleClaimMission}
        t={t}
        currentTheme={currentTheme}
      />

      {/* Legal & Privacy Policy Modal */}
      <LegalModal
        isOpen={isLegalOpen}
        onClose={() => setIsLegalOpen(false)}
        lang={lang}
        t={t}
        currentTheme={currentTheme}
      />

      {/* HilltopAds / Google Test VAST 3.0 In-App Rewarded Video Ad Modal */}
      <RewardedAdVideoModal
        isOpen={isVideoAdOpen}
        rewardType={videoAdRewardType}
        adMode={adMode}
        currentTheme={currentTheme}
        t={t}
        onClose={handleCloseVideoAd}
        onRewardGranted={handleRewardGranted}
        onNoAdAvailable={handleNoAdAvailable}
      />

      {/* Offline / Ad Stall Timeout Alert Prompt with Retry & Close */}
      {adAlertPrompt?.isOpen && (
        <div
          id="ad-alert-prompt-overlay"
          className="fixed inset-0 z-[10005] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn"
          style={{ touchAction: 'manipulation' }}
        >
          <div
            id="ad-alert-prompt-card"
            className="w-full max-w-sm rounded-2xl bg-slate-900/95 border p-5 shadow-2xl text-center space-y-4 animate-scaleUp"
            style={{
              borderColor: adAlertPrompt.type === 'offline' ? '#38bdf888' : '#f59e0b88',
              boxShadow: adAlertPrompt.type === 'offline' ? '0 0 25px rgba(56,189,248,0.35)' : '0 0 25px rgba(245,158,11,0.35)',
            }}
          >
            <div
              className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center border-2 ${
                adAlertPrompt.type === 'offline'
                  ? 'bg-sky-500/15 border-sky-400 text-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.4)]'
                  : 'bg-amber-500/15 border-amber-400 text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.4)]'
              }`}
            >
              {adAlertPrompt.type === 'offline' ? <WifiOff className="w-7 h-7" /> : <AlertTriangle className="w-7 h-7" />}
            </div>

            <div>
              <h3 className="text-base font-black uppercase tracking-wider text-white mb-1.5">
                {adAlertPrompt.title}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                {adAlertPrompt.message}
              </p>
            </div>

            <div className="space-y-2 pt-1">
              {adAlertPrompt.onRetry && (
                <button
                  id="ad-alert-retry-btn"
                  type="button"
                  onClick={() => {
                    const retry = adAlertPrompt.onRetry;
                    setAdAlertPrompt(null);
                    if (retry) {
                      retry();
                    }
                  }}
                  className="w-full py-3 px-4 rounded-xl font-black text-xs uppercase tracking-wider text-slate-950 bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_20px_rgba(52,211,153,0.5)] active:scale-95 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.offlineRetryBtn || 'Retry'}</span>
                </button>
              )}

              <button
                id="ad-alert-close-btn"
                type="button"
                onClick={() => setAdAlertPrompt(null)}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-700 hover:border-slate-500 bg-slate-950/80 text-slate-300 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer"
              >
                {t.offlineCloseBtn || 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
