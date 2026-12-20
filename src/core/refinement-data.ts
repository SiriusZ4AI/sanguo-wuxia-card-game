import config from '../../config/refinement.json';
import type { QualityId, StatKey } from './equipment';

export const REFINEMENT = config;
export interface RefineAffix { readonly stat: StatKey; readonly bp: number }
export interface Refinement {
  readonly rollsTowardGuarantee: number;
  readonly affix?: RefineAffix;
  readonly pending?: { readonly id: number; readonly affix: RefineAffix; readonly guaranteed: boolean };
}
export function refineValues(quality: QualityId): number[] {
  return config.gradeMultipliers.map(f => Math.round(config.capsBp[quality] * f));
}
export function refineRatio(affix: RefineAffix): number {
  return affix.bp / 10000 * (affix.stat === 'speed' ? config.speedScale : 1);
}
export function restoreRefinement(value: unknown, quality: QualityId, primary: string): Refinement | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const raw = value as Partial<Refinement>;
  const valid = (a: RefineAffix | undefined) => a && config.stats.includes(a.stat) && a.stat !== primary && refineValues(quality).includes(a.bp);
  const rollsTowardGuarantee = Number.isSafeInteger(raw.rollsTowardGuarantee) ? Math.max(0, Math.min(config.pityAt - 1, raw.rollsTowardGuarantee!)) : 0;
  const affix = valid(raw.affix) ? { stat: raw.affix!.stat, bp: raw.affix!.bp } : undefined;
  const p = raw.pending;
  const pending = p && Number.isSafeInteger(p.id) && p.id > 0 && p.id < Number.MAX_SAFE_INTEGER && valid(p.affix) &&
    typeof p.guaranteed === 'boolean' && (!p.guaranteed || (rollsTowardGuarantee === config.pityAt - 1 && p.affix.bp === config.capsBp[quality]))
    ? { id: p.id, affix: { stat: p.affix.stat, bp: p.affix.bp }, guaranteed: p.guaranteed } : undefined;
  return rollsTowardGuarantee || affix || pending ? { rollsTowardGuarantee, ...(affix ? { affix } : {}), ...(pending ? { pending } : {}) } : undefined;
}
