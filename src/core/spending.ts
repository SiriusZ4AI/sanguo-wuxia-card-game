import config from '../../config/spending.json';
import type { SaveData } from './types';

export const SPENDING = config;
export type SpendingProgress = { total: number; claimed: number[] };
type Reward = typeof config.tiers[number]['reward'];
const rewardKeys = ['tickets', 'shardChoice', 'artifactShards', 'skillBooks'] as const;
const validCount = (n: number) => Number.isSafeInteger(n) && n >= 0;
const blank = (): SpendingProgress => ({ total: 0, claimed: [] });
if (config.tiers.some(({ amount, reward }, i) => !validCount(amount) || amount <= (config.tiers[i - 1]?.amount ?? 0)
  || !rewardKeys.every(key => validCount(reward[key])) || Object.keys(reward).length !== rewardKeys.length)) {
  throw new Error('累消配置无效');
}

export function restoreSpending(raw: unknown): SpendingProgress {
  if (raw == null) return blank();
  const { total, claimed } = raw as SpendingProgress;
  if (!validCount(total) || !Array.isArray(claimed) || new Set(claimed).size !== claimed.length
    || !claimed.every(n => n <= total && config.tiers.some(t => t.amount === n))) throw new Error('累消存档无效');
  return { total, claimed: [...claimed] };
}

/** Deduct and record an already validated successful in-game ingot expense in the same save mutation.
 *  Only player-facing consumption sinks call this; currency exchanges, grants and simulated ¥ are not sinks. */
export function commitIngotSpend(save: SaveData, amount: number) {
  if (!validCount(amount) || !validCount(save.ingots) || save.ingots < amount) throw new Error('元宝消费参数无效');
  if (amount === 0) return;
  const room = Number.MAX_SAFE_INTEGER - save.spending.total;
  save.ingots -= amount;
  save.spending = { ...save.spending, total: save.spending.total + Math.min(room, amount) };
}

export function spendingStatus(save: Pick<SaveData, 'spending'>) {
  const { total, claimed } = save.spending;
  const tiers = config.tiers.map(t => {
    const reached = total >= t.amount;
    const collected = claimed.includes(t.amount);
    return { amount: t.amount, reward: { ...t.reward }, reached, claimed: collected, claimable: reached && !collected };
  });
  const upcoming = tiers.find(t => !t.reached);
  const claimableCount = tiers.filter(t => t.claimable).length;
  return {
    total, tiers, next: upcoming ? { amount: upcoming.amount, remaining: upcoming.amount - total } : null,
    claimableCount, hasRedDot: claimableCount > 0,
  };
}

export function claimSpending(save: SaveData, amount: number) {
  const tier = config.tiers.find(t => t.amount === amount);
  if (!tier) return { ok: false, reason: 'invalid_tier' } as const;
  if (save.spending.total < amount) return { ok: false, reason: 'not_reached' } as const;
  if (save.spending.claimed.includes(amount)) return { ok: false, reason: 'claimed' } as const;
  const reward: Reward = { ...tier.reward };
  if (rewardKeys.some(key => !validCount(save[key]) || !validCount(save[key] + reward[key]))) {
    return { ok: false, reason: 'overflow' } as const;
  }
  const next = { ...save, spending: { ...save.spending, claimed: [...save.spending.claimed, amount] } };
  for (const key of rewardKeys) next[key] += reward[key];
  return { ok: true, save: next, reward, amount } as const;
}
