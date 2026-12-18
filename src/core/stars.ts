import config from '../../config/star.json';
import type { OwnedHero } from './types';

export const BASE_STAR = config.baseStar;
export const MAX_STAR = BASE_STAR + config.shardCosts.length;
export const STAR_GROWTH = config.perStar;

export function starOf(hero: Pick<OwnedHero, 'id' | 'star'>): number {
  return hero.star ?? BASE_STAR;
}

export function nextStarCost(hero: Pick<OwnedHero, 'id' | 'star'>): number | null {
  return config.shardCosts[starOf(hero) - BASE_STAR] ?? null;
}

export type StarUpResult =
  | { ok: true; hero: OwnedHero; spent: number }
  | { ok: false; reason: 'max_star' | 'insufficient_shards'; required?: number };

/** 不修改调用方存档；UI 成功后再把结果写回。 */
export function starUp(hero: OwnedHero): StarUpResult {
  const cost = nextStarCost(hero);
  if (cost === null) return { ok: false, reason: 'max_star' };
  if (hero.shards < cost) return { ok: false, reason: 'insufficient_shards', required: cost };
  return { ok: true, hero: { ...hero, star: starOf(hero) + 1, shards: hero.shards - cost }, spent: cost };
}
