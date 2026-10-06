import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Volume2, VolumeX, X, ExternalLink, Award, CheckCircle2, AlertTriangle, Loader2, Play } from 'lucide-react';
import type { Translations } from './i18n';
import type { NeonTheme } from './themes';

interface ParsedVastAd {
  success: boolean;
  videoUrl?: string;
  duration?: number;
  skipOffset?: number;
  clickThrough?: string;
  clickTracking?: string[];
  impressionUrls?: string[];
  trackingEvents?: Record<string, string[]>;
  title?: string;
  mode?: string;
  fallback?: boolean;
  error?: string;
}

const CLIENT_FALLBACK_VIDEO_AD: ParsedVastAd = {
  success: true,
  videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  clickThrough: 'https://googleads.github.io/googleads-ima-html5/vsi/',
  duration: 15,
  skipOffset: 10,
  title: 'Google Partner Sample Ad',
  mode: 'test',
};

interface RewardedAdVideoModalProps {
  isOpen: boolean;
  rewardType: 'revive' | 'shield' | 'playAgain';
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
  adMode = 'test',
  currentTheme,
  t,
  onClose,
  onRewardGranted,
  onNoAdAvailable,
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [adData, setAdData] = useState<ParsedVastAd | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(15);
  // canClaim is strictly false initially and ONLY becomes true upon video.onended
  const [canClaim, setCanClaim] = useState<boolean>(false);
  // Default muted to true to bypass strict Android WebView / Chrome TWA autoplay policy
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [requiresUserTap, setRequiresUserTap] = useState<boolean>(false);
  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [showExitConfirm, setShowExitConfirm] = useState<boolean>(false);
  const [progressPct, setProgressPct] = useState<number>(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pingedUrlsRef = useRef<Set<string>>(new Set());

  // Ping tracking URLs safely
  const sendPing = useCallback(
    (url?: string) => {
      if (!url || pingedUrlsRef.current.has(url)) return;
      pingedUrlsRef.current.add(url);
      try {
        fetch(`/api/vast/ping?mode=${adMode}&url=${encodeURIComponent(url)}`).catch(() => {});
      } catch {
        // ignore
      }
    },
    [adMode]
  );

  // Callback ref to configure mobile Android APK / TWA attributes immediately upon DOM insertion
  const handleVideoRef = useCallback(
    (video: HTMLVideoElement | null) => {
      videoRef.current = video;
      if (!video) return;

      // 1. Critical attributes for Android APK release (PWABuilder TWA / WebView)
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.setAttribute('preload', 'auto');
      video.playsInline = true;
      video.muted = isMuted;
      video.defaultMuted = isMuted;

      console.log('[VAST Ad] Mobile attributes applied: playsinline, webkit-playsinline, preload=auto, muted=true');

      // 2. Immediate async play with catch to respect Android policy
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            console.log('[VAST Ad] Autoplay started successfully on Android');
            setRequiresUserTap(false);
            setIsBuffering(false);
          })
          .catch((err) => {
            console.warn('[VAST Ad] Autoplay blocked by Android policy (user tap required):', err);
            setRequiresUserTap(true);
          });
      }
    },
    [isMuted]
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
    // a. Show loading indicator while preparing stream
    setIsBuffering(true);
    setRequiresUserTap(false);

    // Apply strict attributes
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('preload', 'auto');
    video.playsInline = true;
    video.muted = isMuted;

    // b. Execute video.load() and video.play() directly in user click event handler
    try {
      video.load();
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            console.log('[VAST Ad] video.play() stream started successfully');
            setIsBuffering(false);
          })
          .catch((err) => {
            console.error('[VAST Ad] video.play() failed on TAP TO PLAY:', err);
            setIsBuffering(false);
            setRequiresUserTap(true);
            setErrorMsg('Unable to play video stream. Please check connection.');
          });
      }
    } catch (err) {
      console.error('[VAST Ad] Error in video.load() or video.play():', err);
      setIsBuffering(false);
      setRequiresUserTap(true);
    }
  };

  // Graceful video error handling
  const handleVideoError = useCallback((e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
    const video = e.currentTarget;
    console.error('[VAST Ad] Video element error encountered:', video.error);
    setIsBuffering(false);
    setErrorMsg('Ad playback encountered an issue on this device. You can claim your reward directly below.');
    // In error case, user can still proceed
    setCanClaim(true);
  }, []);

  // Fetch VAST ad metadata on open
  useEffect(() => {
    if (!isOpen) {
      setLoading(true);
      setAdData(null);
      setErrorMsg(null);
      setCanClaim(false);
      setRequiresUserTap(false);
      setIsBuffering(false);
      setShowExitConfirm(false);
      pingedUrlsRef.current.clear();
      return;
    }

    let isMounted = true;
    setLoading(true);
    setErrorMsg(null);
    setRequiresUserTap(false);
    setIsBuffering(false);

    const loadVastAd = async () => {
      try {
        console.log(`[VAST Ad] Requesting ad metadata (mode=${adMode})...`);
        const res = await fetch(`/api/vast?mode=${adMode}`);
        let data: any;

        try {
          const text = await res.text();
          data = JSON.parse(text);
        } catch (jsonErr) {
          console.warn('[VAST Ad] JSON parsing fallback triggered:', jsonErr);
          data = {
            ...CLIENT_FALLBACK_VIDEO_AD,
            mode: adMode,
          };
        }

        if (!isMounted) return;

        // Check VAST MediaFile availability: if empty VAST or no MediaFile returned
        if (!data || data.noAd || !data.videoUrl || data.error === 'NO_AD_AVAILABLE') {
          console.warn('[VAST Ad] No valid MediaFile / empty VAST returned from provider');
          const noAdMsg = t.noAdAvailable || 'No ad available right now, try again later';
          if (onNoAdAvailable) {
            onNoAdAvailable(noAdMsg);
          }
          onClose();
          return;
        }

        const url = (data.videoUrl || '').trim();
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
          console.warn('[VAST Ad] Invalid videoUrl scheme:', url);
          const noAdMsg = t.noAdAvailable || 'No ad available right now, try again later';
          if (onNoAdAvailable) {
            onNoAdAvailable(noAdMsg);
          }
          onClose();
          return;
        }

        console.log('[VAST Ad] Valid MediaFile found:', url);
        setAdData(data);
        const requiredDuration = Math.min(Math.max(data.skipOffset || 10, 8), 20);
        setSecondsRemaining(requiredDuration);
        setLoading(false);

        // Ping Impression URLs
        if (data.impressionUrls) {
          data.impressionUrls.forEach((u: string) => sendPing(u));
        }
      } catch (err) {
        if (!isMounted) return;
        console.error('[VAST Ad] Fetch error, closing modal without black screen:', err);
        const noAdMsg = t.noAdAvailable || 'No ad available right now, try again later';
        if (onNoAdAvailable) {
          onNoAdAvailable(noAdMsg);
        }
        onClose();
      }
    };

    loadVastAd();

    return () => {
      isMounted = false;
    };
  }, [isOpen, sendPing, adMode, onClose, onNoAdAvailable, t.noAdAvailable]);

  // Video playback time update and event tracking
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;

    const current = video.currentTime;
    const total = video.duration;
    const pct = Math.min(100, (current / total) * 100);
    setProgressPct(pct);

    const requiredDuration = Math.min(Math.max(adData?.skipOffset || 10, 8), 20);
    const remaining = Math.max(0, Math.ceil(requiredDuration - current));
    setSecondsRemaining(remaining);

    // Ping quartile tracking events
    if (adData?.trackingEvents) {
      if (pct >= 25 && adData.trackingEvents.firstQuartile) {
        adData.trackingEvents.firstQuartile.forEach((u) => sendPing(u));
      }
      if (pct >= 50 && adData.trackingEvents.midpoint) {
        adData.trackingEvents.midpoint.forEach((u) => sendPing(u));
      }
      if (pct >= 75 && adData.trackingEvents.thirdQuartile) {
        adData.trackingEvents.thirdQuartile.forEach((u) => sendPing(u));
      }
    }
  };

  const handleVideoPlay = () => {
    if (adData?.trackingEvents?.start) {
      adData.trackingEvents.start.forEach((u) => sendPing(u));
    }
  };

  const handleVideoEnded = () => {
    setCanClaim(true);
    setSecondsRemaining(0);
    setProgressPct(100);
    if (adData?.trackingEvents?.complete) {
      adData.trackingEvents.complete.forEach((u) => sendPing(u));
    }
  };

  const handleVisitSponsor = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (adData?.clickTracking) {
      adData.clickTracking.forEach((u) => sendPing(u));
    }
    if (adData?.clickThrough) {
      try {
        window.open(adData.clickThrough, '_blank', 'noopener,noreferrer');
      } catch {
        // fallback
      }
    }
  };

  const handleClaimReward = () => {
    if (!canClaim) return;
    if (adData?.trackingEvents?.complete) {
      adData.trackingEvents.complete.forEach((u) => sendPing(u));
    }
    onRewardGranted();
    onClose();
  };

  const handleAttemptClose = () => {
    if (canClaim) {
      handleClaimReward();
      return;
    }
    setShowExitConfirm(true);
  };

  const handleDirectClaimFallback = () => {
    onRewardGranted();
    onClose();
  };

  if (!isOpen) return null;

  const rewardLabel =
    rewardType === 'revive'
      ? t.videoAdRewardRevive
      : rewardType === 'shield'
      ? t.videoAdRewardShield
      : t.videoAdRewardPlayAgain;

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
          <span
            className={`px-2 py-0.5 rounded-full border text-[10px] sm:text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md backdrop-blur ${
              adMode === 'test'
                ? 'bg-amber-950/90 border-amber-400 text-amber-300 ring-1 ring-amber-400/50'
                : 'bg-slate-900/90 border-slate-700/80 text-slate-200'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                adMode === 'test' ? 'bg-amber-400' : 'bg-emerald-400'
              } animate-ping shrink-0`}
            />
            <span className="hidden xs:inline">{adMode === 'test' ? '🧪 TEST AD (SAFE)' : t.videoAdTitle}</span>
            <span className="xs:hidden">{adMode === 'test' ? 'TEST' : 'AD'}</span>
          </span>

          <span className="px-2.5 py-0.5 rounded-full bg-cyan-950/85 border border-cyan-500/50 text-cyan-300 font-bold text-[10px] sm:text-xs flex items-center gap-1 shadow-md backdrop-blur">
            <Award className="w-3 h-3 text-yellow-400 shrink-0" />
            <span className="truncate max-w-[140px] sm:max-w-[220px]">{rewardLabel}</span>
          </span>
        </div>

        {/* Right: Timer pill, Sound, Close */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Timer / Reward status pill */}
          <div className="px-2.5 py-1 rounded-full bg-slate-900/90 border border-slate-700 text-xs font-mono font-black shadow-md backdrop-blur flex items-center gap-1">
            {canClaim ? (
              <span className="text-emerald-400 flex items-center gap-1 animate-pulse">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span className="text-[11px] uppercase tracking-wide">Ready!</span>
              </span>
            ) : (
              <span className="text-amber-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                <span className="text-[11px]">{secondsRemaining}s</span>
              </span>
            )}
          </div>

          {/* Sound Toggle */}
          {!loading && !errorMsg && (
            <button
              type="button"
              onClick={() => {
                const next = !isMuted;
                setIsMuted(next);
                if (videoRef.current) videoRef.current.muted = next;
              }}
              className="w-8 h-8 rounded-full bg-slate-900/90 border border-slate-700 hover:border-slate-500 flex items-center justify-center text-slate-200 hover:text-white transition shadow-md backdrop-blur active:scale-95"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-amber-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
          )}

          {/* Close 'X' Button */}
          <button
            type="button"
            onClick={handleAttemptClose}
            className="w-8 h-8 rounded-full bg-slate-900/90 border border-slate-700 hover:border-rose-400/80 hover:bg-rose-950/60 flex items-center justify-center text-slate-300 hover:text-rose-200 transition shadow-md backdrop-blur active:scale-95"
            title="Close Ad"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. MAIN FULLSCREEN VIDEO VIEWPORT */}
      <div className="relative flex-1 w-full h-full flex items-center justify-center bg-black overflow-hidden">
        {loading && (
          <div className="flex flex-col items-center gap-3 text-cyan-400 text-sm">
            <Loader2 className="w-10 h-10 animate-spin text-cyan-400" />
            <span className="font-semibold tracking-wide">{t.videoAdLoading}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-6 text-center space-y-3 max-w-sm bg-slate-950/90 border border-amber-500/40 rounded-2xl shadow-2xl z-20 mx-4">
            <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
            <p className="text-xs text-amber-200 font-semibold">{errorMsg}</p>
            <button
              type="button"
              onClick={handleDirectClaimFallback}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 font-black text-xs uppercase tracking-wider transition shadow-lg active:scale-95"
            >
              {t.videoAdClaimBtn}
            </button>
          </div>
        )}

        {adData?.videoUrl && (
          <>
            <video
              ref={handleVideoRef}
              src={adData.videoUrl}
              playsInline
              autoPlay
              muted={isMuted}
              preload="auto"
              onTimeUpdate={handleTimeUpdate}
              onPlay={handleVideoPlay}
              onWaiting={() => setIsBuffering(true)}
              onPlaying={() => {
                setIsBuffering(false);
                setRequiresUserTap(false);
              }}
              onCanPlay={() => setIsBuffering(false)}
              onEnded={handleVideoEnded}
              onError={handleVideoError}
              className="w-full h-full object-contain cursor-pointer"
              onClick={() => {
                if (requiresUserTap) {
                  handleTapToPlay();
                } else {
                  handleVisitSponsor();
                }
              }}
            />

            {/* Android APK / Mobile User Interaction Overlay if Autoplay is blocked */}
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

            {/* Video Buffering / Loading Indicator */}
            {isBuffering && (
              <div className="absolute inset-0 z-25 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-none">
                <Loader2 className="w-12 h-12 text-cyan-400 animate-spin mb-3" />
                <span className="text-cyan-300 font-bold text-xs uppercase tracking-wider bg-slate-900/90 px-3.5 py-1.5 rounded-xl border border-cyan-500/40">
                  Streaming Video Ad...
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
        {/* Progress bar line */}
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
              {rewardType === 'playAgain' ? t.videoAdRewardPlayAgain : t.videoAdClaimBtn}
            </span>
          </button>
        ) : (
          <div className="w-full py-2.5 px-4 rounded-xl bg-slate-900/85 border border-slate-700/70 text-slate-300 text-center font-mono font-bold text-xs flex items-center justify-center gap-2 backdrop-blur">
            {isBuffering ? (
              <>
                <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin shrink-0" />
                <span className="text-cyan-300">Buffering video stream...</span>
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

        {/* Visit Sponsor button */}
        {adData?.clickThrough && (
          <button
            type="button"
            onClick={() => handleVisitSponsor()}
            className="w-full py-2.5 px-4 rounded-xl border border-slate-700/80 hover:border-cyan-400/80 bg-slate-950/80 hover:bg-slate-900 text-cyan-300 hover:text-cyan-200 text-xs font-extrabold tracking-wider flex items-center justify-center gap-2 transition active:scale-95 shadow-md backdrop-blur"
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
              className="w-full py-3 px-4 rounded-xl font-black text-xs uppercase tracking-wider text-slate-950 bg-gradient-to-r from-cyan-400 to-teal-400 shadow-[0_0_20px_rgba(6,182,212,0.4)] active:scale-95 transition"
            >
              {t.videoAdKeepWatching}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowExitConfirm(false);
                onClose();
              }}
              className="w-full py-2.5 px-3 rounded-xl border border-slate-800 text-slate-400 hover:text-rose-300 text-xs font-semibold transition"
            >
              {t.videoAdCloseWithoutReward}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
