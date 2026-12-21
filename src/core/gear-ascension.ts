import { findGear, pieceBonus, type GearTarget } from './equipment';
import { ascensionTiers, GEAR_ASCENSION, restoreGearTier } from './gear-ascension-data';
import type { SaveData } from './types';

export { GEAR_ASCENSION };
export type GearAscensionReason = 'locked_stage' | 'no_piece' | 'quality' | 'locked' | 'pending' | 'max_tier' | 'materials';
export interface GearAscensionStatus {
  reason: GearAscensionReason | null;
  tier: number;
  nextTier: number | null;
  required: number;
  eligibleUids: string[];
  currentBonus: number;
  nextBonus: number | null;
  quote: string | null;
}

export function gearAscensionStatus(save: SaveData, target: GearTarget): GearAscensionStatus {
  const found = findGear(save, target);
  if (!found) return { reason: 'no_piece', tier: 0, nextTier: null, required: 0, eligibleUids: [], currentBonus: 0, nextBonus: null, quote: null };
  const { piece, slot } = found;
  const tiers = ascensionTiers(piece.quality);
  const tier = restoreGearTier(piece.ascensionTier, piece.quality) ?? 0;
  const next = tiers[tier];
  const eligibleUids = next ? (save.equipment?.bag ?? []).filter(item =>
    item.uid !== ('uid' in target ? target.uid : undefined) &&
    item.quality === piece.quality && item.level === 0 && !item.locked &&
    !item.refinement && !item.ascensionTier
  ).map(item => item.uid) : [];
  const reason = !save.clearedStages.includes(GEAR_ASCENSION.unlockStage) ? 'locked_stage'
    : !tiers.length ? 'quality' : piece.locked ? 'locked' : piece.refinement?.pending ? 'pending'
    : !next ? 'max_tier' : eligibleUids.length < next.materials ? 'materials' : null;
  // Includes target location and all persistent gear properties. No randomly generated or secret data.
  const quote = reason ? null : JSON.stringify(['uid' in target ? ['bag', target.uid] : ['worn', target.heroId, slot],
    slot, piece.quality, piece.setId, piece.nameIdx, piece.level, tier, piece.refinement ?? null]);
  return { reason, tier, nextTier: next ? tier + 1 : null, required: next?.materials ?? 0, eligibleUids,
    currentBonus: pieceBonus(slot, piece), nextBonus: next ? pieceBonus(slot, { ...piece, ascensionTier: tier + 1 }) : null, quote };
}

export type GearAscensionResult = { ok: true; save: SaveData; consumedUids: string[]; status: GearAscensionStatus }
  | { ok: false; reason: GearAscensionReason | 'stale' | 'invalid_materials'; status: GearAscensionStatus };

/** Transaction: the caller adopts the new save only on success and persists it once. */
export function ascendGear(save: SaveData, target: GearTarget, quote: string, materialUids: readonly string[]): GearAscensionResult {
  const status = gearAscensionStatus(save, target);
  if (status.reason) return { ok: false, reason: status.reason, status };
  if (!status.quote || status.quote !== quote) return { ok: false, reason: 'stale', status };
  const selected = new Set(materialUids);
  if (materialUids.length !== status.required || selected.size !== status.required ||
      materialUids.some(uid => !status.eligibleUids.includes(uid) || save.equipment.bag.filter(i => i.uid === uid).length !== 1) ||
      ('uid' in target && save.equipment.bag.filter(i => i.uid === target.uid).length !== 1)) {
    return { ok: false, reason: 'invalid_materials', status };
  }
  const next = structuredClone(save);
  findGear(next, target)!.piece.ascensionTier = status.nextTier!;
  next.equipment.bag = next.equipment.bag.filter(item => !selected.has(item.uid));
  return { ok: true, save: next, consumedUids: [...selected], status: gearAscensionStatus(next, target) };
}
