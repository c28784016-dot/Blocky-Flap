import React from 'react';
import { FlappyTetrisCanvas } from './game/FlappyTetrisCanvas';

export default function App() {
  return (
    <div className="min-h-screen w-full bg-[#060810] text-slate-100 flex flex-col items-center justify-center p-0 sm:p-3 select-none overflow-hidden font-sans">
      {/* Game Stage directly shown to player */}
      <main className="w-full h-full flex flex-col items-center justify-center flex-1">
        <FlappyTetrisCanvas />
      </main>

      {/* Subtle keyboard shortcuts hint for desktop players */}
      <div className="hidden sm:flex items-center justify-center gap-4 text-[11px] text-slate-500 py-1.5">
        <span className="inline-flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 font-mono text-[10px] text-slate-400">
            SPACE
          </kbd>
          <span>Jump</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 font-mono text-[10px] text-slate-400">
            R
          </kbd>
          <span>Rotate 90°</span>
        </span>
      </div>
    </div>
  );
}
