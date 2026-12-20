import { findGear, slotDef, type GearTarget, type StatKey } from './equipment';
import { REFINEMENT, refineRatio, refineValues, type RefineAffix } from './refinement-data';
import { pick, type Rng } from './rng';
import type { SaveData } from './types';

export { REFINEMENT, refineRatio };
type Reason = 'no_piece' | 'locked' | 'not_unlocked' | 'pending' | 'insufficient_materials' |
  'insufficient_coins' | 'choose_stat' | 'stale';

export function refinementStatus(save: SaveData, target: GearTarget) {
  const found = findGear(save, target);
  const r = found?.piece.refinement;
  const availableStats = found ? (REFINEMENT.stats as StatKey[]).filter(s => s !== slotDef(found.slot).stat) : [];
  const reason: Reason | null = !found ? 'no_piece' : found.piece.locked ? 'locked'
    : r?.pending ? 'pending' : !save.clearedStages.includes(REFINEMENT.unlockStage) ? 'not_unlocked'
    : save.expedition.materials < REFINEMENT.cost.artifactMaterials ? 'insufficient_materials'
    : save.coins < REFINEMENT.cost.coins ? 'insufficient_coins' : null;
  return {
    reason, availableStats, unlockStage: REFINEMENT.unlockStage, cost: { ...REFINEMENT.cost },
    capBp: found ? REFINEMENT.capsBp[found.piece.quality] : 0,
    untilGuarantee: REFINEMENT.pityAt - (r?.rollsTowardGuarantee ?? 0),
    old: r?.affix ? { ...r.affix } : null,
    pending: r?.pending ? { ...r.pending, affix: { ...r.pending.affix } } : null,
  };
}

type Outcome = { ok: true; status: ReturnType<typeof refinementStatus> } | { ok: false; reason: Reason };

/** Pay exactly once and persist the candidate before presenting the decision. */
export function startRefinement(save: SaveData, target: GearTarget, rng: Rng, preferredStat?: StatKey): Outcome {
  const view = refinementStatus(save, target);
  if (view.reason) return { ok: false, reason: view.reason };
  const { piece } = findGear(save, target)!;
  const guaranteed = view.untilGuarantee === 1;
  if (guaranteed && (!preferredStat || !view.availableStats.includes(preferredStat))) return { ok: false, reason: 'choose_stat' };
  const id = save.equipment.nextRefineId ?? 1;
  if (!Number.isSafeInteger(id + 1)) return { ok: false, reason: 'stale' };
  const affix: RefineAffix = guaranteed ? { stat: preferredStat!, bp: view.capBp }
    : { stat: pick(rng, view.availableStats), bp: pick(rng, refineValues(piece.quality)) };
  save.coins -= REFINEMENT.cost.coins;
  save.expedition = { ...save.expedition, materials: save.expedition.materials - REFINEMENT.cost.artifactMaterials };
  save.equipment.nextRefineId = id + 1;
  piece.refinement = {
    ...piece.refinement, rollsTowardGuarantee: Math.min(REFINEMENT.pityAt - 1, (piece.refinement?.rollsTowardGuarantee ?? 0) + 1),
    pending: { id, affix, guaranteed },
  };
  return { ok: true, status: refinementStatus(save, target) };
}

/** Accept or discard one exact pending candidate; choosing never charges again. */
export function settleRefinement(save: SaveData, target: GearTarget, candidateId: number, choice: 'keep' | 'adopt'): Outcome {
  const found = findGear(save, target);
  if (!found) return { ok: false, reason: 'no_piece' };
  if (found.piece.locked) return { ok: false, reason: 'locked' };
  const r = found.piece.refinement;
  if (!r?.pending || r.pending.id !== candidateId || (choice !== 'keep' && choice !== 'adopt')) return { ok: false, reason: 'stale' };
  const affix = choice === 'adopt' ? r.pending.affix : r.affix;
  // Only consuming the guaranteed choice resets the counter. Keeping the old entry never wastes a guarantee.
  found.piece.refinement = { rollsTowardGuarantee: r.pending.guaranteed && choice === 'adopt' ? 0 : r.rollsTowardGuarantee, ...(affix ? { affix } : {}) };
  return { ok: true, status: refinementStatus(save, target) };
}
