import { commitIngotSpend } from './spending';
import shopJson from '../../config/shop.json';
import { applyReward, todayKey, type Reward } from './daily';
import { grantStamina } from './stamina';
import { grantEquipment, pieceName, type BagItem, type QualityId } from './equipment';
import { mulberry32, type Rng } from './rng';
import type { SaveData } from './types';

export const SHOP = shopJson;

export interface ShopState {
  /** 累计充值（假钱 ¥），VIP 与累充阶梯都按它算 */
  totalSpent: number;
  purchases: Record<string, number>;
  monthlyCardUntil: number;
  monthlyCardLastClaim: string;
  growthFundClaimed: number[];
  /** 已用掉首充双倍的预设档位金额 */
  topupFirstUsed: number[];
  /** 已领取的累充阶梯金额 */
  cumulativeClaimed: number[];
  titles: string[];
  frames: string[];
  equippedTitle: string;
  equippedFrame: string;
  vipDailyLastClaim: string;
}

export function newShopState(): ShopState {
  return {
    totalSpent: 0, purchases: {}, monthlyCardUntil: 0, monthlyCardLastClaim: '',
    growthFundClaimed: [], topupFirstUsed: [], cumulativeClaimed: [],
    titles: [], frames: [], equippedTitle: '', equippedFrame: '', vipDailyLastClaim: '',
  };
}

/** 旧存档商城状态补齐新字段（v5->v6）：累计充值保留，累充可回溯领取；
 *  旧首充大礼包买过则视为 ¥6 档首充双倍已用，其余档位双倍照给。 */
export function restoreShopState(value: unknown): ShopState {
  const base = newShopState();
  if (!value || typeof value !== 'object') return base;
  const raw = value as Partial<ShopState>;
  const state: ShopState = {
    ...base,
    totalSpent: typeof raw.totalSpent === 'number' && raw.totalSpent >= 0 ? raw.totalSpent : 0,
    purchases: raw.purchases && typeof raw.purchases === 'object' ? raw.purchases : {},
    monthlyCardUntil: raw.monthlyCardUntil ?? 0,
    monthlyCardLastClaim: raw.monthlyCardLastClaim ?? '',
    growthFundClaimed: Array.isArray(raw.growthFundClaimed) ? raw.growthFundClaimed : [],
    topupFirstUsed: Array.isArray(raw.topupFirstUsed) ? raw.topupFirstUsed : [],
    cumulativeClaimed: Array.isArray(raw.cumulativeClaimed) ? raw.cumulativeClaimed : [],
    titles: Array.isArray(raw.titles) ? raw.titles : [],
    frames: Array.isArray(raw.frames) ? raw.frames : [],
    equippedTitle: raw.equippedTitle ?? '',
    equippedFrame: raw.equippedFrame ?? '',
    vipDailyLastClaim: raw.vipDailyLastClaim ?? '',
  };
  if (!Array.isArray(raw.topupFirstUsed) && (state.purchases['first_topup@save'] ?? 0) > 0) {
    state.topupFirstUsed = [SHOP.topup.tiers[0]];
  }
  return state;
}

export function shopState(save: SaveData): ShopState {
  if (!save.shop) save.shop = newShopState();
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

export interface VipPerks {
  dailyExtraStamina: number;
  expeditionExtraEntries: number;
  sweepBonusPct: number;
  shopDiscountPct: number;
  staminaBuyExtra: number;
}

export function vipLevel(save: SaveData): { level: number; nextThreshold: number | null; perks: VipPerks } {
  const spent = shopState(save).totalSpent;
  let current = SHOP.vip[0];
  for (const v of SHOP.vip) if (spent >= v.threshold) current = v;
  const next = SHOP.vip.find((v) => v.threshold > spent);
  return { level: current.level, nextThreshold: next ? next.threshold : null, perks: current.perks as VipPerks };
}

/** 发放一份奖励（含装备/称号/头像框），返回到手的装备件（给 UI 播报）。 */
export function grantReward(save: SaveData, reward: Reward, rng: Rng = mulberry32(Date.now() % 2147483647), now = Date.now()): BagItem[] {
  applyReward(save, reward, now);
  const state = shopState(save);
  if (reward.title && !state.titles.includes(reward.title)) {
    state.titles.push(reward.title);
    if (!state.equippedTitle) state.equippedTitle = reward.title;
  }
  if (reward.frame && !state.frames.includes(reward.frame)) {
    state.frames.push(reward.frame);
    state.equippedFrame = reward.frame;
  }
  if (reward.equip) return grantEquipment(save, rng, reward.equip.quality as QualityId, reward.equip.count);
  return [];
}

export interface TopUpResult {
  yuan: number;
  ingots: number;
  doubled: boolean;
  vipBefore: number;
  vipAfter: number;
}

/**
 * 任意金额充值（假钱）：1 元 = ingotsPerYuan 元宝。
 * 金额恰为预设档位且该档首次充值时双倍（每档各一次，自定义金额撞档同样享受）。
 */
export function topUp(save: SaveData, yuan: number): TopUpResult | string {
  const { ingotsPerYuan, tiers, customMin, customMax, firstDoublePerTier } = SHOP.topup;
  if (!Number.isInteger(yuan) || yuan < customMin || yuan > customMax) {
    return `充值金额需为 ${customMin}–${customMax} 的整数`;
  }
  const state = shopState(save);
  const vipBefore = vipLevel(save).level;
  const doubled = firstDoublePerTier && tiers.includes(yuan) && !state.topupFirstUsed.includes(yuan);
  if (doubled) state.topupFirstUsed.push(yuan);
  const ingots = yuan * ingotsPerYuan * (doubled ? 2 : 1);
  state.totalSpent += yuan;
  save.ingots += ingots;
  return { yuan, ingots, doubled, vipBefore, vipAfter: vipLevel(save).level };
}

export function cumulativeStatus(save: SaveData) {
  const state = shopState(save);
  return SHOP.cumulative.map((tier) => ({
    ...tier,
    reached: state.totalSpent >= tier.amount,
    claimed: state.cumulativeClaimed.includes(tier.amount),
  }));
}

export function claimCumulative(save: SaveData, amount: number, rng?: Rng): { reward: Reward; items: BagItem[] } | null {
  const state = shopState(save);
  const tier = SHOP.cumulative.find((t) => t.amount === amount);
  if (!tier || state.totalSpent < amount || state.cumulativeClaimed.includes(amount)) return null;
  state.cumulativeClaimed.push(amount);
  const items = grantReward(save, tier.rewards as Reward, rng);
  return { reward: tier.rewards as Reward, items };
}

/** 假钱购买礼包：VIP 折扣真实生效（按折后价记累计充值），点买直接到账。 */
export function buyOffer(save: SaveData, offerId: string, now = Date.now(), rng?: Rng): { error: string } | { items: BagItem[]; paid: number } {
  const offer = SHOP.offers.find((o) => o.id === offerId);
  if (!offer) return { error: '礼包不存在' };
  if (offerRemaining(save, offerId, now) <= 0) return { error: '该礼包已达限购' };
  const state = shopState(save);
  const key = `${offerId}@${periodKey(offer.limit.period, now)}`;
  state.purchases[key] = (state.purchases[key] ?? 0) + 1;
  const paid = Math.max(1, Math.round(offer.price * (1 - vipLevel(save).perks.shopDiscountPct)));
  state.totalSpent += paid;
  const items = grantReward(save, offer.rewards as Reward, rng, now);
  if (offerId === 'monthly_card') {
    state.monthlyCardUntil = Math.max(state.monthlyCardUntil, now) + SHOP.periods.monthlyCardDays * 86_400_000;
  }
  return { items, paid };
}

/** 元宝兑换装备匣：指定品质随机一件进背包。 */
export function buyEquipBox(save: SaveData, quality: string, rng?: Rng): { error: string } | { item: BagItem } {
  const box = SHOP.equipBoxes.find((b) => b.quality === quality);
  if (!box) return { error: '装备匣不存在' };
  if (!Number.isSafeInteger(save.ingots) || save.ingots < box.priceIngots) return { error: '元宝不够' };
  const items = grantEquipment(save, rng ?? mulberry32(Date.now() % 2147483647), quality as QualityId, 1);
  commitIngotSpend(save, box.priceIngots);
  return { item: items[0] };
}

export function equipItemLabel(item: BagItem): string {
  return pieceName(item.slot, item);
}

/** VIP 每日特权体力，每天领一次（与月卡独立）。 */
export function claimVipDaily(save: SaveData, now = Date.now()): number | null {
  const state = shopState(save);
  const amount = vipLevel(save).perks.dailyExtraStamina;
  if (amount <= 0 || state.vipDailyLastClaim >= todayKey(now)) return null;
  grantStamina(save, amount, now);
  state.vipDailyLastClaim = todayKey(now);
  return amount;
}

/** 月卡每日奖励，每天领一次。 */
export function claimMonthlyDaily(save: SaveData, now = Date.now()): Reward | null {
  const state = shopState(save);
  if (state.monthlyCardUntil < now) return null;
  if (state.monthlyCardLastClaim === todayKey(now)) return null;
  const offer = SHOP.offers.find((o) => o.id === 'monthly_card');
  const reward = (offer && 'dailyRewards' in offer ? offer.dailyRewards : {}) as Reward;
  state.monthlyCardLastClaim = todayKey(now);
  applyReward(save, reward, now);
  return reward;
}

export function claimGrowthMilestone(save: SaveData, chapter: number, rng?: Rng): { reward: Reward; items: BagItem[] } | null {
  const state = shopState(save);
  if (offerRemaining(save, 'growth_fund') > 0) return null;
  if (state.growthFundClaimed.includes(chapter)) return null;
  const offer = SHOP.offers.find((o) => o.id === 'growth_fund');
  const milestone = offer && 'milestones' in offer ? offer.milestones?.find((m) => m.chapter === chapter) : undefined;
  if (!milestone) return null;
  const clearedChapter = save.clearedStages.some((id) => Number(id.split('-')[0]) >= chapter);
  if (!clearedChapter) return null;
  state.growthFundClaimed.push(chapter);
  const items = grantReward(save, milestone.rewards as Reward, rng);
  return { reward: milestone.rewards as Reward, items };
}
