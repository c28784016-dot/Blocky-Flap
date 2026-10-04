import React from 'react';
import { FlappyTetrisCanvas } from './game/FlappyTetrisCanvas';

export default function App() {
  return (
    <div className="w-full h-full min-h-screen h-[100dvh] bg-[#060810] text-slate-100 flex flex-col items-center justify-center m-0 p-0 select-none overflow-hidden font-sans">
      {/* Full-Screen Edge-to-Edge Game Stage */}
      <main className="w-full h-full min-h-screen h-[100dvh] flex flex-col items-center justify-center m-0 p-0 overflow-hidden">
        <FlappyTetrisCanvas />
      </main>
    </div>
  );
}
