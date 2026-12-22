import config from '../../config/identity.json';
import arena from '../../config/arena.json';
import { COIN_COLLECTION, ownsCoinCollection } from './coin-collection';
import { affinityLevel } from './affinity';
import { HEROES } from './data';
import type { SaveData } from './types';

export interface IdentitySelection { titleId: string | null; frameId: string | null }
export type IdentityKind = 'title' | 'frame';
type NumericMetric = 'tower' | 'collection' | 'affinity' | 'awakening' | 'ingots' | 'arenaWins' | 'recharge';
interface IdentityDef {
  id: string; name: string; color?: string; legacy?: string; condition: string;
  tier: 'early' | 'mid' | 'late' | 'archive';
}
type Definition = IdentityDef & (
  { metric: NumericMetric; target: number } | { metric: 'stage'; target: string } | { metric: 'arenaRank'; target: string } | { metric: 'coinCollection'; target: string }
);
export type IdentityEntry = Definition & { current: number; required: number; unlocked: boolean; selected: boolean };

const titles = config.titles as readonly Definition[];
const frames = config.frames as readonly Definition[];
const list = (kind: IdentityKind) => kind === 'title' ? titles : frames;
const rankFloor = (id: string) => arena.ranks.find(rank => rank.id === id)?.minPoints ?? Infinity;
const key = (kind: IdentityKind) => kind === 'title' ? 'titleId' : 'frameId';
const count = (raw: unknown): number => typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
export const emptyIdentity = (): IdentitySelection => ({ titleId: null, frameId: null });

function metrics(save: SaveData) {
  const owned = HEROES.flatMap(h => Object.hasOwn(save.heroes, h.id) && save.heroes[h.id] ? [save.heroes[h.id]] : []);
  return {
    stage: new Set(save.clearedStages),
    arenaRank: Math.max(count(save.arena.points), count(save.arenaSeason?.previous?.points)),
    tower: count(save.towerCleared),
    collection: owned.length,
    affinity: owned.reduce((max, h) => Math.max(max, affinityLevel(h.affinityXp)), 0),
    awakening: owned.reduce((max, h) => Math.max(max, count(h.awakening)), 0),
    ingots: count(save.spending.total),
    arenaWins: count(save.arena.wins),
    recharge: count(save.shop?.totalSpent),
  };
}

function entries(save: SaveData, kind: IdentityKind, values: ReturnType<typeof metrics>): IdentityEntry[] {
  const legacy = kind === 'title' ? save.shop?.titles : save.shop?.frames;
  const existing = list(kind).map(def => {
    const [current, required] = def.metric === 'stage' ? [Number(values.stage.has(def.target)), 1]
      : def.metric === 'arenaRank' ? [values.arenaRank, rankFloor(def.target)]
      : def.metric === 'coinCollection' ? [0,1]
      : [values[def.metric], def.target];
    const unlocked = current >= required || Boolean(def.legacy && legacy?.includes(def.legacy));
    return { ...def, current, required, unlocked, selected: unlocked && save.identity?.[key(kind)] === def.id };
  });
  const purchased: IdentityEntry[] = COIN_COLLECTION.filter(def=>def.kind===kind&&ownsCoinCollection(save,def))
    .map(def=>({id:def.id,name:def.name,...('color' in def?{color:def.color}:{}),
      condition:'江湖雅藏 · 铜钱收藏',tier:'late',metric:'coinCollection',target:def.id,current:1,required:1,
      unlocked:true,selected:save.identity?.[key(kind)]===def.id}));
  return [...existing,...purchased];
}

export function identityStatus(save: SaveData) {
  const values = metrics(save);
  const titles = entries(save, 'title', values);
  const frames = entries(save, 'frame', values);
  return { titles, frames, title: titles.find(e => e.selected) ?? null, frame: frames.find(e => e.selected) ?? null };
}

export function restoreIdentity(save: SaveData, raw: unknown, fromLegacy = false): IdentitySelection {
  const original = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Partial<IdentitySelection> : {};
  const values = metrics(save);
  const allowed = (kind: IdentityKind) => {
    const defs = entries(save, kind, values);
    if (fromLegacy) {
      const previous = kind === 'title' ? save.shop?.equippedTitle : save.shop?.equippedFrame;
      return previous ? defs.find(e => e.legacy === previous && e.unlocked)?.id ?? null : null;
    }
    const found = defs.find(e => e.id === original[key(kind)]);
    // Arena eligibility can expire. Remember this valid cosmetic choice, but do not display it while locked.
    return found && (found.unlocked || found.metric === 'arenaRank') ? found.id : null;
  };
  return { titleId: allowed('title'), frameId: allowed('frame') };
}

export type IdentityResult = { ok: true; save: SaveData; changed: boolean }
  | { ok: false; reason: 'unknown_kind' | 'unknown_id' | 'locked' };

/** Set null to clear only the selected kind. No new rewards or progression writes. */
export function setIdentity(save: SaveData, kind: IdentityKind, id: string | null): IdentityResult {
  if (kind !== 'title' && kind !== 'frame') return { ok: false, reason: 'unknown_kind' };
  if (id !== null) {
    const entry = entries(save, kind, metrics(save)).find(e => e.id === id);
    if (!entry) return { ok: false, reason: 'unknown_id' };
    if (!entry.unlocked) return { ok: false, reason: 'locked' };
  }
  const previous = save.identity ?? emptyIdentity();
  if (previous[key(kind)] === id) return { ok: true, save, changed: false };
  return { ok: true, save: { ...save, identity: { ...previous, [key(kind)]: id } }, changed: true };
}
