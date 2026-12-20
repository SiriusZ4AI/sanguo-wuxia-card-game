import { ARTIFACT } from './artifact';
import { rollDrop } from './equipment';
import type { Rng } from './rng';
import type { SaveData } from './types';

export function awardStageLoot(save: SaveData, chapter: number, first: boolean, rng: Rng) {
  const drop = rollDrop(save, rng, 'stage', chapter);
  const aShards = (first ? ARTIFACT.drops.stageFirstClear : 0) + (rng() < ARTIFACT.drops.stageChance ? ARTIFACT.drops.stageAmount : 0);
  save.artifactShards = (save.artifactShards ?? 0) + aShards;
  return { aShards, drop };
}
