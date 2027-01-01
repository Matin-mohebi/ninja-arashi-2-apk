/**
 * Daily challenges — deterministic per calendar day (local date).
 * Same date => same seed => same platformer level/goal and same Zeus
 * runner layout/target for every player that day. Rewards are granted
 * once per day; state lives in its own localStorage keys with defaults,
 * so existing saves are untouched.
 */

/** Local YYYY-MM-DD (the player's calendar day, not UTC). */
export function todayKey(d = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** Stable string hash (FNV-1a) -> uint32 seed. */
export function seedFromString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32 PRNG: tiny, fast, good enough for level layout. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------- platformer daily

export type DailyGoalType = 'scrolls' | 'kills' | 'time' | 'coins';

export interface PlatformerDaily {
  date: string;
  levelId: number; // 1..levelCount
  goalType: DailyGoalType;
  /** scrolls/kills/coins: reach at least this; time: finish within seconds. */
  target: number;
  reward: number; // coins, once per day
}

export const PLATFORMER_DAILY_KEY = 'ninja_arashi_2_daily_v1';
export const PLATFORMER_DAILY_REWARD = 60;

export function platformerDaily(levelCount: number, date = todayKey()): PlatformerDaily {
  const rand = mulberry32(seedFromString(`ninja-daily:${date}`));
  const levelId = 1 + Math.floor(rand() * Math.max(1, levelCount));
  const goals: DailyGoalType[] = ['scrolls', 'kills', 'time', 'coins'];
  const goalType = goals[Math.floor(rand() * goals.length)];
  const target =
    goalType === 'scrolls' ? 2 + Math.floor(rand() * 2) // 2-3 scrolls
    : goalType === 'kills' ? 3 + Math.floor(rand() * 4) // 3-6 kills
    : goalType === 'time' ? 90 + Math.floor(rand() * 7) * 15 // 90-180s
    : 40 + Math.floor(rand() * 5) * 10; // 40-80 coins earned
  return { date, levelId, goalType, target, reward: PLATFORMER_DAILY_REWARD };
}

export interface PlatformerDailyState {
  /** Date the reward was last claimed ('' = never). */
  rewardedDate: string;
  /** Best (fastest) daily clear time per date is overkill; keep last result. */
  lastDate: string;
  lastMet: boolean;
}

export function loadPlatformerDailyState(): PlatformerDailyState {
  try {
    const raw = localStorage.getItem(PLATFORMER_DAILY_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<PlatformerDailyState>;
      return { rewardedDate: p.rewardedDate || '', lastDate: p.lastDate || '', lastMet: !!p.lastMet };
    }
  } catch { /* ignore */ }
  return { rewardedDate: '', lastDate: '', lastMet: false };
}

export function savePlatformerDailyState(s: PlatformerDailyState) {
  try {
    localStorage.setItem(PLATFORMER_DAILY_KEY, JSON.stringify(s));
  } catch { /* private mode */ }
}

export function dailyGoalMet(
  daily: PlatformerDaily,
  run: { time: number; scrolls: number; kills: number; coinsEarned: number },
): boolean {
  switch (daily.goalType) {
    case 'scrolls': return run.scrolls >= daily.target;
    case 'kills': return run.kills >= daily.target;
    case 'time': return run.time <= daily.target;
    case 'coins': return run.coinsEarned >= daily.target;
  }
}

// ------------------------------------------------------------- Zeus daily

export const ZEUS_DAILY_REWARD = 50;

/** Seeded score target for today's Zeus daily run. */
export function zeusDailyTarget(date = todayKey()): number {
  const rand = mulberry32(seedFromString(`zeus-daily-target:${date}`));
  return 2500 + Math.floor(rand() * 6) * 500; // 2500..5000
}

export function zeusDailySeed(date = todayKey()): number {
  return seedFromString(`zeus-daily:${date}`);
}
