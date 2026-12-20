import idleJson from '../../config/idle.json';
import towerJson from '../../config/tower.json';
import { mulberry32 } from './rng';
import type { SaveData } from './types';

export const IDLE = idleJson;
export const TOWER = towerJson;

export function highestClearedChapter(save: SaveData): number {
  let chapter = 0;
  for (const id of save.clearedStages) {
    const [c, s] = id.split('-').map(Number);
    if (s === 8) chapter = Math.max(chapter, c);
  }
  return chapter;
}

export interface IdleAccrual { coins: number; ingots: number; shards: number; hours: number; tierChapter: number }

export function idleAccrual(save: SaveData, now = Date.now()): IdleAccrual {
  const chapter = highestClearedChapter(save);
  const tier = [...IDLE.tiers].reverse().find((t) => chapter >= t.minClearedChapter) ?? IDLE.tiers[0];
  const last = save.idle?.lastClaimAt ?? save.createdAt;
  const hours = Math.min(IDLE.maxOfflineHours, Math.max(0, (now - last) / 3_600_000));
  return {
    coins: Math.floor(tier.perHour.coins * hours),
    ingots: Math.floor(tier.perHour.ingots * hours),
    shards: tier.perHour.shards * hours,
    hours,
    tierChapter: tier.minClearedChapter,
  };
}

/** 领取挂机收益；碎片小数存入碎片银行，攒满 1 个随机发给一名已拥有武将。 */
export function claimIdle(save: SaveData, now = Date.now(), rng: () => number = mulberry32((now % 2147483647) ^ 0x9e3779b9)): IdleAccrual & { shardHero?: string } {
  const accrual = idleAccrual(save, now);
  save.idle = save.idle ?? { lastClaimAt: save.createdAt, shardBank: 0 };
  save.idle.lastClaimAt = now;
  save.coins += accrual.coins;
  save.ingots += accrual.ingots;
  save.idle.shardBank += accrual.shards;
  let shardHero: string | undefined;
  const owned = Object.values(save.heroes);
  while (save.idle.shardBank >= 1 && owned.length) {
    save.idle.shardBank -= 1;
    const hero = owned[Math.floor(rng() * owned.length)];
    hero.shards += 1;
    shardHero = hero.id;
  }
  return { ...accrual, shardHero };
}
