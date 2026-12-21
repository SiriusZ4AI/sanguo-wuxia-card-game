import { collectionBonus } from './collection';
import { HERO_BY_ID, heroDef } from './data';
import { powerOf } from './progression';
import type { SaveData } from './types';

const SLOT_COUNT = 5;
type Formation = readonly (string | null)[];
export type RecruitPlacementReason =
  'invalid_slot' | 'not_owned' | 'already_deployed' | 'invalid_formation' | 'stale_preview';

interface FormationSummary {
  readonly formation: Formation;
  readonly power: number;
  readonly healers: readonly string[];
}

export interface RecruitPlacement {
  readonly heroId: string;
  readonly slot: number;
  readonly row: 'front' | 'back';
  readonly replacedId: string | null;
  readonly before: FormationSummary;
  readonly after: FormationSummary;
  readonly losesHealing: boolean;
}

type Rejected = { ok: false; reason: RecruitPlacementReason };
const reject = (reason: RecruitPlacementReason): Rejected => ({ ok: false, reason });
const owns = (save: SaveData, id: string) => HERO_BY_ID.has(id) && Object.hasOwn(save.heroes, id);
const same = <T>(a: readonly T[], b: readonly T[]) => a.length === b.length && a.every((id, i) => id === b[i]);

/** Preview exactly one slot. No saved formation, roster, item or wallet is written. */
export function previewRecruitPlacement(save: SaveData, heroId: string, slot: number): Rejected | { ok: true; quote: RecruitPlacement } {
  if (!Number.isInteger(slot) || slot < 0 || slot >= SLOT_COUNT) return reject('invalid_slot');
  if (!owns(save, heroId)) return reject('not_owned');
  const before = Array.from(save.formation);
  const members = before.filter((id): id is string => id !== null);
  if (before.length !== SLOT_COUNT || new Set(members).size !== members.length ||
      members.some((id) => typeof id !== 'string' || !owns(save, id))) return reject('invalid_formation');
  if (before.includes(heroId)) return reject('already_deployed');
  const after = before.map((id, index) => index === slot ? heroId : id);
  const bonus = collectionBonus(save);
  const summarize = (formation: Formation): FormationSummary => {
    const ids = formation.filter((id): id is string => id !== null);
    return {
      formation,
      power: ids.reduce((sum, id) => sum + powerOf(save.heroes[id]!, save.artifacts, bonus), 0),
      healers: ids.filter((id) => heroDef(id).skill.kind === 'heal'),
    };
  };
  const previous = summarize(before);
  const proposed = summarize(after);
  return { ok: true, quote: { heroId, slot, row: slot < 2 ? 'front' : 'back',
    replacedId: before[slot]!, before: previous, after: proposed,
    losesHealing: previous.healers.length > 0 && proposed.healers.length === 0 } };
}

/** Confirm against the latest save. A success returns a fresh save with only the active slots changed. */
export function confirmRecruitPlacement(save: SaveData, quote: RecruitPlacement): Rejected | { ok: true; save: SaveData } {
  if (!same(quote.before.formation, save.formation)) return reject('stale_preview');
  const checked = previewRecruitPlacement(save, quote.heroId, quote.slot);
  if (!checked.ok) return checked;
  const fresh = checked.quote;
  if (quote.before.power !== fresh.before.power || quote.after.power !== fresh.after.power ||
      !same(quote.before.healers, fresh.before.healers) || !same(quote.after.healers, fresh.after.healers) ||
      !same(quote.after.formation, fresh.after.formation)) return reject('stale_preview');
  return { ok: true, save: { ...save, formation: [...fresh.after.formation] } };
}
