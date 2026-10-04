import React, { useState, useEffect } from 'react';

interface LoadingScreenProps {
  onLoaded: () => void;
  minDurationMs?: number;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  onLoaded,
  minDurationMs = 1800,
}) => {
  const [progress, setProgress] = useState<number>(0);
  const [isFadingOut, setIsFadingOut] = useState<boolean>(false);

  useEffect(() => {
    const startTime = performance.now();
    const intervalTime = 30; // update every 30ms

    const timer = setInterval(() => {
      const elapsed = performance.now() - startTime;
      // Ease out progress calculation
      const rawPct = Math.min(100, (elapsed / minDurationMs) * 100);
      
      // Non-linear easing for natural retro loading feel
      const easedPct = Math.min(100, Math.floor(rawPct));
      setProgress(easedPct);

      if (elapsed >= minDurationMs) {
        clearInterval(timer);
        setProgress(100);
        // Brief pause at 100% then smooth fade-out
        setTimeout(() => {
          setIsFadingOut(true);
          setTimeout(() => {
            onLoaded();
          }, 350);
        }, 180);
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [minDurationMs, onLoaded]);

  return (
    <div
      className={`fixed inset-0 w-full h-full min-h-screen h-[100dvh] bg-[#060810] z-[99999] flex flex-col items-center justify-center select-none overflow-hidden transition-opacity duration-300 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Background Cyber Ambient Glow & Scanline Grid */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.12)_0%,transparent_70%)]" />
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative z-10 flex flex-col items-center px-6 max-w-sm w-full">
        {/* 1. LOGO WITH NO WHITE BACKGROUND & NEON PULSE */}
        <div className="relative flex items-center justify-center mb-8 sm:mb-10">
          {/* Subtle radial neon glow aura behind the logo */}
          <div className="absolute -inset-4 bg-gradient-to-r from-cyan-500/25 via-teal-400/20 to-purple-500/25 rounded-[36%] blur-2xl animate-pulse" />

          {/* Logo container with rounded squircle inner crop and multiply blend to eliminate any white background */}
          <div
            className="relative w-44 h-44 sm:w-52 sm:h-52 rounded-[28%] overflow-hidden flex items-center justify-center animate-pulse-scale"
            style={{
              // Mix-blend-mode multiply to blend into dark screen as requested
              mixBlendMode: 'multiply',
              filter: 'drop-shadow(0 0 18px #00f0ff) drop-shadow(0 0 35px rgba(0, 240, 255, 0.55))',
            }}
          >
            <img
              src="/blocky-flap-logo.png"
              alt="Blocky Flap Logo"
              className="w-full h-full object-cover select-none pointer-events-none rounded-[28%]"
              onError={(e) => {
                // Fallback to jpg if needed with inner crop
                (e.currentTarget as HTMLImageElement).src =
                  '/assets/images/blocky_flap_icon_1790160774884.jpg';
              }}
            />
          </div>
        </div>

        {/* 2. THIN NEON PROGRESS BAR (Cyan to Neon Green) */}
        <div className="w-full max-w-[260px] sm:max-w-[280px] space-y-2">
          {/* Outer bar frame */}
          <div className="w-full h-2 sm:h-2.5 bg-slate-950/90 rounded-full border border-cyan-500/40 p-0.5 shadow-[0_0_12px_rgba(6,182,212,0.3)] overflow-hidden">
            {/* Animated filling gradient bar */}
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 transition-all duration-100 ease-out shadow-[0_0_14px_rgba(34,211,238,0.9),0_0_24px_rgba(52,211,153,0.6)]"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Progress Percentage Display */}
          <div className="flex justify-between items-center text-[10px] sm:text-xs font-mono font-bold text-cyan-300/80 px-1">
            <span>READY</span>
            <span className="text-cyan-300 font-extrabold">{progress}%</span>
          </div>
        </div>

        {/* 3. RETRO TEXT "LOADING BLOCKY FLAP..." */}
        <div className="mt-4 sm:mt-5 text-center">
          <p
            className="text-xs sm:text-sm font-black tracking-[0.25em] text-cyan-200 uppercase font-mono animate-pulse"
            style={{
              textShadow: '0 0 10px rgba(0, 240, 255, 0.75), 0 0 20px rgba(0, 240, 255, 0.4)',
            }}
          >
            LOADING BLOCKY FLAP...
          </p>
        </div>
      </div>
    </div>
  );
};
