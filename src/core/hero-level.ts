import { BALANCE, STAGES } from './data';
import type { SaveData } from './types';

export const BASE_HERO_LEVEL_CAP = BALANCE.maxLevel;
export const HERO_LEVEL_TIERS = BALANCE.heroLevelTiers;
export const MAX_HERO_LEVEL = HERO_LEVEL_TIERS.at(-1)!.cap;
type Progress = Pick<SaveData, 'clearedStages' | 'heroes'>;

/** Whole consecutive chapters, not a single imported boss-stage flag. */
export function heroLevelCap(save: Progress): number {
  const cleared = new Set(save.clearedStages);
  let cap = BASE_HERO_LEVEL_CAP;
  for (const tier of HERO_LEVEL_TIERS) {
    if (!STAGES.filter(s => s.chapter <= tier.unlockChapter).every(s => cleared.has(s.id))) break;
    if (tier.unlockHeroLevel !== undefined && !Object.values(save.heroes).some(h =>
      h.level >= tier.unlockHeroLevel! && (h.awakening ?? 0) >= (tier.unlockAwakening ?? 0))) break;
    cap = tier.cap;
  }
  return cap;
}

export function heroLevelUnlock(save: Progress) {
  const cap = heroLevelCap(save);
  const next = HERO_LEVEL_TIERS.find(t => t.cap > cap);
  return { cap, maximum: MAX_HERO_LEVEL, next: next ? {
    cap: next.cap, chapter: next.unlockChapter, growthScale: next.growthScale, costScale: next.costScale,
    heroLevel: next.unlockHeroLevel ?? null, awakening: next.unlockAwakening ?? null,
  } : null };
}

/** Shared stat curve for hero units on both sides, including fractional configured enemy levels.
 *  True player levels are capped separately; authored foes beyond 50 retain the last slope. */
export function levelGrowthSteps(level: number): number {
  let from = BASE_HERO_LEVEL_CAP;
  let steps = Math.min(level, from) - 1;
  for (const tier of HERO_LEVEL_TIERS) {
    steps += Math.max(0, Math.min(level, tier.cap) - from) * tier.growthScale;
    from = tier.cap;
  }
  return steps + Math.max(0, level - from) * HERO_LEVEL_TIERS.at(-1)!.growthScale;
}

/** The level-up fee is quoted on the source level, e.g. 30->31 uses the second segment. */
export function levelCostScale(level: number): number {
  if (level < BASE_HERO_LEVEL_CAP) return 1;
  return HERO_LEVEL_TIERS.find(t => level < t.cap)?.costScale ?? HERO_LEVEL_TIERS.at(-1)!.costScale;
}
