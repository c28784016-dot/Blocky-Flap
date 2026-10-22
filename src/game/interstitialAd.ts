// Post-Score Video Ad / Interstitial Ad Frequency Cap & Delivery Controller

const LAST_POST_SCORE_AD_KEY = "blocky_flap_last_post_score_ad_ts";
const SUBMISSION_COUNT_KEY = "blocky_flap_post_score_submit_count";

// Minimum cooldown: 2 minutes (120,000 ms) between video ads
const MIN_COOLDOWN_MS = 120 * 1000;

// Frequency cap: show every 2nd or 3rd score submission
const SUBMISSION_FREQUENCY = 2;

export function getScoreSubmissionCount(): number {
  try {
    const val = localStorage.getItem(SUBMISSION_COUNT_KEY);
    return val ? parseInt(val, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

export function recordScoreSubmission(): number {
  try {
    const next = getScoreSubmissionCount() + 1;
    localStorage.setItem(SUBMISSION_COUNT_KEY, next.toString());
    return next;
  } catch {
    return 1;
  }
}

export function getLastPostScoreAdTime(): number {
  try {
    const val = localStorage.getItem(LAST_POST_SCORE_AD_KEY);
    return val ? parseInt(val, 10) || 0 : 0;
  } catch {
    return 0;
  }
}

export function markPostScoreAdShown(): void {
  try {
    localStorage.setItem(LAST_POST_SCORE_AD_KEY, Date.now().toString());
  } catch {
    // ignore
  }
}

/**
 * Checks if a Video Ad should be displayed immediately after score submission.
 * Enforces both a 2-minute cooldown and a 2-to-3 submission frequency cap.
 */
export function canShowPostScoreVideoAd(): boolean {
  const now = Date.now();
  const lastTime = getLastPostScoreAdTime();
  const count = recordScoreSubmission();

  // If cooldown is still active, do not overwhelm the player
  if (lastTime > 0 && now - lastTime < MIN_COOLDOWN_MS) {
    return false;
  }

  // Show every 2nd submission (or 1st submission if no ad was ever shown)
  if (lastTime === 0 || count % SUBMISSION_FREQUENCY === 0) {
    return true;
  }

  return false;
}
