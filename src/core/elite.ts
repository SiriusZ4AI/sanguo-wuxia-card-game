import config from '../../config/tower.json';
import { ARTIFACT } from './artifact';
import { STAGES } from './data';
import { rollDrop } from './equipment';
import type { Rng } from './rng';
import type { SaveData } from './types';

export const ELITE_STAGES = config.eliteStages;
export function eliteUnlocked(save: Pick<SaveData, 'clearedStages'>, eliteId: string): boolean {
  const row = ELITE_STAGES.find(e => e.id === eliteId);
  if (!row) return false;
  // Legacy progress stores individual wins; require full cleared main chapters.
  const cleared = new Set(save.clearedStages);
  return STAGES.every(stage => stage.chapter > row.chapter || cleared.has(stage.id));
}

/** Called from the successful battle callback; repeat wins never duplicate first-clear rewards. */
export function awardEliteVictory(save: SaveData, eliteId: string, rng: Rng) {
  const row = ELITE_STAGES.find(e => e.id === eliteId);
  if (!row || !eliteUnlocked(save, eliteId)) return null;
  save.eliteCleared ??= [];
  const first = !save.eliteCleared.includes(eliteId);
  const coins = row.rewards.coins + (first ? row.firstClear.coins : 0);
  const ingots = row.rewards.ingots + (first ? row.firstClear.ingots : 0);
  const aShards = ARTIFACT.drops.eliteAmount + (first ? ARTIFACT.drops.eliteFirstClear : 0);
  save.coins += coins;
  save.ingots += ingots;
  save.artifactShards += aShards;
  if (first) save.eliteCleared.push(eliteId);
  const drop = rollDrop(save, rng, 'elite', row.chapter);
  return {first, coins, ingots, aShards, drop};
}
