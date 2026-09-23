import React from 'react';
import { Sparkles, Check, ChevronRight, Award } from 'lucide-react';
import {
  DailyMissionsStorage,
  MISSION_DEFINITIONS,
  MissionId,
} from './missions';
import { Translations } from './i18n';
import { NeonTheme } from './themes';

interface DailyMissionsCardProps {
  missionsState: DailyMissionsStorage;
  onOpenModal: () => void;
  onClaim: (id: MissionId) => void;
  t: Translations;
  currentTheme: NeonTheme;
}

export function DailyMissionsCard({
  missionsState,
  onOpenModal,
  onClaim,
  t,
  currentTheme,
}: DailyMissionsCardProps) {
  // Filter out missions that are already done (completed or claimed) — "wag ipakita sa home ang mga nagawa"
  const isMissionDone = (id: MissionId) =>
    Boolean(missionsState.missions[id]?.completed || missionsState.missions[id]?.claimed);

  const activeMissions = MISSION_DEFINITIONS.filter((def) => !isMissionDone(def.id));
  const totalDone = MISSION_DEFINITIONS.filter((def) => isMissionDone(def.id)).length;

  return (
    <div
      id="daily-missions-card"
      className="w-full max-w-xs bg-slate-900/90 border border-slate-700/70 rounded-xl p-2.5 mb-2.5 shadow-xl text-left text-xs text-slate-300 transition-all duration-300"
      style={{
        borderColor: `${currentTheme.primaryGlow}55`,
      }}
    >
      {/* Header with Title and Open Modal Trigger — clicking opens the full listahan */}
      <div
        onClick={onOpenModal}
        className={`flex items-center justify-between cursor-pointer select-none group ${
          activeMissions.length > 0 ? 'mb-2 pb-1.5 border-b border-slate-800' : ''
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span className="text-sm">🎯</span>
          <span className="font-extrabold text-[11px] tracking-wider text-slate-200 uppercase group-hover:text-white transition">
            {t.missionsTitle}
          </span>
          <span className="text-[10px] font-mono text-slate-400">
            ({totalDone}/{MISSION_DEFINITIONS.length})
          </span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenModal();
          }}
          className="text-[10px] font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-0.5 transition"
        >
          <span>{t.badgesTitle}</span>
          <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Active Missions (Excluding the ones already completed/claimed - "wag ipakita sa home ang mga nagawa") */}
      {activeMissions.length > 0 && (
        <div className="space-y-1.5">
          {activeMissions.map((def) => {
            const mState = missionsState.missions[def.id] || {
              progress: 0,
              completed: false,
              claimed: false,
            };
            const percent = Math.min(100, Math.round((mState.progress / def.target) * 100));
            const isCompleted = mState.completed;

            return (
              <div
                key={def.id}
                className="flex items-center justify-between gap-1.5 py-1 px-1.5 rounded-lg bg-slate-950/60 border border-slate-800/80 transition-all"
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                  <span className="text-xs shrink-0">{def.badge.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-[10px] leading-tight">
                      <span className="font-semibold text-slate-200 truncate pr-1">
                        {t[def.titleKey]}
                      </span>
                      <span className="font-mono text-[9px] text-slate-400 shrink-0">
                        {mState.progress}/{def.target}
                      </span>
                    </div>
                    {/* Slim Progress Bar */}
                    <div className="w-full h-1 rounded-full bg-slate-800 overflow-hidden mt-1">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${percent}%`,
                          backgroundColor: isCompleted ? def.badge.glowColor : currentTheme.primaryGlow,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Status / Claim Button */}
                <div className="shrink-0 pl-1">
                  {isCompleted ? (
                    <button
                      type="button"
                      onClick={() => onClaim(def.id)}
                      className="px-2 py-0.5 rounded font-black text-[9px] uppercase tracking-wider text-slate-950 flex items-center gap-1 shadow-sm active:scale-95 transition animate-bounce"
                      style={{
                        backgroundColor: def.badge.glowColor,
                        boxShadow: `0 0 10px ${def.badge.glowColor}`,
                      }}
                    >
                      <Sparkles className="w-2.5 h-2.5" />
                      <span>CLAIM</span>
                    </button>
                  ) : (
                    <span className="text-[9px] font-mono text-slate-500">
                      {percent}%
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
