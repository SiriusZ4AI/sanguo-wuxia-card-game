import shopJson from '../../config/shop.json';
import { applyReward, todayKey, type Reward } from './daily';
import type { SaveData } from './types';

export const SHOP = shopJson;

export interface ShopState {
  totalSpent: number;
  purchases: Record<string, number>;
  monthlyCardUntil: number;
  monthlyCardLastClaim: string;
  growthFundClaimed: number[];
}

export function shopState(save: SaveData): ShopState {
  if (!save.shop) {
    save.shop = { totalSpent: 0, purchases: {}, monthlyCardUntil: 0, monthlyCardLastClaim: '', growthFundClaimed: [] };
  }
  return save.shop;
}

function periodKey(period: string, now: number): string {
  const d = new Date(now);
  if (period === 'day') return todayKey(now);
  if (period === 'week') {
    const monday = new Date(d);
    monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return `w-${todayKey(monday.getTime())}`;
  }
  if (period === 'month') return `m-${d.getFullYear()}-${d.getMonth() + 1}`;
  return 'save';
}

export function offerRemaining(save: SaveData, offerId: string, now = Date.now()): number {
  const offer = SHOP.offers.find((o) => o.id === offerId);
  if (!offer) return 0;
  const bought = shopState(save).purchases[`${offerId}@${periodKey(offer.limit.period, now)}`] ?? 0;
  return Math.max(0, offer.limit.count - bought);
}

/** 假钱购买：点买直接到账，只记累计消费算 VIP。 */
export function buyOffer(save: SaveData, offerId: string, now = Date.now()): string | null {
  const offer = SHOP.offers.find((o) => o.id === offerId);
  if (!offer) return '礼包不存在';
  if (offerRemaining(save, offerId, now) <= 0) return '该礼包已达限购';
  const state = shopState(save);
  const key = `${offerId}@${periodKey(offer.limit.period, now)}`;
  state.purchases[key] = (state.purchases[key] ?? 0) + 1;
  state.totalSpent += offer.price;
  applyReward(save, offer.rewards as Reward);
  if (offerId === 'monthly_card') {
    state.monthlyCardUntil = Math.max(state.monthlyCardUntil, now) + SHOP.periods.monthlyCardDays * 86_400_000;
  }
  return null;
}

export function vipLevel(save: SaveData): { level: number; nextThreshold: number | null; perks: { dailyExtraStamina: number; dailyExtraSweeps: number } } {
  const spent = shopState(save).totalSpent;
  let current = SHOP.vip[0];
  for (const v of SHOP.vip) if (spent >= v.threshold) current = v;
  const next = SHOP.vip.find((v) => v.threshold > spent);
  return { level: current.level, nextThreshold: next ? next.threshold : null, perks: current.perks };
}

/** 月卡每日奖励（含 VIP 每日额外体力），每天领一次。 */
export function claimMonthlyDaily(save: SaveData, now = Date.now()): Reward | null {
  const state = shopState(save);
  if (state.monthlyCardUntil < now) return null;
  if (state.monthlyCardLastClaim === todayKey(now)) return null;
  const offer = SHOP.offers.find((o) => o.id === 'monthly_card');
  const reward = (offer && 'dailyRewards' in offer ? offer.dailyRewards : { ingots: 0, coins: 0 }) as Reward;
  state.monthlyCardLastClaim = todayKey(now);
  applyReward(save, reward);
  save.stamina += vipLevel(save).perks.dailyExtraStamina;
  return reward;
}

export function claimGrowthMilestone(save: SaveData, chapter: number): Reward | null {
  const state = shopState(save);
  if (offerRemaining(save, 'growth_fund') > 0) return null;
  if (state.growthFundClaimed.includes(chapter)) return null;
  const offer = SHOP.offers.find((o) => o.id === 'growth_fund');
  const milestone = offer && 'milestones' in offer ? offer.milestones?.find((m) => m.chapter === chapter) : undefined;
  if (!milestone) return null;
  const clearedChapter = save.clearedStages.some((id) => Number(id.split('-')[0]) >= chapter);
  if (!clearedChapter) return null;
  state.growthFundClaimed.push(chapter);
  applyReward(save, milestone.rewards as Reward);
  return milestone.rewards as Reward;
}
