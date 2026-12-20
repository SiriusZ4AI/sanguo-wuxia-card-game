import { commitIngotSpend } from './spending';
import { DAILY } from './data';
import { todayKey } from './day-key';
import type { SaveData } from './types';

export const STAMINA_RESERVE_PURCHASE_LIMIT = 360;
const { max, regenMinutesPerPoint } = DAILY.stamina;
const step = regenMinutesPerPoint * 60_000;

const quantity = (n: unknown, fallback = 0) =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : fallback;

export function normalizeStamina(active: unknown, reserve: unknown) {
  const amount = quantity(active, max);
  const playable = Math.min(amount, max);
  // Valid game grants are small; keep combined arithmetic exact in imported saves too.
  return { stamina: playable, staminaReserve: Math.min(Number.MAX_SAFE_INTEGER - playable,
    quantity(reserve) + Math.max(0, amount - max)) };
}

function project(save: Pick<SaveData, 'stamina' | 'staminaReserve' | 'staminaUpdatedAt'>, now: number) {
  const current = normalizeStamina(save.stamina, save.staminaReserve);
  const time = Number.isFinite(now) ? now : save.staminaUpdatedAt;
  const last = Number.isFinite(save.staminaUpdatedAt) ? save.staminaUpdatedAt : time;
  const elapsed = Math.max(0, time - last);
  const gained = Math.min(max - current.stamina, Math.floor(elapsed / step));
  const active = current.stamina + gained;
  return { stamina: active, staminaReserve: current.staminaReserve,
    staminaUpdatedAt: active === max ? Math.max(last, time) : last + gained * step };
}

export function staminaStatus(save: Pick<SaveData, 'stamina' | 'staminaReserve' | 'staminaUpdatedAt'>, now = Date.now()) {
  const p = project(save, now);
  return { active: p.stamina, reserve: p.staminaReserve, total: p.stamina + p.staminaReserve, activeCap: max,
    reservePurchaseLimit: STAMINA_RESERVE_PURCHASE_LIMIT,
    nextRegenAt: p.stamina < max ? p.staminaUpdatedAt + step : null };
}

export function refreshStamina(save: SaveData, now = Date.now()): number {
  const p = project(save, now);
  Object.assign(save, p);
  return p.stamina;
}

export function staminaGrantPreview(save: SaveData, amount: number, now = Date.now()) {
  const status = staminaStatus(save, now);
  const activeAdded = Math.min(amount, status.activeCap - status.active);
  const reserveAdded = amount - activeAdded;
  return { activeAdded, reserveAdded, reserveAfter: status.reserve + reserveAdded,
    purchaseAllowed: reserveAdded === 0 || status.reserve + reserveAdded <= status.reservePurchaseLimit };
}

/** Earned/granted rewards are never subject to the optional purchase limit. */
export function grantStamina(save: SaveData, amount: number, now = Date.now()) {
  if (!Number.isSafeInteger(amount) || amount <= 0) return { activeAdded: 0, reserveAdded: 0 };
  const p = project(save, now);
  if (!Number.isSafeInteger(p.stamina + p.staminaReserve + amount)) throw new RangeError('体力余额超过可存储范围');
  const activeAdded = Math.min(amount, max - p.stamina);
  const reserveAdded = amount - activeAdded;
  Object.assign(save, p, { stamina: p.stamina + activeAdded, staminaReserve: p.staminaReserve + reserveAdded });
  return { activeAdded, reserveAdded };
}

export function spendStamina(save: SaveData, cost: number, now = Date.now()): boolean {
  if (!Number.isSafeInteger(cost) || cost < 0) return false;
  const p = project(save, now);
  if (p.stamina + p.staminaReserve < cost) return false;
  const fromActive = Math.min(cost, p.stamina);
  save.stamina = p.stamina - fromActive;
  save.staminaReserve = p.staminaReserve - (cost - fromActive);
  save.staminaUpdatedAt = p.staminaUpdatedAt;
  return true;
}

export function staminaPurchaseStatus(save: SaveData, now = Date.now(), extraLimit = 0) {
  const { cost, amount, dailyLimit: standard } = DAILY.stamina.buyWithIngots;
  const date = todayKey(now);
  const limit = standard + extraLimit;
  const used = save.staminaBuys.date === date ? save.staminaBuys.count : 0;
  const grant = staminaGrantPreview(save, amount, now);
  const reason = save.staminaBuys.date > date ? 'clock' : used >= limit ? 'limit' :
    (!Number.isSafeInteger(save.ingots) || save.ingots < cost) ? 'balance' : !grant.purchaseAllowed ? 'reserve_limit' : null;
  return { ...grant, date, cost, amount, limit, used, reason, canBuy: reason === null };
}

export function buyStamina(save: SaveData, now = Date.now(), extraLimit = 0): string | null {
  const offer = staminaPurchaseStatus(save, now, extraLimit);
  if (offer.reason === 'clock') return '系统日期早于上次购买日期';
  if (offer.reason === 'limit') return `今日购买体力已达上限（${offer.limit} 次）`;
  if (offer.reason === 'balance') return '元宝不够';
  if (offer.reason === 'reserve_limit') return '储备体力偏多，先消耗一些再买';
  grantStamina(save, offer.amount, now);
  commitIngotSpend(save, offer.cost);
  save.staminaBuys = { date: offer.date, count: offer.used + 1 };
  return null;
}
