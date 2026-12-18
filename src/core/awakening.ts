import config from '../../config/awakening.json';
import type { OwnedHero } from './types';
import type { Stats } from './progression';

export const BASE_AWAKENING = config.baseRank;
export const MAX_AWAKENING = config.baseRank + config.ranks.length;
export function awakeningRank(hero: OwnedHero): number {
  return hero.awakening ?? BASE_AWAKENING;
}

export function nextAwakeningCost(hero: OwnedHero): { coins: number; shards: number } | null {
  const row = config.ranks[awakeningRank(hero) - BASE_AWAKENING];
  return row ? { coins: row.coins, shards: row.shards } : null;
}

export type AwakenResult =
  | { ok: true; hero: OwnedHero; coins: number; spent: { coins: number; shards: number } }
  | { ok: false; reason: 'max_rank' | 'insufficient_shards' | 'insufficient_coins' };

export function awaken(hero: OwnedHero, coins: number): AwakenResult {
  const cost = nextAwakeningCost(hero);
  if (!cost) return { ok: false, reason: 'max_rank' };
  if (!Number.isFinite(hero.shards) || hero.shards < cost.shards) return { ok: false, reason: 'insufficient_shards' };
  if (!Number.isFinite(coins) || coins < cost.coins) return { ok: false, reason: 'insufficient_coins' };
  return { ok: true, hero: { ...hero, awakening: awakeningRank(hero) + 1, shards: hero.shards - cost.shards }, coins: coins - cost.coins, spent: cost };
}

export function awakeningBonuses(hero: OwnedHero): { stats: Record<keyof Stats, number>; skill: number } {
  const row = config.ranks[awakeningRank(hero) - BASE_AWAKENING - 1];
  const rate = row?.statBonus ?? 0;
  return { stats: { atk: rate, hp: rate, def: rate, speed: rate }, skill: row?.skillBonus ?? 0 };
}
