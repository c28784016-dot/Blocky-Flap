import React, { useState } from 'react';
import { FlappyTetrisCanvas } from './game/FlappyTetrisCanvas';
import { LoadingScreen } from './game/LoadingScreen';

export default function App() {
  const [isLoading, setIsLoading] = useState<boolean>(true);

  return (
    <div className="w-full h-full min-h-screen h-[100dvh] bg-[#090c15] text-slate-100 flex flex-col items-center justify-center m-0 p-0 select-none overflow-hidden font-sans relative">
      {/* Full-Screen Edge-to-Edge Game Stage */}
      <main className="w-full h-full min-h-screen h-[100dvh] flex flex-col items-center justify-center m-0 p-0 overflow-hidden">
        <FlappyTetrisCanvas />
      </main>

      {/* Initial Animated Neon Loading Screen with Progress Bar */}
      {isLoading && (
        <LoadingScreen onLoaded={() => setIsLoading(false)} minDurationMs={1800} />
      )}
    </div>
  );
}
