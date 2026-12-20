import config from '../../config/affinity.json';
import { HERO_BY_ID } from './data';
import { todayKey } from './day-key';
import type { SaveData } from './types';

export const AFFINITY = config;
export type GiftId = keyof typeof config.gifts;
const giftIds = Object.keys(config.gifts) as GiftId[];
export const AFFINITY_MAX_XP = config.levels.at(-1)!.xp;
export type AffinityProgress = { date: string; earned: boolean; used: number; bag: Partial<Record<GiftId, number>> };
const isGift = (s: string): s is GiftId => Object.hasOwn(config.gifts, s);
const isCount = (n: number) => Number.isSafeInteger(n) && n >= 0;
const empty = (): AffinityProgress => ({ date: '', earned: false, used: 0, bag: {} });

export function validAffinityXp(xp: number | undefined): xp is number {
  return xp !== undefined && isCount(xp) && xp <= AFFINITY_MAX_XP;
}
export function restoreAffinity(raw: unknown): AffinityProgress {
  if (raw == null) return empty();
  const { date, earned, used, bag } = raw as AffinityProgress;
  const iso = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(date + 'T00:00:00Z') : null;
  if ((date !== '' && (!iso || !Number.isFinite(+iso) || iso.toISOString().slice(0, 10) !== date))
    || typeof earned !== 'boolean' || !isCount(used) || used > config.dailyGiftLimit || (!date && (earned || used > 0))
    || !bag || typeof bag !== 'object' || Array.isArray(bag)
    || Object.entries(bag).some(([id, n]) => !isGift(id) || !isCount(n))) throw new Error('好感存档无效');
  return { date, earned, used, bag: { ...bag } };
}

export function affinityLevel(xp = 0) {
  const safeXp = validAffinityXp(xp) ? xp : 0;
  const nextIndex = config.levels.findIndex(row => row.xp > safeXp);
  return nextIndex < 0 ? config.levels.length - 1 : nextIndex - 1;
}
export function affinityBonuses(xp = 0) {
  const { hpBp, defBp } = config.levels[affinityLevel(xp)];
  return { hp: hpBp / 10000, def: defBp / 10000 };
}
export function preferredGift(heroId: string): GiftId | null {
  const hero = HERO_BY_ID.get(heroId);
  return hero ? config.preferences[hero.faction] as GiftId : null;
}
type Source = Pick<SaveData, 'affinity' | 'createdAt' | 'clearedStages'>;
function daily(save: Source, now: number) {
  const date = todayKey(now), old = save.affinity;
  const clockBlocked = !Number.isFinite(+new Date(now)) || now < save.createdAt || old.date > date;
  const progress = !clockBlocked && old.date < date ? { ...old, date, earned: false, used: 0 } : old;
  return { date, progress, clockBlocked, unlocked: save.clearedStages.includes(config.unlockStage) };
}
export function affinityGiftOffer(save: Source, dungeonId: string, now = Date.now()) {
  const { unlocked, clockBlocked, progress } = daily(save, now);
  if (!unlocked || clockBlocked || progress.earned) return null;
  const id = giftIds.find(key => config.gifts[key].dungeonId === dungeonId);
  return id && (progress.bag[id] ?? 0) < Number.MAX_SAFE_INTEGER ? { id, label: config.gifts[id].label, amount: 1 } as const : null;
}
/** Only call after a successful material dungeon reward; effects belong to that transaction. */
export function awardDungeonGift(save: Source, dungeonId: string, now = Date.now()) {
  const gift = affinityGiftOffer(save, dungeonId, now);
  if (!gift) return null;
  const { progress } = daily(save, now);
  save.affinity = { ...progress, earned: true, bag: { ...progress.bag, [gift.id]: (progress.bag[gift.id] ?? 0) + 1 } };
  return gift;
}

export function affinityStatus(save: SaveData, heroId: string, now = Date.now()) {
  const { date, progress, clockBlocked, unlocked } = daily(save, now);
  const preference = preferredGift(heroId);
  const owned = !!preference && Object.hasOwn(save.heroes, heroId);
  const xp = owned ? save.heroes[heroId].affinityXp ?? 0 : 0;
  const level = affinityLevel(xp);
  const next = config.levels[level + 1];
  const maxed = level === config.levels.length - 1;
  return {
    date, unlocked, unlockStage: config.unlockStage, clockBlocked, owned, preference, xp, level,
    title: config.levels[level].name, next: next ? { xp: next.xp, remaining: next.xp - xp, name: next.name } : null,
    maxed, bonuses: affinityBonuses(xp), used: progress.used, dailyLimit: config.dailyGiftLimit,
    gifts: giftIds.map(id => ({ id, ...config.gifts[id], count: progress.bag[id] ?? 0, preferred: preference === id,
      xp: id === preference ? config.preferredXp : config.baseXp })),
    stories: owned ? config.levels.flatMap((row, lv) => row.story
      ? [{ id: `${heroId}:affinity:${row.story}`, key: row.story, level: lv, unlocked: unlocked && lv <= level }] : []) : [],
    hasRedDot: false,
  };
}

export function giveAffinityGift(save: SaveData, request: { heroId: string; giftId: string; expectedDate: string; expectedUsed: number }, now = Date.now()) {
  const { date, progress, clockBlocked, unlocked } = daily(save, now);
  const { heroId, giftId, expectedDate, expectedUsed } = request;
  if (clockBlocked) return { ok: false, reason: 'clock' } as const;
  if (!unlocked) return { ok: false, reason: 'locked' } as const;
  if (date !== expectedDate || progress.used !== expectedUsed) return { ok: false, reason: 'stale' } as const;
  const preference = preferredGift(heroId);
  if (!preference || !Object.hasOwn(save.heroes, heroId)) return { ok: false, reason: 'unowned' } as const;
  if (!isGift(giftId)) return { ok: false, reason: 'unknown_gift' } as const;
  if (progress.used >= config.dailyGiftLimit) return { ok: false, reason: 'daily_limit' } as const;
  const hero = save.heroes[heroId], xp = hero.affinityXp ?? 0;
  if (xp >= AFFINITY_MAX_XP) return { ok: false, reason: 'maxed' } as const;
  const count = progress.bag[giftId] ?? 0;
  if (!count) return { ok: false, reason: 'no_gift' } as const;
  const affinityXp = Math.min(AFFINITY_MAX_XP, xp + (giftId === preference ? config.preferredXp : config.baseXp));
  const next: SaveData = { ...save, heroes: { ...save.heroes, [heroId]: { ...hero, affinityXp } },
    affinity: { ...progress, used: progress.used + 1, bag: { ...progress.bag, [giftId]: count - 1 } } };
  return { ok: true, save: next, xpGained: affinityXp - xp, previousLevel: affinityLevel(xp), level: affinityLevel(affinityXp) } as const;
}
