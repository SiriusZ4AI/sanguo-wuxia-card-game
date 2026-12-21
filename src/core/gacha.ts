import { commitIngotSpend } from './spending';
import { GACHA, HEROES } from './data';
import { pick, type Rng } from './rng';
import type { HeroDef, Rarity, SaveData } from './types';
import { currentUpPool, pickWeeklySsr, UP_POOL } from './up-pool';

export interface PullResult {
  hero: HeroDef;
  isNew: boolean;
  shardsGained: number;
  viaPity: boolean;
  isUpHit: boolean;
}

/** Countdown bounds; SR means SR or higher, not a guaranteed SR card specifically. */
export function mainPityStatus(save: Pick<SaveData, 'gacha'>) {
  const remaining = (limit: number, streak: number) =>
    Math.max(1, limit - (Number.isSafeInteger(streak) ? Math.max(0, streak) : 0));
  return {
    ssr: { limit: GACHA.ssrPity, remaining: remaining(GACHA.ssrPity, save.gacha.sinceSSR) },
    srOrHigher: { limit: GACHA.srPity, remaining: remaining(GACHA.srPity, save.gacha.sinceSR) },
  };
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

/** 主池底层抽取，不扣款；正式玩家操作走 recruit，免费低阶池不调用。 */
export function pull(save: SaveData, count: number, rng: Rng, now = Date.now()): PullResult[] {
  const results: PullResult[] = [];
  const { index } = currentUpPool(now);
  for (let i = 0; i < count; i++) {
    const { rarity, viaPity } = rollRarity(save, rng);
    const { hero, isUpHit } = rarity === 'SSR'
      ? pickWeeklySsr(index, rng())
      : { hero: pick(rng, HEROES.filter((h) => h.rarity === rarity)), isUpHit: false };
    save.gachaHistory.push({ at: now, heroId: hero.id, rarity, isUpHit });
    save.gacha.totalPulls++;
    save.gacha.sinceSSR = rarity === 'SSR' ? 0 : save.gacha.sinceSSR + 1;
    save.gacha.sinceSR = rarity === 'R' ? save.gacha.sinceSR + 1 : 0;
    const owned = save.heroes[hero.id];
    if (owned) {
      const shards = GACHA.duplicateShards[rarity];
      owned.shards += shards;
      results.push({ hero, isNew: false, shardsGained: shards, viaPity, isUpHit });
    } else {
      save.heroes[hero.id] = { id: hero.id, level: 1, shards: 0 };
      results.push({ hero, isNew: true, shardsGained: 0, viaPity, isUpHit });
    }
  }
  const excess = save.gachaHistory.length - UP_POOL.historyLimit;
  if (excess > 0) save.gachaHistory.splice(0, excess);
  return results;
}

/** Player-facing single or ten pull. Tickets cover the whole action or ingots pay the whole action. */
export function recruit(save: SaveData, count: number, rng: Rng, now = Date.now()) {
  if ((count !== 1 && count !== 10) || !Number.isFinite(+new Date(now))) return { ok: false, reason: 'invalid_count' } as const;
  const withTickets = Number.isSafeInteger(save.tickets) && save.tickets >= count;
  const cost = withTickets ? 0 : (count === 10 ? GACHA.tenCost : GACHA.singleCost);
  if (!withTickets && (!Number.isSafeInteger(save.ingots) || save.ingots < cost)) return { ok: false, reason: 'balance' } as const;
  // Scope the draft to the three structures raw pull can mutate; a failed draw commits nothing.
  const next = { ...save, gacha: { ...save.gacha }, gachaHistory: [...save.gachaHistory],
    heroes: Object.fromEntries(Object.entries(save.heroes).map(([id, hero]) => [id, { ...hero }])) };
  const pulls = pull(next, count, rng, now);
  if (withTickets) next.tickets -= count;
  else commitIngotSpend(next, cost);
  Object.assign(save, next);
  return { ok: true, pulls, ingotsPaid: cost, ticketsPaid: withTickets ? count : 0 } as const;
}
