import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Volume2,
  VolumeX,
  X,
  ExternalLink,
  Award,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Play,
  RotateCcw,
  WifiOff,
} from 'lucide-react';
import type { Translations } from './i18n';
import type { NeonTheme } from './themes';
import {
  fetchVastVideoAd,
  type ParsedVastAd,
  BUFFERING_STALL_TIMEOUT_MS,
  MAX_REWARD_DURATION_CAP,
} from './vastFetcher';

interface RewardedAdVideoModalProps {
  isOpen: boolean;
  rewardType: 'revive' | 'playAgain' | 'interstitial';
  adMode?: 'test' | 'live';
  currentTheme: NeonTheme;
  t: Translations;
  onClose: () => void;
  onRewardGranted: () => void;
  onNoAdAvailable?: (msg: string) => void;
}

export const RewardedAdVideoModal: React.FC<RewardedAdVideoModalProps> = ({
  isOpen,
  rewardType,
  adMode = 'live',
  currentTheme: _currentTheme,
  t,
  onClose,
  onRewardGranted,
  onNoAdAvailable,
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [adData, setAdData] = useState<ParsedVastAd | null>(null);

  // Countdown & duration cap states
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);
  const [hasMetadata, setHasMetadata] = useState<boolean>(false);

  // Claim eligibility: unlocks when currentTime >= 30s OR video.onended
  const [canClaim, setCanClaim] = useState<boolean>(false);

  // Audio / autoplay state
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [requiresUserTap, setRequiresUserTap] = useState<boolean>(false);
  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);

  // Stall / timeout error state (used only if parent doesn't handle onNoAdAvailable)
  const [stallError, setStallError] = useState<{ isError: boolean; message: string; isOffline?: boolean } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pingedUrlsRef = useRef<Set<string>>(new Set());
  const stallTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const watchdogIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastCurrentTimeRef = useRef<number>(-1);
  const lastProgressAtRef = useRef<number>(Date.now());
  const requestIdRef = useRef<number>(0);
  const isOpenRef = useRef<boolean>(isOpen);
  const wasOpenRef = useRef<boolean>(false);
  const hasReportedErrorRef = useRef<boolean>(false);
  const canClaimRef = useRef<boolean>(false);
  const requiresUserTapRef = useRef<boolean>(false);

  isOpenRef.current = isOpen;
  canClaimRef.current = canClaim;
  requiresUserTapRef.current = requiresUserTap;

  // Keep refs to incoming callbacks/props so effects never re-fire on parent re-renders
  const tRef = useRef(t);
  tRef.current = t;
  const onNoAdAvailableRef = useRef(onNoAdAvailable);
  onNoAdAvailableRef.current = onNoAdAvailable;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onRewardGrantedRef = useRef(onRewardGranted);
  onRewardGrantedRef.current = onRewardGranted;
  const adModeRef = useRef(adMode);
  adModeRef.current = adMode;

  const clearStallTimer = useCallback(() => {
    if (stallTimerRef.current !== null) {
      clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
    }
  }, []);

  const abortVideoStream = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    try {
      video.pause();
      video.removeAttribute('src');
      video.load();
    } catch {
      // ignore
    }
  }, []);

  const reportFailure = useCallback(
    (message: string, isOffline = false) => {
      if (hasReportedErrorRef.current || !isOpenRef.current) return;
      hasReportedErrorRef.current = true;
      clearStallTimer();
      setIsBuffering(false);
      setLoading(false);
      abortVideoStream();

      if (onNoAdAvailableRef.current) {
        // Parent closes modal and displays "Ad failed to load" + Retry/Close dialog cleanly
        onNoAdAvailableRef.current(message);
      } else {
        setStallError({ isError: true, message, isOffline });
      }
    },
    [abortVideoStream, clearStallTimer]
  );

  // Ping tracking URLs safely
  const sendPing = useCallback((url?: string) => {
    if (!url || pingedUrlsRef.current.has(url)) return;
    pingedUrlsRef.current.add(url);
    try {
      fetch(`/api/vast/ping?mode=${adModeRef.current}&url=${encodeURIComponent(url)}`).catch(() => {});
    } catch {
      // ignore
    }
  }, []);

  const triggerStallTimeoutFailure = useCallback(() => {
    if (hasReportedErrorRef.current || !isOpenRef.current || canClaimRef.current) return;
    console.warn(`[VAST Ad] Buffering / no currentTime progress timeout reached (${BUFFERING_STALL_TIMEOUT_MS / 1000}s). Aborting video stream.`);
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    const failMsg = isOffline
      ? tRef.current.offlineAdMessage || 'No internet connection'
      : tRef.current.adBufferingTimeout || 'Ad failed to load (buffering timed out). Please try again.';
    reportFailure(failMsg, isOffline);
  }, [reportFailure]);

  // Reset stallTimer (pass markProgress=true only on real currentTime advance or fresh stream start)
  const resetStallTimer = useCallback(
    (markProgress = true) => {
      if (canClaimRef.current || hasReportedErrorRef.current || !isOpenRef.current) {
        clearStallTimer();
        return;
      }
      clearStallTimer();
      if (markProgress) {
        lastProgressAtRef.current = Date.now();
      }
      stallTimerRef.current = setTimeout(() => {
        triggerStallTimeoutFailure();
      }, BUFFERING_STALL_TIMEOUT_MS);
    },
    [clearStallTimer, triggerStallTimeoutFailure]
  );

  // Start stallTimer on waiting/stalled/suspend WITHOUT pushing back an already active timer
  const ensureStallTimer = useCallback(() => {
    if (canClaimRef.current || hasReportedErrorRef.current || !isOpenRef.current || requiresUserTapRef.current) {
      return;
    }
    if (stallTimerRef.current === null) {
      const elapsedSinceProgress = Date.now() - lastProgressAtRef.current;
      const remainingMs = Math.max(0, BUFFERING_STALL_TIMEOUT_MS - elapsedSinceProgress);
      stallTimerRef.current = setTimeout(() => {
        triggerStallTimeoutFailure();
      }, remainingMs);
    }
  }, [triggerStallTimeoutFailure]);

  // 1. CAP VIDEO DURATION (Max 30s Cap):
  // Even if raw video creative is 116s or longer, cap effective duration at MAX_REWARD_DURATION_CAP (30s)
  const handleLoadedMetadata = useCallback(
    (videoEl?: HTMLVideoElement) => {
      const video = videoEl || videoRef.current;
      if (!video || !isOpenRef.current) return;
      const rawDur = video.duration;
      console.log('[VAST Ad] video.onloadedmetadata fired. Raw duration:', rawDur);

      if (rawDur && !isNaN(rawDur) && isFinite(rawDur) && rawDur > 0) {
        const cappedDur = Math.min(rawDur, MAX_REWARD_DURATION_CAP);
        const remainingTime = Math.max(0, Math.ceil(cappedDur - video.currentTime));
        setSecondsRemaining((prev) => (prev === remainingTime ? prev : remainingTime));
        setHasMetadata(true);
      }
    },
    []
  );

  // Callback ref to configure mobile attributes without calling setState synchronously during commit
  const handleVideoRef = useCallback(
    (video: HTMLVideoElement | null) => {
      videoRef.current = video;
      if (!video) return;

      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.setAttribute('preload', 'auto');
      video.preload = 'auto';
      video.playsInline = true;
      video.muted = true;
      video.defaultMuted = true;

      if (video.readyState >= 1 && video.duration && !isNaN(video.duration) && isFinite(video.duration) && video.duration > 0) {
        queueMicrotask(() => {
          if (videoRef.current === video && isOpenRef.current) {
            handleLoadedMetadata(video);
          }
        });
      }

      console.log('[VAST Ad] Video configured: preload=auto, playsinline, muted=true, 12s stall watchdog enabled');

      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (videoRef.current !== video || !isOpenRef.current) return;
            console.log('[VAST Ad] Autoplay started');
            requiresUserTapRef.current = false;
            setRequiresUserTap(false);
            ensureStallTimer();
          })
          .catch((err) => {
            if (videoRef.current !== video || !isOpenRef.current) return;
            console.warn('[VAST Ad] Autoplay blocked by browser policy (user tap required):', err);
            requiresUserTapRef.current = true;
            setRequiresUserTap(true);
            setIsBuffering(false);
            clearStallTimer();
          });
      }
    },
    [clearStallTimer, ensureStallTimer, handleLoadedMetadata]
  );

  // Direct user gesture play trigger executed synchronously on click
  const handleTapToPlay = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const video = videoRef.current;
    if (!video) return;

    console.log('[VAST Ad] TAP TO PLAY clicked - executing video.load() and video.play() synchronously');
    requiresUserTapRef.current = false;
    setIsBuffering(true);
    setRequiresUserTap(false);
    resetStallTimer();

    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('preload', 'auto');
    video.preload = 'auto';
    video.playsInline = true;
    video.muted = isMuted;

    try {
      video.load();
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (videoRef.current !== video || !isOpenRef.current) return;
            console.log('[VAST Ad] video.play() stream started');
            ensureStallTimer();
          })
          .catch((err) => {
            if (videoRef.current !== video || !isOpenRef.current) return;
            console.error('[VAST Ad] video.play() failed on TAP TO PLAY:', err);
            const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
            const failMsg = isOffline
              ? tRef.current.offlineAdMessage || 'No internet connection'
              : tRef.current.adFailedToLoad || 'Ad failed to load. Please try again.';
            reportFailure(failMsg, isOffline);
          });
      }
    } catch (err) {
      console.error('[VAST Ad] Error in video.load() or video.play():', err);
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      const failMsg = isOffline
        ? tRef.current.offlineAdMessage || 'No internet connection'
        : tRef.current.adFailedToLoad || 'Ad failed to load. Please try again.';
      reportFailure(failMsg, isOffline);
    }
  };

  // Single guarded video error handler
  const handleVideoError = useCallback(
    (e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
      if (hasReportedErrorRef.current || !isOpenRef.current) return;
      const video = e.currentTarget;
      const currentSrc = video?.currentSrc || video?.src || '';
      console.error('[VAST Ad] Video element error encountered:', video?.error, 'on source:', currentSrc);

      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      const failMsg = isOffline
        ? tRef.current.offlineAdMessage || 'No internet connection'
        : tRef.current.adFailedToLoad || 'Ad failed to load. Please try again.';
      reportFailure(failMsg, isOffline);
    },
    [reportFailure]
  );

  // Core VAST ad loader with request cancellation, 12s stall guard & offline check
  const loadVastAd = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    hasReportedErrorRef.current = false;
    canClaimRef.current = false;
    requiresUserTapRef.current = false;
    lastCurrentTimeRef.current = -1;
    lastProgressAtRef.current = Date.now();

    clearStallTimer();
    setStallError(null);
    setLoading(true);
    setAdData(null);
    setCanClaim(false);
    setRequiresUserTap(false);
    setIsBuffering(true);
    setShowExitConfirm(false);
    setHasMetadata(false);
    setSecondsRemaining(null);
    setProgressPct(0);
    pingedUrlsRef.current.clear();

    // Check navigator.onLine prior to attempting network call
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const offMsg = tRef.current.offlineAdMessage || 'No internet connection';
      reportFailure(offMsg, true);
      return;
    }

    resetStallTimer();

    try {
      const data = await fetchVastVideoAd(adModeRef.current);

      // Ignore stale responses if modal closed or a newer request started
      if (reqId !== requestIdRef.current || !isOpenRef.current) return;

      if (!data || data.noAd || !data.videoUrl || data.error === 'NO_AD_AVAILABLE') {
        console.warn('[VAST Ad] No valid MediaFile / empty VAST returned from provider');
        const noAdMsg = tRef.current.noAdAvailable || 'No ad available right now, try again later';
        reportFailure(noAdMsg, false);
        return;
      }

      const url = (data.videoUrl || '').trim();
      if (!url.startsWith('http://') && !url.startsWith('https://') && !url.startsWith('/')) {
        console.warn('[VAST Ad] Invalid videoUrl scheme:', url);
        const noAdMsg = tRef.current.noAdAvailable || 'No ad available right now, try again later';
        reportFailure(noAdMsg, false);
        return;
      }

      console.log('[VAST Ad] Valid MediaFile found:', url);
      lastCurrentTimeRef.current = -1;
      resetStallTimer();
      setAdData(data);
      setLoading(false);

      // Ping Impression URLs
      if (data.impressionUrls) {
        data.impressionUrls.forEach((u: string) => sendPing(u));
      }
    } catch (err) {
      if (reqId !== requestIdRef.current || !isOpenRef.current) return;
      console.error('[VAST Ad] Fetch error:', err);
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      const failMsg = isOffline
        ? tRef.current.offlineAdMessage || 'No internet connection'
        : tRef.current.adFailedToLoad || 'Ad failed to load. Please try again.';
      reportFailure(failMsg, isOffline);
    }
  }, [clearStallTimer, reportFailure, resetStallTimer, sendPing]);

  // Fetch VAST ad metadata strictly when isOpen or adMode changes
  useEffect(() => {
    if (!isOpen) {
      requestIdRef.current++;
      clearStallTimer();
      abortVideoStream();
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        hasReportedErrorRef.current = false;
        requiresUserTapRef.current = false;
        lastCurrentTimeRef.current = -1;
        setLoading(true);
        setAdData(null);
        setStallError(null);
        setCanClaim(false);
        setRequiresUserTap(false);
        setIsBuffering(false);
        setShowExitConfirm(false);
        setHasMetadata(false);
        setSecondsRemaining(null);
        setProgressPct(0);
        pingedUrlsRef.current.clear();
      }
      return;
    }

    wasOpenRef.current = true;
    loadVastAd();

    return () => {
      requestIdRef.current++;
      clearStallTimer();
      abortVideoStream();
    };
  }, [isOpen, adMode, loadVastAd, clearStallTimer, abortVideoStream]);

  // Watchdog: enforce 12s currentTime progress deadline & instant offline detection while modal is open
  useEffect(() => {
    if (!isOpen) return;

    const handleOffline = () => {
      if (!isOpenRef.current || hasReportedErrorRef.current || canClaimRef.current) return;
      console.warn('[VAST Ad] Browser went offline while ad modal was open. Aborting video stream.');
      const offMsg = tRef.current.offlineAdMessage || 'No internet connection';
      reportFailure(offMsg, true);
    };

    window.addEventListener('offline', handleOffline);

    watchdogIntervalRef.current = setInterval(() => {
      if (!isOpenRef.current || hasReportedErrorRef.current || canClaimRef.current) return;

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        handleOffline();
        return;
      }

      if (requiresUserTapRef.current) return;

      const video = videoRef.current;
      if (video && video.currentTime > lastCurrentTimeRef.current + 0.01) {
        lastCurrentTimeRef.current = video.currentTime;
        lastProgressAtRef.current = Date.now();
        return;
      }

      const elapsedSinceProgress = Date.now() - lastProgressAtRef.current;
      if (elapsedSinceProgress >= BUFFERING_STALL_TIMEOUT_MS) {
        triggerStallTimeoutFailure();
      }
    }, 1000);

    return () => {
      window.removeEventListener('offline', handleOffline);
      if (watchdogIntervalRef.current !== null) {
        clearInterval(watchdogIntervalRef.current);
        watchdogIntervalRef.current = null;
      }
    };
  }, [isOpen, reportFailure, triggerStallTimeoutFailure]);

  // 2. ACCURATE COUNTDOWN, PROGRESS WATCHDOG & 30-SECOND MAX REWARD DURATION CAP:
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !isOpenRef.current || hasReportedErrorRef.current) {
      return;
    }

    const current = video.currentTime;

    // Reset stallTimer ONLY when currentTime actually advances
    if (current > lastCurrentTimeRef.current + 0.01) {
      lastCurrentTimeRef.current = current;
      setIsBuffering(false);
      resetStallTimer();
    } else {
      ensureStallTimer();
    }

    if (!video.duration || isNaN(video.duration) || !isFinite(video.duration) || video.duration <= 0) {
      return;
    }

    const cappedDur = Math.min(video.duration, MAX_REWARD_DURATION_CAP);

    if (current >= cappedDur || current >= MAX_REWARD_DURATION_CAP) {
      if (!canClaimRef.current) {
        canClaimRef.current = true;
        clearStallTimer();
        console.log(`[VAST Ad] Max reward duration (${MAX_REWARD_DURATION_CAP}s) reached! Reward unlocked.`);
        setCanClaim(true);
        setSecondsRemaining(0);
        setProgressPct(100);
        setIsBuffering(false);
      }
      return;
    }

    const remainingTime = Math.max(0, Math.ceil(cappedDur - current));
    setSecondsRemaining((prev) => (prev === remainingTime ? prev : remainingTime));
    const pct = Math.min(100, Math.max(0, (current / cappedDur) * 100));
    setProgressPct((prev) => (Math.abs(prev - pct) < 0.25 ? prev : pct));

    if (!hasMetadata) {
      setHasMetadata(true);
    }

    // Ping quartile tracking events based on raw video duration
    if (adData?.trackingEvents) {
      const rawPct = (current / video.duration) * 100;
      if (rawPct >= 25 && adData.trackingEvents.firstQuartile) {
        adData.trackingEvents.firstQuartile.forEach((u) => sendPing(u));
      }
      if (rawPct >= 50 && adData.trackingEvents.midpoint) {
        adData.trackingEvents.midpoint.forEach((u) => sendPing(u));
      }
      if (rawPct >= 75 && adData.trackingEvents.thirdQuartile) {
        adData.trackingEvents.thirdQuartile.forEach((u) => sendPing(u));
      }
    }
  };

  const handleVideoPlay = () => {
    ensureStallTimer();
    if (adData?.trackingEvents?.start) {
      adData.trackingEvents.start.forEach((u) => sendPing(u));
    }
  };

  const handleVideoEnded = () => {
    console.log('[VAST Ad] video.onended fired - video creative finished');
    clearStallTimer();
    canClaimRef.current = true;
    setCanClaim(true);
    setSecondsRemaining(0);
    setProgressPct(100);
    setIsBuffering(false);
    if (adData?.trackingEvents?.complete) {
      adData.trackingEvents.complete.forEach((u) => sendPing(u));
    }
  };

  const clickThroughUrl = (adData?.clickThrough || '').trim();
  const hasValidClickThrough = Boolean(
    clickThroughUrl &&
    (clickThroughUrl.startsWith('http://') || clickThroughUrl.startsWith('https://')) &&
    !clickThroughUrl.includes('googleads.github.io') &&
    !clickThroughUrl.includes('example.com')
  );

  const handleVisitSponsor = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (!hasValidClickThrough || !clickThroughUrl) {
      console.warn('[VAST Ad] No valid ClickThrough URL found in VAST XML');
      return;
    }
    if (adData?.clickTracking) {
      adData.clickTracking.forEach((u) => sendPing(u));
    }
    try {
      console.log('[VAST Ad] Opening verified sponsor landing page:', clickThroughUrl);
      window.open(clickThroughUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      console.error('[VAST Ad] Failed to open sponsor URL:', err);
    }
  };

  const handleClaimReward = () => {
    if (!canClaimRef.current) return;
    clearStallTimer();
    if (adData?.trackingEvents?.complete) {
      adData.trackingEvents.complete.forEach((u) => sendPing(u));
    }
    onRewardGrantedRef.current?.();
    onCloseRef.current?.();
  };

  const handleAttemptClose = () => {
    if (canClaimRef.current) {
      handleClaimReward();
      return;
    }
    setShowExitConfirm(true);
  };

  if (!isOpen) return null;

  const rewardLabel =
    rewardType === 'revive'
      ? t.videoAdRewardRevive
      : rewardType === 'playAgain'
      ? t.videoAdRewardPlayAgain
      : t.videoAdRewardInterstitial;

  return (
    <div
      id="rewarded-ad-video-modal"
      className="fixed inset-0 z-[10000] w-screen h-screen bg-black flex flex-col justify-between overflow-hidden select-none animate-fadeIn"
      style={{ touchAction: 'manipulation' }}
    >
      {/* 1. TOP FLOATING OVERLAY BAR */}
      <div className="absolute top-0 left-0 right-0 z-30 pt-3 pb-6 px-3 sm:px-5 bg-gradient-to-b from-black/90 via-black/60 to-transparent flex items-center justify-between pointer-events-auto">
        {/* Left: Ad badge & Reward goal */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="px-2 py-0.5 rounded-full border text-[10px] sm:text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md backdrop-blur bg-slate-900/90 border-slate-700/80 text-slate-200">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
            <span className="hidden xs:inline">{t.videoAdTitle}</span>
            <span className="xs:hidden">AD</span>
          </span>

          <span className="px-2.5 py-0.5 rounded-full bg-cyan-950/85 border border-cyan-500/50 text-cyan-300 font-bold text-[10px] sm:text-xs flex items-center gap-1 shadow-md backdrop-blur">
            <Award className="w-3 h-3 text-yellow-400 shrink-0" />
            <span className="truncate max-w-[140px] sm:max-w-[220px]">{rewardLabel}</span>
          </span>
        </div>

        {/* Right: Timer pill, Sound, Close */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Timer / Reward status pill (capped at 30s) */}
          <div className="px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-700 text-xs font-mono font-black shadow-md backdrop-blur flex items-center gap-1">
            {canClaim ? (
              <span className="text-emerald-400 flex items-center gap-1 animate-pulse">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span className="text-[11px] uppercase tracking-wide">Ready!</span>
              </span>
            ) : !hasMetadata || secondsRemaining === null ? (
              <span className="text-cyan-300 flex items-center gap-1.5">
                <Loader2 className="w-3 h-3 animate-spin text-cyan-400 shrink-0" />
                <span className="text-[11px] font-sans font-semibold tracking-wide">Loading ad...</span>
              </span>
            ) : (
              <span className="text-amber-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
                <span className="text-[11px]">{secondsRemaining}s</span>
              </span>
            )}
          </div>

          {/* Sound Toggle */}
          {!loading && !stallError && (
            <button
              type="button"
              onClick={() => {
                const next = !isMuted;
                setIsMuted(next);
                if (videoRef.current) videoRef.current.muted = next;
              }}
              className="w-8 h-8 rounded-full bg-slate-900/90 border border-slate-700 hover:border-slate-500 flex items-center justify-center text-slate-200 hover:text-white transition shadow-md backdrop-blur active:scale-95 cursor-pointer"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-amber-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
          )}

          {/* Close 'X' Button */}
          <button
            type="button"
            onClick={handleAttemptClose}
            className="w-8 h-8 rounded-full bg-slate-900/90 border border-slate-700 hover:border-rose-400/80 hover:bg-rose-950/60 flex items-center justify-center text-slate-300 hover:text-rose-200 transition shadow-md backdrop-blur active:scale-95 cursor-pointer"
            title="Close Ad"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. MAIN FULLSCREEN VIDEO VIEWPORT */}
      <div className="relative flex-1 w-full h-full flex items-center justify-center bg-black overflow-hidden">
        {loading && !stallError && (
          <div className="flex flex-col items-center gap-3 text-cyan-400 text-sm">
            <Loader2 className="w-10 h-10 animate-spin text-cyan-400" />
            <span className="font-semibold tracking-wide">{t.videoAdLoading}</span>
          </div>
        )}

        {/* Fallback Stall / Timeout / Error Overlay (when parent does not provide onNoAdAvailable) */}
        {stallError && (
          <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-md p-6 text-center animate-fadeIn">
            <div className="w-16 h-16 rounded-full bg-amber-500/15 border-2 border-amber-400/80 flex items-center justify-center mb-4 text-amber-400 shadow-[0_0_25px_rgba(251,191,36,0.4)]">
              {stallError.isOffline ? <WifiOff className="w-8 h-8" /> : <AlertTriangle className="w-8 h-8" />}
            </div>
            <h3 className="text-base sm:text-lg font-black text-white uppercase tracking-wider mb-2">
              {stallError.isOffline ? t.offlineAdTitle : 'Ad failed to load'}
            </h3>
            <p className="text-xs text-slate-300 mb-6 max-w-xs leading-relaxed font-medium">
              {stallError.message}
            </p>
            <div className="w-full max-w-xs space-y-2.5">
              <button
                type="button"
                onClick={() => loadVastAd()}
                className="w-full py-3 px-5 rounded-2xl font-black text-xs uppercase tracking-wider text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_20px_rgba(52,211,153,0.5)] active:scale-95 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.offlineRetryBtn || 'Retry'}</span>
              </button>
              <button
                type="button"
                onClick={() => onCloseRef.current?.()}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-700 hover:border-slate-500 bg-slate-900/80 text-slate-300 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer"
              >
                {t.offlineCloseBtn || 'Close'}
              </button>
            </div>
          </div>
        )}

        {adData?.videoUrl && !stallError && (
          <>
            <video
              key={adData.videoUrl}
              ref={handleVideoRef}
              src={adData.videoUrl}
              playsInline
              autoPlay
              muted={isMuted}
              preload="auto"
              onLoadedMetadata={(e) => handleLoadedMetadata(e.currentTarget)}
              onTimeUpdate={handleTimeUpdate}
              onPlay={handleVideoPlay}
              onWaiting={() => {
                setIsBuffering(true);
                ensureStallTimer();
              }}
              onStalled={() => {
                setIsBuffering(true);
                ensureStallTimer();
              }}
              onSuspend={() => {
                if (!canClaimRef.current && !requiresUserTapRef.current) {
                  ensureStallTimer();
                }
              }}
              onPlaying={() => {
                setIsBuffering(false);
                requiresUserTapRef.current = false;
                setRequiresUserTap(false);
                resetStallTimer(false);
              }}
              onCanPlay={() => {
                const video = videoRef.current;
                if (video && !video.paused && video.readyState >= 3) {
                  setIsBuffering(false);
                }
              }}
              onCanPlayThrough={() => {
                const video = videoRef.current;
                if (video && !video.paused) {
                  setIsBuffering(false);
                }
              }}
              onEnded={handleVideoEnded}
              onError={handleVideoError}
              className="w-full h-full object-contain cursor-pointer"
              onClick={() => {
                if (requiresUserTap) {
                  handleTapToPlay();
                } else if (hasValidClickThrough) {
                  handleVisitSponsor();
                }
              }}
            />

            {/* Android User Interaction Overlay if Autoplay is blocked */}
            {requiresUserTap && (
              <button
                type="button"
                onClick={handleTapToPlay}
                className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/75 backdrop-blur-sm cursor-pointer p-4 select-none active:scale-95 transition"
              >
                <div className="w-16 h-16 rounded-full bg-emerald-500/25 border-2 border-emerald-400 flex items-center justify-center text-emerald-300 shadow-[0_0_30px_rgba(52,211,153,0.7)] animate-pulse mb-3">
                  <Play className="w-8 h-8 fill-current ml-1 text-emerald-400" />
                </div>
                <span className="text-white font-black text-xs sm:text-sm tracking-widest uppercase bg-slate-900/95 px-5 py-2.5 rounded-2xl border border-emerald-500/50 shadow-2xl">
                  TAP TO PLAY VIDEO ▶
                </span>
                <span className="text-slate-400 text-[10px] mt-2 font-mono">
                  (Tap to stream video ad)
                </span>
              </button>
            )}

            {/* Video Buffering Indicator (12s stall guard active) */}
            {isBuffering && (
              <div className="absolute inset-0 z-25 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-none">
                <Loader2 className="w-12 h-12 text-cyan-400 animate-spin mb-3" />
                <span className="text-cyan-300 font-bold text-xs uppercase tracking-wider bg-slate-900/90 px-3.5 py-1.5 rounded-xl border border-cyan-500/40">
                  Buffering Video Ad...
                </span>
              </div>
            )}

            {/* Quick Unmute Center Pill if muted */}
            {isMuted && !requiresUserTap && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMuted(false);
                  if (videoRef.current) {
                    videoRef.current.muted = false;
                  }
                }}
                className="absolute top-20 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-slate-950/85 border border-slate-700/80 text-white font-bold text-xs flex items-center gap-1.5 shadow-xl hover:scale-105 active:scale-95 transition backdrop-blur z-20 cursor-pointer"
              >
                <VolumeX className="w-3.5 h-3.5 text-yellow-400" />
                <span>Tap for Sound 🔊</span>
              </button>
            )}
          </>
        )}
      </div>

      {/* 3. BOTTOM FLOATING ACTION BAR & PROGRESS */}
      <div className="absolute bottom-0 left-0 right-0 z-30 pt-6 pb-4 sm:pb-6 px-3.5 sm:px-6 bg-gradient-to-t from-black/95 via-black/70 to-transparent space-y-2 pointer-events-auto">
        {/* Progress bar line (tracks capped 30s progress) */}
        <div className="w-full h-1.5 bg-slate-800/90 rounded-full overflow-hidden shadow-inner">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Claim or Waiting Status Button */}
        {canClaim ? (
          <button
            id="claim-video-reward-btn"
            type="button"
            onClick={handleClaimReward}
            className="w-full py-3.5 sm:py-4 px-5 rounded-2xl font-black text-sm uppercase tracking-widest text-slate-950 bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_30px_rgba(52,211,153,0.85)] active:scale-95 transition flex items-center justify-center gap-2 animate-bounce cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5 text-slate-950 shrink-0" />
            <span>
              {rewardType === 'playAgain'
                ? t.videoAdRewardPlayAgain
                : rewardType === 'interstitial'
                ? t.videoAdContinueMenu
                : t.videoAdClaimBtn}
            </span>
          </button>
        ) : (
          <div className="w-full py-2.5 px-4 rounded-xl bg-slate-900/85 border border-slate-700/70 text-slate-300 text-center font-mono font-bold text-xs flex items-center justify-center gap-2 backdrop-blur">
            {!hasMetadata || secondsRemaining === null || isBuffering ? (
              <>
                <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin shrink-0" />
                <span className="text-cyan-300 font-sans font-semibold">
                  {isBuffering ? 'Buffering video stream...' : (t.videoAdLoading || 'Loading ad...')}
                </span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                <span>
                  {t.videoAdSecondsRemaining} {secondsRemaining}s
                </span>
              </>
            )}
          </div>
        )}

        {/* Sponsor landing link if verified */}
        {hasValidClickThrough && (
          <button
            type="button"
            onClick={(e) => handleVisitSponsor(e)}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-700/80 hover:border-cyan-400/80 bg-slate-950/80 hover:bg-slate-900 text-cyan-300 hover:text-cyan-200 text-xs font-extrabold tracking-wider flex items-center justify-center gap-2 transition active:scale-95 shadow-md backdrop-blur cursor-pointer"
          >
            <span>{t.videoAdVisitSponsor}</span>
            <ExternalLink className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          </button>
        )}
      </div>

      {/* 4. EXIT CONFIRMATION MODAL OVERLAY */}
      {showExitConfirm && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md p-6 flex flex-col items-center justify-center text-center z-50 animate-fadeIn">
          <div className="w-14 h-14 rounded-full bg-rose-500/20 border border-rose-400/50 flex items-center justify-center mb-3 text-rose-400 shadow-[0_0_20px_rgba(244,63,94,0.3)]">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h4 className="text-lg font-black text-rose-400 uppercase tracking-wider mb-1">
            Close Video Ad?
          </h4>
          <p className="text-xs text-slate-300 mb-5 max-w-[280px] leading-relaxed">
            {t.videoAdCloseEarlyWarning}
          </p>

          <div className="w-full max-w-xs space-y-2.5">
            <button
              type="button"
              onClick={() => setShowExitConfirm(false)}
              className="w-full py-3 px-4 rounded-xl font-black text-xs uppercase tracking-wider text-slate-950 bg-gradient-to-r from-cyan-400 to-teal-400 shadow-[0_0_20px_rgba(6,182,212,0.4)] active:scale-95 transition cursor-pointer"
            >
              {t.videoAdKeepWatching}
            </button>
            <button
              type="button"
              onClick={() => {
                clearStallTimer();
                setShowExitConfirm(false);
                onCloseRef.current?.();
              }}
              className="w-full py-2.5 px-3 rounded-xl border border-slate-800 text-slate-400 hover:text-rose-300 text-xs font-semibold transition cursor-pointer"
            >
              {t.videoAdCloseWithoutReward}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
