import { commitIngotSpend } from './spending';
import config from '../../config/mystery-shop.json';
import exchange from '../../config/exchange.json';
import { getHighestClearedChapter } from './achievements';
import { applyReward, type Reward } from './daily';
import { staminaGrantPreview } from './stamina';
import { DAILY, GACHA } from './data';
import { todayKey } from './day-key';
import { actionRng, pick, type Rng } from './rng';
import type { SaveData } from './types';

export const MYSTERY_SHOP = config;
type Currency = 'coins' | 'ingots';
type Item = 'tickets' | 'shardChoice' | 'artifactShards' | 'skillBooks' | 'artifactMaterials' | 'stamina';

type Offer = {
  id: string;
  title: string;
  item: Item;
  amount: number;
  currency: Currency;
  listPrice: number;
};

export interface MysteryShopProgress { date: string; seed: number; bought: string[] }

const offers = config.offers as Offer[];
const catalog = new Map(offers.map((offer) => [offer.id, offer]));
const slotIds = new Set(config.slots.map((slot) => slot.id));
if (config.perSlotLimit !== 1 || config.manualRefreshes !== 0) throw new Error('神秘商店只支持一格一次及自然刷新');

export function restoreMysteryShop(raw: unknown): MysteryShopProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const { date, seed, bought } = raw as Partial<MysteryShopProgress>;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)
    || typeof seed !== 'number' || !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) return null;
  const parsed = Date.parse(`${date}T00:00:00Z`);
  if (!Number.isFinite(parsed) || new Date(parsed).toISOString().slice(0, 10) !== date) return null;
  return { date, seed, bought: Array.isArray(bought) ? [...new Set(bought.filter((id) => slotIds.has(id)))] : [] };
}

/** 通过现有买入/回收线路自动限制同币种价格；不是为假钱礼包伪造换算率。 */
export function mysteryShopPriceFloor(offer: Offer): number {
  const buy = exchange.routes.filter((route) => route.from === offer.currency && route.to === offer.item)
    .map((route) => route.cost * offer.amount / route.reward);
  const sell = exchange.routes.filter((route) => route.to === offer.currency && route.from === offer.item)
    .map((route) => route.reward * offer.amount / route.cost);
  const rules = [1, ...buy, ...sell];
  if (offer.item === 'tickets' && offer.currency === 'ingots') rules.push(GACHA.tenCost * offer.amount / 10);
  if (offer.item === 'stamina' && offer.currency === 'ingots') {
    rules.push(DAILY.stamina.buyWithIngots.cost * offer.amount / DAILY.stamina.buyWithIngots.amount);
  }
  if (offer.item === 'skillBooks' && offer.currency === 'coins') rules.push(config.coinPerSkillBookFloor * offer.amount);
  return Math.ceil(Math.max(...rules));
}

function chooseDiscount(rng: Rng) {
  let weight = rng() * config.discounts.reduce((sum, tier) => sum + tier.weight, 0);
  for (const tier of config.discounts) {
    weight -= tier.weight;
    if (weight < 0) return tier.payPct;
  }
  return config.discounts[config.discounts.length - 1].payPct;
}

function rackSeed(save: SaveData, date: string) {
  return Math.floor(actionRng(save.createdAt | 0, `mystery-shop:${date}`)() * 0x100000000);
}

function rack(state: MysteryShopProgress) {
  const offerRng = actionRng(state.seed, 'rack-items');
  const priceRng = actionRng(state.seed, 'rack-prices');
  const selected = new Set<string>();
  return config.slots.map(({ id, pool }) => {
    const offerId = pick(offerRng, pool.filter((item) => !selected.has(item)));
    const offer = catalog.get(offerId);
    if (!offer) throw new Error(`神秘商店格位配置无效: ${id}`);
    selected.add(offer.id);
    const floor = mysteryShopPriceFloor(offer);
    const listPrice = Math.max(offer.listPrice, floor);
    const price = Math.max(floor, Math.ceil(listPrice * chooseDiscount(priceRng) / 100));
    const discountPct = Math.floor((listPrice - price) * 100 / listPrice);
    return { ...offer, slotId: id, listPrice, price, discountPct, limit: config.perSlotLimit,
      bought: state.bought.includes(id) };
  });
}

function projectMysteryShop(save: SaveData, now: number) {
  const date = todayKey(now);
  const local = new Date(now);
  const nextRefreshAt = +new Date(local.getFullYear(), local.getMonth(), local.getDate() + 1);
  const previous = save.mysteryShop;
  const unlocked = getHighestClearedChapter(save.clearedStages) >= config.unlockChapter;
  const clockBlocked = !Number.isFinite(nextRefreshAt) || now < save.createdAt || (!!previous && date < previous.date);
  const canOpen = unlocked && !clockBlocked;
  const state = canOpen ? (previous?.date === date ? previous : { date, seed: rackSeed(save, date), bought: [] }) : null;
  const slots = state ? rack(state).map((slot) => {
    const stamina = slot.item === 'stamina' ? staminaGrantPreview(save, slot.amount, now) : null;
    const affordable = Number.isSafeInteger(save[slot.currency]) && save[slot.currency] >= slot.price;
    const reserveBlocked = stamina?.purchaseAllowed === false;
    return { ...slot, stamina, affordable, reserveBlocked, canBuy: !slot.bought && affordable && !reserveBlocked,
      reward: { [slot.item]: slot.amount } as Reward };
  }) : [];
  return { date, nextRefreshAt, unlocked, unlockChapter: config.unlockChapter, clockBlocked,
    refreshRemaining: config.manualRefreshes, slots, hasRedDot: false, state };
}

/** 只读货架查询，不暴露可变存档记录。 */
export function mysteryShopStatus(save: SaveData, now = Date.now()) {
  const { state: _, ...view } = projectMysteryShop(save, now);
  return view;
}

/** 进入货架时持久化日期水位；同日的查看次数不会重抽或清掉限购。 */
export function visitMysteryShop(save: SaveData, now = Date.now()) {
  const { state } = projectMysteryShop(save, now);
  if (!state || save.mysteryShop === state) return false;
  save.mysteryShop = state;
  return true;
}

/** 旧日期/旧货架按钮不能买到新货；成功后一次同时保存扣款、奖品和限购。 */
export function buyMysteryShop(save: SaveData, expectedDate: string, slotId: string, offerId: string, now = Date.now()) {
  const view = projectMysteryShop(save, now);
  if (!view.state || expectedDate !== view.date) return null;
  const slot = view.slots.find((row) => row.slotId === slotId && row.id === offerId && row.canBuy);
  if (!slot) return null;
  applyReward(save, slot.reward, now);
  if (slot.currency === 'ingots') commitIngotSpend(save, slot.price);
  else save.coins -= slot.price;
  save.mysteryShop = { ...view.state, bought: [...view.state.bought, slotId] };
  return { slotId, offerId, currency: slot.currency, price: slot.price, reward: slot.reward, stamina: slot.stamina };
}
