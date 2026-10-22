import React, { useState, useEffect } from "react";
import { X, ExternalLink, ShieldCheck, Sparkles, Flame, CheckCircle2 } from "lucide-react";
import { VignetteTriggerReason, markVignetteShown, notifyExternalVignetteAd } from "./vignetteAd";

interface VignetteAdModalProps {
  isOpen: boolean;
  triggerReason: VignetteTriggerReason;
  onDismiss: () => void;
  lang?: string;
}

export const VignetteAdModal: React.FC<VignetteAdModalProps> = ({
  isOpen,
  triggerReason,
  onDismiss,
  lang = "en",
}) => {
  const [secondsRemaining, setSecondsRemaining] = useState<number>(5);
  const [canSkip, setCanSkip] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;

    markVignetteShown();
    notifyExternalVignetteAd(triggerReason);

    setSecondsRemaining(5);
    setCanSkip(false);

    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanSkip(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, triggerReason]);

  if (!isOpen) return null;

  const isTagalog = lang === "fil";

  const titleText =
    triggerReason === "GAME_START"
      ? isTagalog
        ? "PAGSISIMULA NG LARO"
        : "PREPARING FLIGHT ARENA"
      : isTagalog
      ? "NA-SAVE NA ANG SCORE!"
      : "SCORE SAVED TO D1 LEADERBOARD!";

  const subText =
    triggerReason === "GAME_START"
      ? isTagalog
        ? "Magpatuloy sa paglipad pagkatapos ng maikling patalastas."
        : "Entering Cyber Arena. Game starts after this brief sponsor break."
      : isTagalog
      ? "Matagumpay na naitala ang iyong score sa Cloudflare D1 Top 100!"
      : "Your high score is permanently synced with Cloudflare D1 Global Top 100.";

  const handleVisitSponsor = () => {
    window.open("https://blocky-flap.pages.dev/", "_blank", "noopener,noreferrer");
  };

  return (
    <div
      id="vignette-ad-container"
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-between bg-slate-950/95 backdrop-blur-md p-4 sm:p-6 select-none animate-fadeIn overflow-hidden"
    >
      {/* Background ambient lighting */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.18)_0%,transparent_75%)]" />

      {/* Top Bar: Sponsored badge + Skip Button */}
      <div className="w-full max-w-md flex items-center justify-between relative z-10 pt-2">
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/90 border border-cyan-500/40 text-[10px] sm:text-xs font-mono font-bold text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.3)]">
          <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
          <span>SPONSORED VIGNETTE</span>
        </div>

        {/* Skip / Countdown Button */}
        {canSkip ? (
          <button
            id="vignette-skip-btn"
            type="button"
            onClick={onDismiss}
            className="px-4 py-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400 text-emerald-300 font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_15px_rgba(52,211,153,0.4)] active:scale-95 transition cursor-pointer animate-pulse"
          >
            <span>{isTagalog ? "LAKTAWAN" : "SKIP AD"}</span>
            <X className="w-4 h-4" />
          </button>
        ) : (
          <div className="px-3 py-1.5 rounded-full bg-slate-900/80 border border-slate-700/80 text-slate-400 text-[11px] font-mono font-bold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span>{isTagalog ? `Laktawan sa ${secondsRemaining}s` : `Skip in ${secondsRemaining}s`}</span>
          </div>
        )}
      </div>

      {/* Center Showcase Card */}
      <div className="w-full max-w-sm my-auto relative z-10 flex flex-col items-center text-center">
        {/* Status icon based on trigger */}
        <div className="relative mb-4">
          <div className="absolute -inset-2 rounded-full bg-cyan-500/30 blur-xl animate-pulse" />
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-slate-900 to-slate-800 border-2 border-cyan-400/80 shadow-[0_0_25px_rgba(6,182,212,0.5)] flex items-center justify-center">
            {triggerReason === "POST_SCORE" ? (
              <CheckCircle2 className="w-9 h-9 sm:w-11 sm:h-11 text-emerald-400" />
            ) : (
              <Flame className="w-9 h-9 sm:w-11 sm:h-11 text-cyan-400 animate-bounce" />
            )}
          </div>
        </div>

        <h2 className="text-xl sm:text-2xl font-black font-mono uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-teal-200 to-emerald-300 mb-1.5">
          {titleText}
        </h2>
        <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed max-w-xs mb-5 font-sans">
          {subText}
        </p>

        {/* Sponsor Banner Card */}
        <div className="w-full rounded-2xl bg-slate-900/90 border border-cyan-500/30 p-4 shadow-xl space-y-3">
          <div className="flex items-center justify-between text-left">
            <div>
              <div className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest font-bold">
                PARTNER SHOWCASE
              </div>
              <div className="text-sm font-black text-white tracking-wide">
                Blocky Flap Cyber Edition
              </div>
            </div>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold border border-emerald-500/40">
              VERIFIED
            </span>
          </div>

          <p className="text-[11px] text-slate-400 text-left leading-normal">
            {isTagalog
              ? "Tangkilikin ang opisyal na Cloudflare D1 high scores at real-time leaderboard."
              : "Experience high-speed retro arcade gameplay powered by Cloudflare Pages & D1 Database."}
          </p>

          <button
            type="button"
            onClick={handleVisitSponsor}
            className="w-full py-2.5 px-4 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/80 text-cyan-200 hover:text-white font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition active:scale-95 shadow-[0_0_15px_rgba(6,182,212,0.3)] cursor-pointer"
          >
            <span>{isTagalog ? "BISITAHIN ANG SPONSOR" : "VISIT OFFICIAL SPONSOR"}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Dismiss / Continue Area */}
      <div className="w-full max-w-sm relative z-10 pb-2 flex flex-col items-center">
        {canSkip ? (
          <button
            type="button"
            onClick={onDismiss}
            className="w-full py-3 px-5 rounded-2xl font-black text-sm uppercase tracking-widest text-slate-950 bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_25px_rgba(52,211,153,0.7)] active:scale-95 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-slate-950" />
            <span>
              {triggerReason === "GAME_START"
                ? isTagalog
                  ? "SIMULAN ANG LARO"
                  : "LAUNCH GAME NOW"
                : isTagalog
                ? "BUMALIK SA MENU"
                : "CONTINUE TO MENU"}
            </span>
          </button>
        ) : (
          <p className="text-[10px] text-slate-500 font-mono tracking-wider">
            {isTagalog ? "Maaaring laktawan pagkatapos ng timer..." : "Ad can be skipped when timer finishes..."}
          </p>
        )}
      </div>
    </div>
  );
};
