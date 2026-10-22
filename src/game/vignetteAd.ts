// Vignette / Interstitial Ad Frequency Cap & Delivery Controller

const LAST_VIGNETTE_TIME_KEY = "blocky_flap_last_vignette_ts";
const RUN_COUNT_KEY = "blocky_flap_runs_since_vignette";

// Minimum seconds between Game Start Vignette ads to protect player experience
const MIN_GAME_START_COOLDOWN_MS = 90 * 1000; // 90 seconds
// Minimum gameplay runs between Game Start Vignette ads
const MIN_RUNS_BETWEEN_VIGNETTES = 3;

export type VignetteTriggerReason = "GAME_START" | "POST_SCORE";

export function getRunsSinceLastVignette(): number {
  try {
    const val = localStorage.getItem(RUN_COUNT_KEY);
    return val ? parseInt(val, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

export function incrementRunCount(): number {
  try {
    const next = getRunsSinceLastVignette() + 1;
    localStorage.setItem(RUN_COUNT_KEY, next.toString());
    return next;
  } catch {
    return 1;
  }
}

export function getLastVignetteTimestamp(): number {
  try {
    const val = localStorage.getItem(LAST_VIGNETTE_TIME_KEY);
    return val ? parseInt(val, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

export function markVignetteShown(): void {
  try {
    localStorage.setItem(LAST_VIGNETTE_TIME_KEY, Date.now().toString());
    localStorage.setItem(RUN_COUNT_KEY, "0");
  } catch {
    // ignore
  }
}

/**
 * Checks if a Vignette Ad should be displayed before Game Start
 * Enforces cooldown & frequency cap so it does not pop up on every single retry
 */
export function canShowGameStartVignette(): boolean {
  const now = Date.now();
  const lastTime = getLastVignetteTimestamp();
  const runsCount = getRunsSinceLastVignette();

  // If never shown before, allow first session vignette after at least 1 warm-up round
  if (lastTime === 0) {
    return runsCount >= 1;
  }

  // Must satisfy BOTH time cooldown AND minimum run count
  const elapsedMs = now - lastTime;
  const isCooldownOver = elapsedMs >= MIN_GAME_START_COOLDOWN_MS;
  const hasEnoughRuns = runsCount >= MIN_RUNS_BETWEEN_VIGNETTES;

  return isCooldownOver && hasEnoughRuns;
}

/**
 * Notifies any external ad networks (HilltopAds / Monetag / Google AdSense Vignettes)
 */
export function notifyExternalVignetteAd(trigger: VignetteTriggerReason): void {
  try {
    if (typeof window !== "undefined") {
      const win = window as any;
      if (typeof win.showVignetteAd === "function") {
        win.showVignetteAd({ trigger });
      } else if (typeof win.showInterstitialAd === "function") {
        win.showInterstitialAd({ trigger });
      }
    }
  } catch (err) {
    console.warn("[Vignette Ad] External hook execution error:", err);
  }
}
