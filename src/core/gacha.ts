import { GACHA, HEROES } from './data';
import { pick, type Rng } from './rng';
import type { HeroDef, Rarity, SaveData } from './types';

export interface PullResult {
  hero: HeroDef;
  isNew: boolean;
  shardsGained: number;
  viaPity: boolean;
}

function rollRarity(save: SaveData, rng: Rng): { rarity: Rarity; viaPity: boolean } {
  if (save.gacha.sinceSSR + 1 >= GACHA.ssrPity) return { rarity: 'SSR', viaPity: true };
  if (save.gacha.sinceSR + 1 >= GACHA.srPity) {
    // SR 保底仍有机会出 SSR
    return rng() < GACHA.rates.SSR / (GACHA.rates.SSR + GACHA.rates.SR)
      ? { rarity: 'SSR', viaPity: true }
      : { rarity: 'SR', viaPity: true };
  }
  const r = rng();
  if (r < GACHA.rates.SSR) return { rarity: 'SSR', viaPity: false };
  if (r < GACHA.rates.SSR + GACHA.rates.SR) return { rarity: 'SR', viaPity: false };
  return { rarity: 'R', viaPity: false };
}

/** 抽 count 次。调用方负责扣元宝；本函数直接改 save 的武将与保底计数。 */
export function pull(save: SaveData, count: number, rng: Rng): PullResult[] {
  const results: PullResult[] = [];
  for (let i = 0; i < count; i++) {
    const { rarity, viaPity } = rollRarity(save, rng);
    const pool = HEROES.filter((h) => h.rarity === rarity);
    const hero = pick(rng, pool);
    save.gacha.totalPulls++;
    save.gacha.sinceSSR = rarity === 'SSR' ? 0 : save.gacha.sinceSSR + 1;
    save.gacha.sinceSR = rarity === 'R' ? save.gacha.sinceSR + 1 : 0;
    const owned = save.heroes[hero.id];
    if (owned) {
      const shards = GACHA.duplicateShards[rarity];
      owned.shards += shards;
      results.push({ hero, isNew: false, shardsGained: shards, viaPity });
    } else {
      save.heroes[hero.id] = { id: hero.id, level: 1, shards: 0 };
      results.push({ hero, isNew: true, shardsGained: 0, viaPity });
    }
  }
  return results;
}
