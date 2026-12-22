import { affinityGiftOffer, awardDungeonGift } from './affinity';
import config from '../../config/dungeons.json';
import { getHighestClearedChapter, recordAchievementBattle } from './achievements';
import { enemyFormation, playerFormation, runBattle } from './battle';
import { heroLevelCap } from './hero-level';
import { applyReward, recordDaily, spendStamina, todayKey } from './daily';
import { levelUpCost } from './progression';
import { mulberry32 } from './rng';
import { vipLevel } from './shop';
import type { SaveData } from './types';

export const DUNGEONS = config;
type Dungeon = typeof config.dungeons[number];
export interface DungeonProgress { date: string; used: Record<string, number>; cleared: Record<string, string[]>; trainingCredits: number }
export function newDungeonState(): DungeonProgress { return { date: '', used: {}, cleared: {}, trainingCredits: 0 }; }

/** 副本产出单一数据源：只读 config/dungeons.json 的 tier.reward，不再跨文件覆盖。 */
export function dungeonTierReward(_dungeonId: string, tier: Dungeon['tiers'][number]) {
  return { ...tier.reward };
}

function current(s: DungeonProgress, date: string): DungeonProgress {
  return s.date >= date ? s : { ...s, date, used: {} };
}

export function dungeonVipBenefits(save: SaveData) {
  const perks = save.shop ? vipLevel(save).perks : undefined;
  const bonusEntries = (perks?.expeditionExtraEntries ?? 0) >= config.minExpeditionPerkForExtra ? config.maxVipExtraAttempts : 0;
  return { dailyLimit: config.dailyAttempts + bonusEntries, sweepBonusPct: perks?.sweepBonusPct ?? 0 };
}

export function dungeonState(save: SaveData, now = Date.now()) {
  const date = todayKey(now);
  const progress = current(save.dungeons, date);
  const locked = progress.date > date;
  const chapter = getHighestClearedChapter(save.clearedStages);
  const { dailyLimit, sweepBonusPct } = dungeonVipBenefits(save);
  return { date, locked, chapter, trainingCredits: progress.trainingCredits, dungeons: config.dungeons.map(d => ({
    id: d.id, name: d.name, description: d.description, staminaCost: config.staminaCost,
    giftOffer: locked ? null : affinityGiftOffer(save, d.id, now),
    dailyLimit, sweepBonusPct, used: progress.used[d.id] ?? 0, remaining: locked ? 0 : Math.max(0, dailyLimit - (progress.used[d.id] ?? 0)),
    tiers: d.tiers.map(t => {
      const cleared = (progress.cleared[d.id] ?? []).includes(t.id);
      const unlocked = chapter >= t.unlockChapter;
      return { ...t, reward: dungeonTierReward(d.id, t), cleared, unlocked, sweepable: unlocked && cleared };
    })
  })) };
}

type DungeonRequest = { dungeonId: string; tierId: string; mode: 'fight' | 'sweep' };
type Reason = 'invalid' | 'locked' | 'daily_limit' | 'not_cleared' | 'empty_formation' | 'stamina';
const rejected = (reason: Reason) => ({ ok: false, reason } as const);

function seedFor(date: string, dungeon: Dungeon, tier: string, used: number) {
  let seed = Number(date.replace(/-/g, ''));
  for (const letter of [dungeon.id, tier, String(used)].join(':')) seed = (Math.imul(seed, 31) + letter.charCodeAt(0)) | 0;
  return seed;
}

/** One transaction: use the returned save once, then render the battle (if present). */
export function challengeDungeon(save: SaveData, request: DungeonRequest, now = Date.now()) {
  const { dungeonId, tierId, mode } = request;
  const view = dungeonState(save, now);
  const entry = view.dungeons.find(d => d.id === dungeonId);
  const tier = entry?.tiers.find(t => t.id === tierId);
  if (!entry || !tier || (mode !== 'fight' && mode !== 'sweep')) return rejected('invalid');
  if (!tier.unlocked || view.locked) return rejected('locked');
  if (!entry.remaining) return rejected('daily_limit');
  if (mode === 'sweep' && !tier.sweepable) return rejected('not_cleared');
  const party = mode === 'fight' ? playerFormation(save) : [];
  if (mode === 'fight' && !party.length) return rejected('empty_formation');
  const next = { ...save };
  if (!spendStamina(next, config.staminaCost, now)) return rejected('stamina');
  const progress = current(save.dungeons, view.date);
  next.dungeons = { ...progress, used: { ...progress.used, [entry.id]: entry.used + 1 } };
  const dungeon = config.dungeons.find(d => d.id === entry.id)!;
  const battle = mode === 'fight' ? runBattle(party, enemyFormation(tier.enemies, tier.enemyLevel),
    mulberry32(seedFor(view.date, dungeon, tier.id, entry.used))) : undefined;
  if (battle && !battle.win) return { ok: true, won: false, save: recordAchievementBattle(next, battle), battle, reward: null, gift: null } as const;
  const reward = { ...tier.reward, coins: Math.round(tier.reward.coins * (1 + (mode === 'sweep' ? entry.sweepBonusPct : 0))) };
  next.expedition = { ...save.expedition };
  applyReward(next, reward);
  next.dungeons.trainingCredits += reward.trainingCredits;
  if (!tier.cleared) next.dungeons.cleared = { ...progress.cleared, [entry.id]: [...(progress.cleared[entry.id] ?? []), tier.id] };
  const gift = awardDungeonGift(next, entry.id, now);
  return { ok: true, won: true, save: battle ? recordAchievementBattle(next, battle) : next, battle, reward, gift } as const;
}

/** Spend earned manuals on exactly one ordinary level; cannot produce spare copper. */
export function trainDungeonHero(save: SaveData, heroId: string, credits: number, now = Date.now()): SaveData | null {
  if (!Object.hasOwn(save.heroes, heroId)) return null;
  const hero = save.heroes[heroId];
  if (hero.level >= heroLevelCap(save) || !Number.isSafeInteger(credits) || credits < 1 || credits > save.dungeons.trainingCredits) return null;
  const cost = levelUpCost(hero.level);
  const offset = credits * config.trainingCreditCopperValue;
  if (offset > cost || save.coins < cost - offset) return null;
  const next: SaveData = { ...save, coins: save.coins - (cost - offset),
    heroes: { ...save.heroes, [heroId]: { ...hero, level: hero.level + 1 } },
    dungeons: { ...save.dungeons, trainingCredits: save.dungeons.trainingCredits - credits },
    daily: { ...save.daily, claimed: save.daily.claimed.slice() } };
  recordDaily(next, 'levelups', 1, now);
  return next;
}

const natural = (n: number) => Number.isSafeInteger(n) && n >= 0;
export function restoreDungeonState(value: DungeonProgress): DungeonProgress {
  if (!value || typeof value.date !== 'string' || (value.date && !/^\d{4}-\d{2}-\d{2}$/.test(value.date)) ||
    !natural(value.trainingCredits) || !value.used || typeof value.used !== 'object' || Array.isArray(value.used) ||
    !Object.values(value.used).every(natural) || !value.cleared || typeof value.cleared !== 'object' || Array.isArray(value.cleared) ||
    !Object.values(value.cleared).every(ids => Array.isArray(ids) && ids.every(id => typeof id === 'string'))) throw new Error('材料副本存档无效');
  return { ...value, used: { ...value.used },
    cleared: Object.fromEntries(Object.entries(value.cleared).map(([key, ids]) => [key, [...new Set(ids)]])) };
}
