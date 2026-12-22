import { MAX_ARTIFACT_STAR } from './artifact';
import { artifactFocusGuide, type ArtifactFocus, type ArtifactFocusCandidate } from './artifact-focus';
import { REFINEMENT } from './refinement-data';
import type { SaveData } from './types';

type Warning = 'none' | 'larger_shortfall' | 'loses_coverage';

function gap(required: number, before: number, after: number | null) {
  const missingBefore = Math.max(0, required - before);
  const missingAfter = after === null ? null : Math.max(0, required - after);
  const warning: Warning = missingAfter === null || missingAfter <= missingBefore ? 'none'
    : missingBefore === 0 ? 'loses_coverage' : 'larger_shortfall';
  return { required, missingBefore, missingAfter, warning };
}

/** One advisory candidate, not a reservation of the shared wallet. Explicit (even stale)
 * session focus wins; otherwise prefer existing investment over starting another item.
 * Never redirect a hero with a max-star equipped item to a fresh generic/signature. */
function chooseTarget(save: SaveData, focus?: ArtifactFocus | null): ArtifactFocusCandidate | null {
  const guide = artifactFocusGuide(save, focus);
  if (focus) return guide.selection.status === 'active' && guide.selection.selected!.star < MAX_ARTIFACT_STAR
    ? guide.selection.selected : null;
  const priorities = { equipped: 0, owned_generic: 1, signature: 2, generic_fallback: 3, optional_generic: 4, occupied: 5 };
  const eligible = guide.members.flatMap(m => {
    const equipped = m.choices.find(c => c.equipped);
    // Existing equipped item, including its completed state, defines this hero's target.
    return equipped ? [equipped] : m.choices.filter(c => c.guidance !== 'optional_generic');
  }).filter(c => !c.occupied && c.star < MAX_ARTIFACT_STAR);
  eligible.sort((a,b) => priorities[a.guidance] - priorities[b.guidance]
    || Number(b.owned) - Number(a.owned) || b.star - a.star);
  return eligible[0] ?? null;
}

/** Quote N separately paid washes, not a batch transaction. No RNG, mutation, debit,
 * guarantee, locking or validation of a particular piece; original refinementStatus and
 * startRefinement remain authoritative. An unaffordable hypothetical has no after-balance. */
export function refinementReserveQuote(save: SaveData, attempts: number, focus?: ArtifactFocus | null) {
  const unit = REFINEMENT.cost;
  if (!Number.isSafeInteger(attempts) || attempts < 1
      || !Number.isSafeInteger(attempts * unit.artifactMaterials)
      || !Number.isSafeInteger(attempts * unit.coins)) {
    throw new RangeError('refinement attempts must be a positive safe integer with safe total costs');
  }
  const materials = save.expedition.materials, coins = save.coins;
  const cost = { artifactMaterials: unit.artifactMaterials * attempts, coins: unit.coins * attempts };
  const missing = { artifactMaterials: Math.max(0,cost.artifactMaterials-materials), coins: Math.max(0,cost.coins-coins) };
  const affordable = missing.artifactMaterials === 0 && missing.coins === 0;
  const after = affordable ? { artifactMaterials: materials-cost.artifactMaterials, coins: coins-cost.coins } : null;
  const candidate = chooseTarget(save, focus);
  // A not-yet-forged item must also pay forge: "next star" cannot imply a free prerequisite.
  const nextCost = candidate && (candidate.owned ? candidate.steps.star.cost : candidate.milestones.firstStar.cost);
  const target = candidate && nextCost ? {
    heroId: candidate.heroId, artifactId: candidate.artifactId, artifactName: candidate.artifactName,
    star: candidate.star, owned: candidate.owned,
    nextStar: { target: candidate.star+1, includesForge: !candidate.owned,
      ...gap(nextCost.materials,materials,after?.artifactMaterials??null) },
    threeStar: { target: 3, reached: candidate.milestones.threeStar.reached,
      ...gap(candidate.milestones.threeStar.cost.materials,materials,after?.artifactMaterials??null) },
  } : null;
  const warnings = [target?.nextStar.warning,target?.threeStar.warning];
  const warning: Warning = warnings.includes('loses_coverage') ? 'loses_coverage'
    : warnings.includes('larger_shortfall') ? 'larger_shortfall' : 'none';
  return { attempts, cost, affordable, missing, before:{artifactMaterials:materials,coins}, after, target, warning,
    targetSource: target ? focus ? 'session_focus' as const : 'main_advisory' as const : 'none' as const };
}
