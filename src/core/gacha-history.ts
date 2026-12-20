import { HERO_BY_ID } from './data';
import type { Rarity, SaveData } from './types';
import { UP_POOL } from './up-pool';

export interface GachaHistoryEntry {
  at: number;
  heroId: string;
  rarity: Rarity;
  isUpHit: boolean;
}

export function restoreGachaHistory(raw: unknown): GachaHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const history: GachaHistoryEntry[] = [];
  for (const item of raw.slice(-UP_POOL.historyLimit)) {
    if (!item || typeof item !== 'object') continue;
    const { at, heroId, rarity, isUpHit } = item as Partial<GachaHistoryEntry>;
    if (typeof at !== 'number' || !Number.isSafeInteger(at) || at < 0 || typeof heroId !== 'string'
      || (rarity !== 'R' && rarity !== 'SR' && rarity !== 'SSR') || HERO_BY_ID.get(heroId)?.rarity !== rarity
      || typeof isUpHit !== 'boolean' || (isUpHit && rarity !== 'SSR')) continue;
    history.push({ at, heroId, rarity, isUpHit });
  }
  return history;
}

/** 最新抽在前，同一次多连按实际结算顺序倒序；不返回存档内的可变对象。 */
export function gachaHistory(save: SaveData): GachaHistoryEntry[] {
  return save.gachaHistory.map((entry) => ({ ...entry })).reverse();
}
