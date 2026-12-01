/**
 * BNKhub — Episode Share-Unlock Gate
 * Locks the last 2 episodes of each TV season until the user shares the site link with 3 people.
 */

const SHARE_COUNT_KEY = "bnkhub_unlock_share_count";
export const REQUIRED_SHARES = 3;

export const getShareCount = (): number => {
  if (typeof window === "undefined") return 0;
  const val = Number(localStorage.getItem(SHARE_COUNT_KEY) || "0");
  return Number.isNaN(val) ? 0 : Math.max(0, val);
};

export const isLastEpisodesUnlocked = (): boolean => {
  return getShareCount() >= REQUIRED_SHARES;
};

export const incrementShareCount = (): number => {
  if (typeof window === "undefined") return 0;
  const next = Math.min(REQUIRED_SHARES, getShareCount() + 1);
  localStorage.setItem(SHARE_COUNT_KEY, String(next));
  return next;
};

/**
 * Returns true if the given episode is one of the last 2 episodes of the season
 * AND the user hasn't completed 3 shares yet.
 */
export const isEpisodeLocked = (
  episodeNumber?: number,
  totalEpisodes?: number
): boolean => {
  if (!episodeNumber || !totalEpisodes) return false;
  if (isLastEpisodesUnlocked()) return false;
  if (totalEpisodes <= 1) return false;
  if (totalEpisodes === 2) return episodeNumber === 2;
  return episodeNumber >= totalEpisodes - 1;
};
