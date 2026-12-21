import config from '../../config/free-recruit.json';
import { HEROES } from './data';
import { todayKey } from './day-key';
import { pick, type Rng } from './rng';
import type { HeroDef, SaveData } from './types';

export const FREE_RECRUIT = config;
const lowHeroes = HEROES.filter(h => h.rarity === 'R' || h.rarity === 'SR');
const byRarity = {
  R: lowHeroes.filter(h => h.rarity === 'R'),
  SR: lowHeroes.filter(h => h.rarity === 'SR'),
};

export function restoreFreeRecruitDate(value: unknown): string {
  if (value === '' || value === undefined) return '';
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      todayKey(+new Date(value + 'T12:00:00')) !== value) throw Error('免费招募日期无效');
  return value;
}

type Status = { date: string; available: boolean; reason: 'invalid_date' | 'locked' | 'clock' | 'claimed' | null };
export function freeRecruitStatus(save: Pick<SaveData, 'clearedStages' | 'freeRecruitDate'>, now = Date.now()): Status {
  const valid = Number.isFinite(+new Date(now));
  const date = valid ? todayKey(now) : '';
  const last = save.freeRecruitDate ?? '';
  const reason = !valid || !/^\d{4}-\d{2}-\d{2}$/.test(date) ? 'invalid_date'
    : !save.clearedStages.includes(config.unlockStage) ? 'locked'
    : last > date ? 'clock' : last === date ? 'claimed' : null;
  return { date, available: reason === null, reason };
}

export interface FreeRecruitResult {
  hero: HeroDef;
  kind: 'shards' | 'hero';
  isNew: boolean;
  shardsGained: number;
}

/** One independent free draw per local date. Never calls the paid-pool pull or accounting paths. */
export function claimFreeRecruit(save: SaveData, rng: Rng, now = Date.now()) {
  const status = freeRecruitStatus(save, now);
  if (status.reason) return { ok: false, reason: status.reason } as const;
  const roll = rng();
  const owned = lowHeroes.filter(h => Object.hasOwn(save.heroes, h.id));
  const direct = roll < config.rates.shards;
  const rarity = roll < config.rates.shards + config.rates.R ? 'R' : 'SR';
  const stash = direct && owned.length > 0;
  const hero = pick(rng, stash ? owned : byRarity[rarity]);
  const existing = save.heroes[hero.id];
  const shardsGained = stash ? config.directShards : existing ? config.duplicateShards[rarity] : 0;
  if (existing && !Number.isSafeInteger(existing.shards + shardsGained)) return { ok: false, reason: 'overflow' } as const;
  if (existing) existing.shards += shardsGained;
  else save.heroes[hero.id] = { id: hero.id, level: 1, shards: 0 };
  save.freeRecruitDate = status.date;
  const result: FreeRecruitResult = { hero, kind: stash ? 'shards' : 'hero', isNew: !existing, shardsGained };
  return { ok: true, result } as const;
}
