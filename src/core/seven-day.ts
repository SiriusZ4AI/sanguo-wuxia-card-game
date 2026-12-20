import config from '../../config/seven-day.json';
import { getHighestClearedChapter } from './achievements';
import { STAGES } from './data';
import { applyReward, type Reward } from './daily';
import { getStageStars } from './stage-stars';
import type { SaveData } from './types';

export const SEVEN_DAY = config;
export interface SevenDayProgress { claimed: string[] }
export interface SevenDayReceipt { id: string; reward: Reward }

const DAY_MS = 86_400_000;
const grand = SEVEN_DAY.grandPrize;
const goals = SEVEN_DAY.goals;
const ids = new Set([...goals.map((goal) => goal.id), grand.id]);

export function restoreSevenDay(raw: unknown): SevenDayProgress {
  const saved = raw && typeof raw === 'object' ? (raw as Partial<SevenDayProgress>).claimed : undefined;
  return { claimed: Array.isArray(saved) ? [...new Set(saved.filter((id) => ids.has(id)))] : [] };
}

const localDay = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;

function calendar(start: number, now: number) {
  const created = new Date(start);
  const ends = new Date(created.getFullYear(), created.getMonth(), created.getDate() + SEVEN_DAY.windowDays);
  const day = now < start ? 0 : localDay(new Date(now)) - localDay(created) + 1;
  const status = !Number.isFinite(day) || !Number.isFinite(+ends) || day < 1
    ? 'unavailable' : day > SEVEN_DAY.windowDays ? 'expired' : 'active';
  return { day: Number.isFinite(day) ? day : 0, endsAt: Number.isFinite(+ends) ? +ends : null, status } as const;
}

function progress(save: SaveData, goal: typeof goals[number]): number {
  switch (goal.metric) {
    case 'pulls': return save.gacha.totalPulls;
    case 'leveledHeroes': return Object.values(save.heroes).filter((hero) => hero.level >= goal.minLevel!).length;
    case 'signIns': return save.signIn.totalDays;
    case 'arenaMatches': return save.arena.wins + save.arena.losses;
    case 'chapters': return getHighestClearedChapter(save.clearedStages);
    case 'threeStarStages': return STAGES.filter((stage) => getStageStars(save, stage.id) === 3).length;
    case 'stages': return STAGES.filter((stage) => save.clearedStages.includes(stage.id)).length;
    default: throw new Error(`未知七日目标计数：${goal.metric}`);
  }
}

export function sevenDayStatus(save: SaveData, now = Date.now()) {
  const window = calendar(save.createdAt, now);
  const active = window.status === 'active';
  const claimedIds = new Set(save.sevenDay.claimed);
  const rows = goals.map((goal) => {
    const claimed = claimedIds.has(goal.id);
    const unlocked = active && window.day >= goal.day;
    const value = progress(save, goal);
    const completed = claimed || value >= goal.target;
    return { ...goal, reward: { ...goal.reward }, value, unlocked, completed, claimed,
      claimable: unlocked && completed && !claimed };
  });
  const claimedGoals = rows.filter((row) => row.claimed).length;
  const grandClaimed = claimedIds.has(grand.id);
  const grandUnlocked = active && window.day >= SEVEN_DAY.windowDays;
  const grandPrize = { ...grand, reward: { ...grand.reward }, value: claimedGoals, target: goals.length,
    claimed: grandClaimed, unlocked: grandUnlocked, claimable: grandUnlocked && !grandClaimed && claimedGoals === goals.length };
  return { ...window, visible: active && !grandClaimed, goals: rows, grandPrize,
    claimableCount: rows.filter((row) => row.claimable).length + Number(grandPrize.claimable) };
}

/** 唯一发奖入口：失败返回 null，不改状态；调用方成功后统一持久化。 */
export function claimSevenDay(save: SaveData, id: string, now = Date.now()): SevenDayReceipt | null {
  if (!ids.has(id)) return null;
  const status = sevenDayStatus(save, now);
  const row = id === grand.id ? status.grandPrize : status.goals.find((goal) => goal.id === id);
  if (!row?.claimable) return null;
  applyReward(save, row.reward);
  save.sevenDay.claimed.push(id);
  return { id, reward: row.reward };
}

/** 从每日奖到大奖按顺序发，同一次可因领齐目标而解锁大奖。 */
export function claimAllSevenDay(save: SaveData, now = Date.now()): SevenDayReceipt[] {
  const status = sevenDayStatus(save, now);
  if (!status.claimableCount) return [];
  const claims: SevenDayReceipt[] = [];
  for (const id of [...status.goals.filter((goal) => goal.claimable).map((goal) => goal.id), status.grandPrize.id]) {
    const receipt = claimSevenDay(save, id, now);
    if (receipt) claims.push(receipt);
  }
  return claims;
}
