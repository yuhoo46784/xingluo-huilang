import { createCloudProgress } from '../cloud-progress.js';
import { ROOMS } from './chapters.js';

export function createProgress(onChange) {
  let memories = 0, best = 0, wins = 0, previewBest = 0;
  let firstWin = null;
  const snap = () => ({ version: 2, memories, best, wins, firstWin, previewBest });
  const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  const cloud = createCloudProgress(snap, (v) => {
    // Earlier template data has a scalar score but no memories or runs.
    if (v?.version === undefined && integer(v?.best, 1000000)) return;
    if (![1,2].includes(v?.version) || !integer(v.memories, v.version===1 ? 32767 : 2**ROOMS.length-1) || !integer(v.best, ROOMS.length) ||
        !integer(v.wins, 1000000) || !integer(v.previewBest, 1000000) ||
        !(v.firstWin === null || integer(v.firstWin, 100000000))) throw new Error('无效的回廊存档');
    const hadProgress = memories !== 0 || wins > 0 || previewBest > 0;
    memories |= v.memories;
    best = Math.max(v.best, best);
    if (v.version===2) wins = Math.min(1000000, wins + v.wins);
    previewBest = Math.max(v.previewBest, previewBest);
    if (v.version===2) firstWin = v.firstWin === null ? firstWin : firstWin === null ? v.firstWin : Math.min(v.firstWin, firstWin);
    if (hadProgress) cloud.changed();
    onChange();
  });
  return {
    get best() { return best; },
    get wins() { return wins; },
    get firstWin() { return firstWin; },
    get memories() { return memories; },
    get previewBest() { return previewBest; },
    has(n) { return !!(memories & (1 << (n - 1))); },
    start: cloud.start,
    clear(n, time) {
      if (!integer(n, ROOMS.length) || n === 0) return;
      const was = snap();
      memories |= 1 << (n - 1);
      best = Math.max(best, n);
      if (n === ROOMS.length) {
        wins = Math.min(1000000, wins + 1);
        const secs = Math.max(1, Math.round(time));
        firstWin = firstWin === null ? secs : Math.min(firstWin, secs);
      }
      if (was.memories !== memories || was.wins !== wins || was.firstWin !== firstWin) {
        cloud.changed();
        onChange();
      }
    },
    preview(n) {
      const next = Math.min(1000000, Math.floor(n));
      if (next <= previewBest) return;
      previewBest = next;
      cloud.changed();
    },
  };
}
