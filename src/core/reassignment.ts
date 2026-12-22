import config from '../../config/reassignment.json';
import { BASE_AWAKENING, MAX_AWAKENING, awakeningRank } from './awakening';
import { heroLevelCap } from './hero-level';
import { MAX_SKILL_LEVEL, skillLevelOf } from './skills';
import { BASE_STAR, MAX_STAR, starOf } from './stars';
import type { OwnedHero, SaveData } from './types';

export const REASSIGNMENT = config;
function advancement(h: OwnedHero) {
  return { level: h.level, star: starOf(h), awakening: awakeningRank(h), skillLevel: skillLevelOf(h), equip: structuredClone(h.equip) };
}
const within = (x: number, min: number, max: number) => Number.isSafeInteger(x) && x >= min && x <= max;
export function previewReassignment(save: SaveData, fromId: string, toId: string) {
  if (fromId === toId || !Object.hasOwn(save.heroes, fromId) || !Object.hasOwn(save.heroes, toId)) return null;
  const a = save.heroes[fromId], b = save.heroes[toId];
  const valid = (h: OwnedHero) => within(h.level, config.minimumLevel, heroLevelCap(save))
    && within(starOf(h), BASE_STAR, MAX_STAR) && within(awakeningRank(h), BASE_AWAKENING, MAX_AWAKENING)
    && within(skillLevelOf(h), 1, MAX_SKILL_LEVEL);
  if (!valid(a) || !valid(b)) return null;
  const before = { from: advancement(a), to: advancement(b) };
  return { fromId, toId, before, retainedAffinityXp: { from: a.affinityXp ?? 0, to: b.affinityXp ?? 0 }, retainedTalents: { from: a.talent ?? null, to: b.talent ?? null }, after: { from: before.to, to: before.from } };
}

/** Both sides exchange the same investment bundle. No coins, shards, or loot are minted.
 *  Owned shards, identity, affinity, talents and independent artifacts are never transferred. */
export function reassignHero(save: SaveData, fromId: string, toId: string) {
  const preview = previewReassignment(save, fromId, toId);
  if (!preview) return null;
  const next: SaveData = structuredClone(save);
  Object.assign(next.heroes[fromId], structuredClone(preview.after.from));
  Object.assign(next.heroes[toId], structuredClone(preview.after.to));
  next.formation = next.formation.map((id) => id === fromId ? toId : id === toId ? fromId : id);
  return { save: next, preview };
}
