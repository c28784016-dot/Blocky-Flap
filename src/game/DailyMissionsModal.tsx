import React from 'react';
import { X, Award, Check, Lock, Sparkles } from 'lucide-react';
import {
  DailyMissionsStorage,
  MISSION_DEFINITIONS,
  MissionId,
} from './missions';
import { Translations } from './i18n';
import { NeonTheme } from './themes';

interface DailyMissionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  missionsState: DailyMissionsStorage;
  onClaim: (id: MissionId) => void;
  t: Translations;
  currentTheme: NeonTheme;
}

export function DailyMissionsModal({
  isOpen,
  onClose,
  missionsState,
  onClaim,
  t,
  currentTheme,
}: DailyMissionsModalProps) {
  if (!isOpen) return null;

  const totalCompleted = MISSION_DEFINITIONS.filter(
    (m) => missionsState.missions[m.id]?.completed
  ).length;
  const totalClaimed = MISSION_DEFINITIONS.filter(
    (m) => missionsState.missions[m.id]?.claimed
  ).length;

  return (
    <div
      id="missions-modal-backdrop"
      className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-40 animate-fadeIn"
      onClick={onClose}
    >
      <div
        id="missions-modal-container"
        className="relative w-full max-w-sm bg-slate-900/95 border border-slate-700/80 rounded-2xl p-4 shadow-2xl space-y-3.5 text-left text-slate-200 overflow-y-auto max-h-[90vh]"
        style={{
          boxShadow: `0 0 30px ${currentTheme.primaryGlow}33`,
          borderColor: `${currentTheme.primaryGlow}66`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center text-lg shadow-sm"
              style={{
                backgroundColor: `${currentTheme.primaryGlow}22`,
                border: `1px solid ${currentTheme.primaryGlow}77`,
              }}
            >
              🎯
            </div>
            <div>
              <h3
                className="font-black text-sm tracking-wider uppercase"
                style={{ color: currentTheme.primaryGlow }}
              >
                {t.missionsTitle}
              </h3>
              <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                <span>{missionsState.date}</span>
                <span>•</span>
                <span className="text-amber-400 font-semibold">{t.resetsDaily}</span>
              </div>
            </div>
          </div>
          <button
            id="close-missions-btn"
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 hover:text-white transition"
            title={t.settingsClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Badges Showcase Bar */}
        <div className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-2.5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300 uppercase tracking-wider">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>{t.badgesTitle}</span>
            </div>
            <span className="text-[10px] font-mono font-bold text-slate-400">
              {totalClaimed} / {MISSION_DEFINITIONS.length} UNLOCKED
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {MISSION_DEFINITIONS.map((def) => {
              const mState = missionsState.missions[def.id];
              const isUnlocked = mState?.claimed;
              const isReadyToClaim = mState?.completed && !mState?.claimed;

              return (
                <div
                  key={def.id}
                  className={`flex flex-col items-center p-2 rounded-lg border text-center transition ${
                    isUnlocked
                      ? 'bg-slate-900 border-slate-700 shadow-md'
                      : isReadyToClaim
                      ? 'bg-amber-950/40 border-amber-500/70 animate-pulse'
                      : 'bg-slate-950/50 border-slate-800/60 opacity-60'
                  }`}
                  style={{
                    borderColor: isUnlocked
                      ? def.badge.glowColor
                      : isReadyToClaim
                      ? '#f59e0b'
                      : undefined,
                    boxShadow: isUnlocked
                      ? `0 0 12px ${def.badge.glowColor}44`
                      : undefined,
                  }}
                >
                  <div
                    className="relative w-8 h-8 rounded-full flex items-center justify-center text-base mb-1"
                    style={{
                      backgroundColor: isUnlocked
                        ? def.badge.bgGlow
                        : 'rgba(30, 41, 59, 0.5)',
                      border: `1px solid ${isUnlocked ? def.badge.glowColor : '#475569'}`,
                    }}
                  >
                    <span>{def.badge.icon}</span>
                    {!isUnlocked && !isReadyToClaim && (
                      <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center text-[8px] text-slate-400">
                        <Lock className="w-2.5 h-2.5" />
                      </span>
                    )}
                    {isReadyToClaim && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-amber-400 animate-ping" />
                    )}
                  </div>
                  <span
                    className="text-[10px] font-bold tracking-tight truncate max-w-full"
                    style={{
                      color: isUnlocked ? def.badge.glowColor : isReadyToClaim ? '#f59e0b' : '#94a3b8',
                    }}
                  >
                    {t[def.badge.nameKey]}
                  </span>
                  <span className="text-[9px] font-mono text-slate-400 mt-0.5">
                    {isUnlocked ? '✓ Active' : isReadyToClaim ? '! Ready' : 'Locked'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mission Items List */}
        <div className="space-y-2.5">
          {MISSION_DEFINITIONS.map((def) => {
            const mState = missionsState.missions[def.id] || {
              progress: 0,
              completed: false,
              claimed: false,
            };
            const percent = Math.min(100, Math.round((mState.progress / def.target) * 100));
            const isCompleted = mState.completed;
            const isClaimed = mState.claimed;

            return (
              <div
                key={def.id}
                className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 transition hover:border-slate-700 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-start gap-2">
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center text-xs shrink-0 mt-0.5"
                      style={{
                        backgroundColor: def.badge.bgGlow,
                        border: `1px solid ${def.badge.glowColor}77`,
                      }}
                    >
                      {def.badge.icon}
                    </span>
                    <div>
                      <h4 className="text-xs font-bold text-slate-100 leading-tight">
                        {t[def.titleKey]}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                        {t[def.descKey]}
                      </p>
                    </div>
                  </div>

                  {/* Reward Badge Preview Tag */}
                  <span
                    className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold shrink-0 border"
                    style={{
                      borderColor: `${def.badge.glowColor}66`,
                      color: def.badge.glowColor,
                      backgroundColor: def.badge.bgGlow,
                    }}
                  >
                    {def.badge.icon} {t[def.badge.nameKey]}
                  </span>
                </div>

                {/* Progress Bar & Actions */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between items-center text-[10px] font-mono">
                    <span className="text-slate-400">{t.missionProgressLabel}</span>
                    <span className="font-bold text-slate-200">
                      {mState.progress} / {def.target} ({percent}%)
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-slate-800/90 overflow-hidden p-0.5 border border-slate-700/50">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${percent}%`,
                        backgroundColor: isCompleted ? def.badge.glowColor : currentTheme.primaryGlow,
                        boxShadow: `0 0 8px ${isCompleted ? def.badge.glowColor : currentTheme.primaryGlow}99`,
                      }}
                    />
                  </div>

                  {/* Claim Button / Status */}
                  <div className="flex justify-end pt-1">
                    {isClaimed ? (
                      <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
                        <Check className="w-3 h-3" />
                        <span>{t.missionClaimedBadge}</span>
                      </div>
                    ) : isCompleted ? (
                      <button
                        type="button"
                        onClick={() => onClaim(def.id)}
                        className="py-1 px-3 rounded-lg font-black text-[11px] uppercase tracking-wider text-slate-950 flex items-center gap-1.5 shadow-md active:scale-95 transition animate-bounce"
                        style={{
                          background: `linear-gradient(135deg, ${def.badge.glowColor}, #ffffff)`,
                          boxShadow: `0 0 15px ${def.badge.glowColor}88`,
                        }}
                      >
                        <Sparkles className="w-3 h-3 text-slate-950" />
                        <span>{t.missionClaimBtn} ({def.badge.icon})</span>
                      </button>
                    ) : (
                      <div className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400 font-mono text-[10px]">
                        {mState.progress}/{def.target}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Done Button */}
        <button
          id="missions-done-btn"
          type="button"
          onClick={onClose}
          className="w-full py-2 px-4 rounded-xl font-black text-xs uppercase tracking-wider text-slate-950 shadow-md active:scale-95 transition"
          style={{
            background: `linear-gradient(135deg, ${currentTheme.primaryGlow}, ${currentTheme.secondaryGlow})`,
            boxShadow: `0 0 15px ${currentTheme.primaryGlow}55`,
          }}
        >
          {t.settingsClose} (✖)
        </button>
      </div>
    </div>
  );
}
