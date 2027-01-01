/**
 * Zeus runner meta-progress: missions, local top-5 leaderboard and the
 * daily challenge. Own localStorage key with merge-safe defaults — the
 * legacy best-score key (`ninja_zeus_best_v1`) and the platformer save
 * keep their exact shapes.
 */
import { todayKey, zeusDailyTarget, ZEUS_DAILY_REWARD } from './daily';

export const ZEUS_PROGRESS_KEY = 'ninja_zeus_progress_v1';

export type MissionId = 'gems_50' | 'score_5000' | 'runs_5' | 'powerups_10' | 'gems_200';

export interface MissionDef {
  id: MissionId;
  target: number;
  reward: number; // coins, granted once when claimed
  metric: 'totalGems' | 'bestScore' | 'totalRuns' | 'totalPowerups';
}

export const MISSIONS: MissionDef[] = [
  { id: 'gems_50', target: 50, reward: 30, metric: 'totalGems' },
  { id: 'score_5000', target: 5000, reward: 40, metric: 'bestScore' },
  { id: 'runs_5', target: 5, reward: 25, metric: 'totalRuns' },
  { id: 'powerups_10', target: 10, reward: 30, metric: 'totalPowerups' },
  { id: 'gems_200', target: 200, reward: 75, metric: 'totalGems' },
];

export interface LeaderboardEntry {
  score: number;
  gems: number;
  date: string; // YYYY-MM-DD
  daily: boolean;
}

export interface ZeusProgress {
  totalGems: number;
  totalRuns: number;
  totalPowerups: number;
  bestScore: number;
  claimedMissions: MissionId[];
  leaderboard: LeaderboardEntry[]; // top 5, desc by score
  dailyDate: string;
  dailyBest: number;
  dailyRewardedDate: string;
}

export const DEFAULT_ZEUS_PROGRESS: ZeusProgress = {
  totalGems: 0,
  totalRuns: 0,
  totalPowerups: 0,
  bestScore: 0,
  claimedMissions: [],
  leaderboard: [],
  dailyDate: '',
  dailyBest: 0,
  dailyRewardedDate: '',
};

export function loadZeusProgress(): ZeusProgress {
  try {
    const raw = localStorage.getItem(ZEUS_PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_ZEUS_PROGRESS, claimedMissions: [], leaderboard: [] };
    const p = JSON.parse(raw) as Partial<ZeusProgress>;
    return {
      ...DEFAULT_ZEUS_PROGRESS,
      ...p,
      claimedMissions: Array.isArray(p.claimedMissions) ? p.claimedMissions : [],
      leaderboard: Array.isArray(p.leaderboard) ? p.leaderboard.slice(0, 5) : [],
    };
  } catch {
    return { ...DEFAULT_ZEUS_PROGRESS, claimedMissions: [], leaderboard: [] };
  }
}

export function saveZeusProgress(p: ZeusProgress) {
  try {
    localStorage.setItem(ZEUS_PROGRESS_KEY, JSON.stringify(p));
  } catch { /* private mode */ }
}

export interface RunResult {
  score: number;
  gems: number;
  powerups: number;
  daily: boolean;
}

export interface RewardEvent {
  kind: 'mission' | 'daily';
  id: string; // mission id or date
  coins: number;
}

/**
 * Fold a finished run into progress, persist, and return one-time rewards
 * earned by this run (missions newly completed, daily target reached).
 * The caller (App) credits the coins to the shared wallet.
 */
export function recordZeusRun(run: RunResult): { progress: ZeusProgress; rewards: RewardEvent[] } {
  const p = loadZeusProgress();
  const today = todayKey();
  p.totalRuns += 1;
  p.totalGems += Math.max(0, run.gems);
  p.totalPowerups += Math.max(0, run.powerups);
  p.bestScore = Math.max(p.bestScore, run.score);

  if (run.score > 0) {
    p.leaderboard = [...p.leaderboard, { score: run.score, gems: run.gems, date: today, daily: run.daily }]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }

  const rewards: RewardEvent[] = [];

  if (run.daily) {
    if (p.dailyDate !== today) {
      p.dailyDate = today;
      p.dailyBest = 0;
    }
    p.dailyBest = Math.max(p.dailyBest, run.score);
    if (run.score >= zeusDailyTarget(today) && p.dailyRewardedDate !== today) {
      p.dailyRewardedDate = today;
      rewards.push({ kind: 'daily', id: today, coins: ZEUS_DAILY_REWARD });
    }
  }

  for (const m of MISSIONS) {
    if (p.claimedMissions.includes(m.id)) continue;
    if (p[m.metric] >= m.target) {
      p.claimedMissions = [...p.claimedMissions, m.id];
      rewards.push({ kind: 'mission', id: m.id, coins: m.reward });
    }
  }

  saveZeusProgress(p);
  return { progress: p, rewards };
}

/** Today's daily best (0 if the stored daily belongs to another day). */
export function todaysDailyBest(p: ZeusProgress): number {
  return p.dailyDate === todayKey() ? p.dailyBest : 0;
}
