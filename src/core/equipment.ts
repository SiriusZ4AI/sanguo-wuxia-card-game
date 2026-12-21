import config from '../../config/equipment.json';
import { gearTierRatio, restoreGearTier } from './gear-ascension-data';
import { pick, type Rng } from './rng';
import { refineRatio, restoreRefinement, type Refinement } from './refinement-data';
import type { OwnedHero, SaveData } from './types';

export const EQUIPMENT = config;
export type QualityId = 'green' | 'blue' | 'purple' | 'orange' | 'red';
export type StatKey = 'atk' | 'hp' | 'def' | 'speed';

/** 一件装备（穿在身上时挂在 hero.equip[slot]，在背包里多 uid+slot）。 */
export interface EquipPiece {
  level: number;
  quality: QualityId;
  setId: string;
  nameIdx: number;
  locked?: boolean;
  refinement?: Refinement;
  ascensionTier?: number;
}
export interface BagItem extends EquipPiece {
  uid: string;
  slot: string;
}
export interface EquipmentState {
  bag: BagItem[];
  nextUid: number;
  nextRefineId?: number;
}

export function newEquipmentState(): EquipmentState {
  return { bag: [], nextUid: 1 };
}

export const qualityDef = (q: QualityId) => config.qualities.find((x) => x.id === q)!;
export const slotDef = (slot: string) => config.slots.find((x) => x.id === slot)!;
export const setDef = (setId: string) => config.sets.find((x) => x.id === setId);
export const qualityRank = (q: QualityId) => config.qualities.findIndex((x) => x.id === q);

export function pieceName(slot: string, piece: EquipPiece): string {
  const set = setDef(piece.setId) ?? config.sets[0];
  const names = (set.pieces as Record<string, string[]>)[slot] ?? [slotDef(slot).name];
  return qualityDef(piece.quality).prefix + names[piece.nameIdx % names.length];
}

/** 单件装备给对应属性的加成比例（品质基础 + 每级成长，乘槽位系数）。 */
export function pieceBonus(slot: string, piece: EquipPiece): number {
  const q = qualityDef(piece.quality);
  return (q.base + q.perLevel * Math.min(piece.level, q.maxLevel) + gearTierRatio(piece.quality, piece.ascensionTier)) * slotDef(slot).rate;
}

/** 套装激活状态：每套穿了几件、2/4 件套是否激活。 */
export function setStatus(equip: Record<string, EquipPiece> | undefined) {
  return config.sets.map((set) => {
    const count = Object.values(equip ?? {}).filter((p) => p.setId === set.id).length;
    return { set, count, active2: count >= 2, active4: count >= 4 };
  }).filter((s) => s.count > 0);
}

/** 全部穿戴装备（含套装）给四维的加成比例，战斗/战力/UI 共用。 */
export function equipBonuses(equip: Record<string, EquipPiece> | undefined): Partial<Record<StatKey, number>> {
  const out: Partial<Record<StatKey, number>> = {};
  if (!equip) return out;
  for (const [slot, piece] of Object.entries(equip)) {
    const def = config.slots.find((s) => s.id === slot);
    if (!def || !piece) continue;
    const stat = def.stat as StatKey;
    out[stat] = (out[stat] ?? 0) + pieceBonus(slot, piece);
    const affix = piece.refinement?.affix;
    if (affix) out[affix.stat] = (out[affix.stat] ?? 0) + refineRatio(affix);
  }
  for (const { set, active2, active4 } of setStatus(equip)) {
    const add = (bonus: Record<string, number>) => {
      for (const [stat, v] of Object.entries(bonus)) {
        const key = stat as StatKey;
        out[key] = (out[key] ?? 0) + v;
      }
    };
    if (active2) add(set.bonus2 as unknown as Record<string, number>);
    if (active4) add(set.bonus4 as unknown as Record<string, number>);
  }
  return out;
}

/** 一键穿戴的强弱分：品质档位权重最高，其次强化等级与实际加成。 */
export function pieceScore(slot: string, piece: EquipPiece): number {
  // 按实际加成比强弱（强化过的蓝装可能强于 0 级紫装），品质/等级只作同分 tie-break
  const affix = piece.refinement?.affix;
  return (pieceBonus(slot, piece) + (affix ? refineRatio(affix) * 0.5 : 0)) * 10000 + qualityRank(piece.quality) * 10 + piece.level;
}

/** Price targets 1–5 exactly as before, then a fixed incremental surcharge per level. */
export function enhanceCost(level: number, costFactor = 1): number {
  const target = level + 1;
  const knee = config.enhanceCostKnee;
  const base = config.enhanceCostBase * Math.pow(Math.min(knee, target), config.enhanceCostExponent);
  return Math.round((base + Math.max(0, target - knee) * config.enhanceCostLateStep) * costFactor);
}

export function enhanceCostFor(piece: EquipPiece): number | null {
  const q = qualityDef(piece.quality);
  if (piece.level >= q.maxLevel) return null;
  return enhanceCost(piece.level, q.costFactor);
}

function hashCode(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function starterSetFor(heroId: string): string {
  const mapped = (config.starter.setsByHero as Record<string, string>)[heroId];
  return mapped ?? config.sets[hashCode(heroId) % config.sets.length].id;
}

/** 新武将的起始绿装四件套（同套，4 件套直接激活，让装备系统开局可见）。 */
export function starterEquip(heroId: string): Record<string, EquipPiece> {
  const setId = starterSetFor(heroId);
  const out: Record<string, EquipPiece> = {};
  for (const slot of config.slots) {
    out[slot.id] = { level: config.starter.level, quality: config.starter.quality as QualityId, setId, nameIdx: hashCode(heroId + slot.id) % 2 };
  }
  return out;
}

/**
 * 旧存档（v5 及以前）装备迁移：hero.equip 是 {slot: 强化等级}。
 * 等级原样保留，按等级映射品质（见 config.migrationQualityByLevel），
 * 缺的槽位补绿装；新格式（已是装备对象）原样校验保留。无损、不降战力。
 */
export function migrateHeroEquip(hero: OwnedHero, preserveEmpty = false, preserveAscension = true): Record<string, EquipPiece> {
  const raw = (hero.equip ?? {}) as Record<string, unknown>;
  const setId = starterSetFor(hero.id);
  const out: Record<string, EquipPiece> = {};
  for (const slot of config.slots) {
    const value = raw[slot.id];
    if (preserveEmpty && hero.equip && value === undefined) continue;
    if (value && typeof value === 'object') {
      const p = value as EquipPiece;
      if (qualityDef(p.quality) && Number.isInteger(p.level) && setDef(p.setId)) {
        const refinement = restoreRefinement(p.refinement, p.quality, slot.stat);
        const ascensionTier = preserveAscension ? restoreGearTier(p.ascensionTier, p.quality) : undefined;
        out[slot.id] = { ...(ascensionTier ? { ascensionTier } : {}), ...(refinement ? { refinement } : {}), level: Math.max(0, Math.min(p.level, qualityDef(p.quality).maxLevel)), quality: p.quality, setId: p.setId, nameIdx: p.nameIdx ?? 0, ...(p.locked === true ? { locked: true } : {}) };
        continue;
      }
    }
    const level = typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
    const quality = (config.migrationQualityByLevel.find((row) => level >= row.minLevel)?.quality ?? 'green') as QualityId;
    out[slot.id] = { level: Math.min(level, qualityDef(quality).maxLevel), quality, setId, nameIdx: hashCode(hero.id + slot.id) % 2 };
  }
  return out;
}

export function restoreEquipmentState(value: unknown, preserveAscension = true): EquipmentState {
  if (!value || typeof value !== 'object') return newEquipmentState();
  const state = value as Partial<EquipmentState>;
  const bag: BagItem[] = [];
  for (const item of Array.isArray(state.bag) ? state.bag : []) {
    if (!item || typeof item !== 'object') continue;
    const it = item as BagItem;
    if (!config.slots.some((s) => s.id === it.slot) || !qualityDef(it.quality) || !setDef(it.setId)) continue;
    const refinement = restoreRefinement(it.refinement, it.quality, slotDef(it.slot).stat);
    const ascensionTier = preserveAscension ? restoreGearTier(it.ascensionTier, it.quality) : undefined;
    bag.push({
      ...(ascensionTier ? { ascensionTier } : {}), ...(refinement ? { refinement } : {}),
      uid: typeof it.uid === 'string' ? it.uid : `eq${bag.length + 1}`,
      slot: it.slot,
      level: Math.max(0, Math.min(Math.floor(it.level ?? 0), qualityDef(it.quality).maxLevel)),
      quality: it.quality, setId: it.setId, nameIdx: it.nameIdx ?? 0,
      ...(it.locked === true ? { locked: true } : {}),
    });
  }
  const nextUid = Number.isInteger(state.nextUid) && (state.nextUid as number) > bag.length ? (state.nextUid as number) : bag.length + 1;
  const nextRefineId = Number.isSafeInteger(state.nextRefineId) && state.nextRefineId! > 0 ? state.nextRefineId : undefined;
  return { bag, nextUid, ...(nextRefineId ? { nextRefineId } : {}) };
}

function equipmentState(save: SaveData): EquipmentState {
  if (!save.equipment) save.equipment = newEquipmentState();
  return save.equipment;
}

export function rollPiece(rng: Rng, quality: QualityId, slot?: string): BagItem {
  const slotId = slot ?? pick(rng, config.slots).id;
  const set = pick(rng, config.sets);
  const names = (set.pieces as Record<string, string[]>)[slotId];
  return { uid: '', slot: slotId, level: 0, quality, setId: set.id, nameIdx: Math.floor(rng() * names.length) };
}

function rollQuality(rng: Rng, weights: Record<string, number>): QualityId {
  const entries = Object.entries(weights);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let target = rng() * total;
  for (const [q, w] of entries) {
    target -= w;
    if (target < 0) return q as QualityId;
  }
  return entries[entries.length - 1][0] as QualityId;
}

export type DropSource = 'stage' | 'sweep' | 'elite' | 'tower' | 'expedition';

/** 掉落一件装备进背包（概率/品质权重全在 config），没掉返回 null。 */
export function rollDrop(save: SaveData, rng: Rng, source: DropSource, chapter = 1): BagItem | null {
  const table = config.drops[source] as { chance?: number; weights?: Record<string, number> };
  if (source !== 'expedition' && rng() >= (table.chance ?? 0)) return null;
  const weights = table.weights
    ?? config.drops.chapterWeights.find((row) => chapter <= row.maxChapter)!.weights;
  const item = rollPiece(rng, rollQuality(rng, weights as Record<string, number>));
  return addToBag(save, item);
}

export function addToBag(save: SaveData, item: BagItem): BagItem {
  const state = equipmentState(save);
  const stored = { ...item, uid: `eq${state.nextUid++}` };
  state.bag.push(stored);
  return stored;
}

/** 直接发放指定品质装备（礼包/累充/装备匣），进背包，返回发放的件。 */
export function grantEquipment(save: SaveData, rng: Rng, quality: QualityId, count: number): BagItem[] {
  const out: BagItem[] = [];
  for (let i = 0; i < count; i++) out.push(addToBag(save, rollPiece(rng, quality)));
  return out;
}

/** 一键穿戴最强：每槽从背包+身上挑分最高的，换下的回背包。返回换了几件。 */
export function equipBest(save: SaveData, heroId: string): number {
  const hero = save.heroes[heroId];
  if (!hero) return 0;
  const state = equipmentState(save);
  hero.equip = hero.equip ?? starterEquip(heroId);
  let changed = 0;
  for (const slot of config.slots) {
    const worn = hero.equip[slot.id];
    if (worn?.locked) continue;
    let best: BagItem | null = null;
    for (const item of state.bag) {
      if (item.slot !== slot.id || item.locked) continue;
      if (!best || pieceScore(slot.id, item) > pieceScore(slot.id, best)) best = item;
    }
    if (best && (!worn || pieceScore(slot.id, best) > pieceScore(slot.id, worn))) {
      state.bag = state.bag.filter((i) => i.uid !== best!.uid);
      if (worn) addToBag(save, { ...worn, uid: '', slot: slot.id });
      hero.equip[slot.id] = wornPiece(best);
      changed++;
    }
  }
  return changed;
}

function wornPiece({ slot: _slot, uid: _uid, ...piece }: BagItem): EquipPiece { return piece; }

/** 从背包穿一件（换下的回背包）。 */
export function equipFromBag(save: SaveData, heroId: string, uid: string): boolean {
  const hero = save.heroes[heroId];
  const state = equipmentState(save);
  const item = state.bag.find((i) => i.uid === uid);
  if (!hero || !item) return false;
  hero.equip = hero.equip ?? starterEquip(heroId);
  const worn = hero.equip[item.slot];
  state.bag = state.bag.filter((i) => i.uid !== uid);
  if (worn) addToBag(save, { ...worn, uid: '', slot: item.slot });
  hero.equip[item.slot] = wornPiece(item);
  return true;
}

export function unequip(save: SaveData, heroId: string, slot: string): boolean {
  const hero = save.heroes[heroId];
  const worn = hero?.equip?.[slot];
  if (!hero || !worn) return false;
  addToBag(save, { ...worn, uid: '', slot });
  delete hero.equip![slot];
  return true;
}

export function dismantle(save: SaveData, uid: string): number {
  const state = equipmentState(save);
  const item = state.bag.find((i) => i.uid === uid);
  if (!item || item.locked || item.refinement?.pending) return 0;
  state.bag = state.bag.filter((i) => i.uid !== uid);
  const coins = qualityDef(item.quality).dismantleCoins + item.level * 100;
  save.coins += coins;
  return coins;
}

/** 一键分解背包里绿/蓝装，返回 {件数, 铜钱}。 */
export function dismantleLow(save: SaveData): { count: number; coins: number } {
  const state = equipmentState(save);
  const low = state.bag.filter((i) => !i.locked && !i.refinement?.pending && (i.quality === 'green' || i.quality === 'blue'));
  let coins = 0;
  for (const item of low) coins += dismantle(save, item.uid);
  return { count: low.length, coins };
}

export interface EnhanceResult {
  ok: boolean;
  reason?: 'no_piece' | 'max_level' | 'insufficient_coins';
  cost: number;
  fromLevel: number;
  toLevel: number;
  critLevels: number;
}

/** 强化一次：扣一次铜钱，概率暴击跳级（config.crit），不超品质上限。 */
export function enhancePiece(save: SaveData, heroId: string, slot: string, rng: Rng): EnhanceResult {
  const piece = save.heroes[heroId]?.equip?.[slot];
  if (!piece) return { ok: false, reason: 'no_piece', cost: 0, fromLevel: 0, toLevel: 0, critLevels: 0 };
  const cost = enhanceCostFor(piece);
  if (cost === null) return { ok: false, reason: 'max_level', cost: 0, fromLevel: piece.level, toLevel: piece.level, critLevels: 0 };
  if (save.coins < cost) return { ok: false, reason: 'insufficient_coins', cost, fromLevel: piece.level, toLevel: piece.level, critLevels: 0 };
  save.coins -= cost;
  const fromLevel = piece.level;
  const roll = rng();
  const critLevels = roll < config.crit.bigChance ? config.crit.bigExtraLevels
    : roll < config.crit.bigChance + config.crit.chance ? config.crit.extraLevels : 0;
  piece.level = Math.min(qualityDef(piece.quality).maxLevel, piece.level + 1 + critLevels);
  return { ok: true, cost, fromLevel, toLevel: piece.level, critLevels: piece.level - fromLevel - 1 };
}

/** 一键强化：优先选择买得起的最高权重槽（武器>饰品>防具>战靴）；未达上限前不平均分配。 */
export function enhanceAll(save: SaveData, heroId: string, rng: Rng): { times: number; levels: number; crits: number; cost: number } {
  const hero = save.heroes[heroId];
  const summary = { times: 0, levels: 0, crits: 0, cost: 0 };
  if (!hero?.equip) return summary;
  for (;;) {
    let bestSlot: string | null = null;
    let bestPriority = -Infinity;
    for (const slot of config.slots) {
      const piece = hero.equip[slot.id];
      if (!piece) continue;
      const cost = enhanceCostFor(piece);
      const priority = (config.enhancePriority as Record<string, number>)[slot.id] ?? 0;
      if (cost !== null && save.coins >= cost && priority > bestPriority) { bestPriority = priority; bestSlot = slot.id; }
    }
    if (!bestSlot) break;
    const r = enhancePiece(save, heroId, bestSlot, rng);
    if (!r.ok) break;
    summary.times++;
    summary.levels += r.toLevel - r.fromLevel;
    summary.crits += r.critLevels;
    summary.cost += r.cost;
  }
  return summary;
}

export interface BagFilter { slot?: string; quality?: QualityId; locked?: boolean; }
export function filterBag(save: Pick<SaveData, 'equipment'>, filter: BagFilter = {}): BagItem[] {
  return (save.equipment?.bag ?? []).filter((i) => (!filter.slot || i.slot === filter.slot)
    && (!filter.quality || i.quality === filter.quality)
    && (filter.locked === undefined || (i.locked === true) === filter.locked))
    .map((i) => ({ ...i, ...(i.refinement ? { refinement: structuredClone(i.refinement) } : {}) }));
}
export type GearTarget = { uid: string } | { heroId: string; slot: string };
export function findGear(save: SaveData, target: GearTarget): { piece: EquipPiece; slot: string } | null {
  const item = 'uid' in target ? save.equipment?.bag.find((i) => i.uid === target.uid) : save.heroes[target.heroId]?.equip?.[target.slot];
  const slot = 'uid' in target ? (item as BagItem | undefined)?.slot : target.slot;
  return item && slot && slotDef(slot) ? { piece: item, slot } : null;
}
export function setGearLock(save: SaveData, target: GearTarget, locked: boolean): boolean {
  const item = findGear(save, target)?.piece;
  if (!item || (locked && item.refinement?.pending)) return false;
  if (locked) item.locked = true;
  else delete item.locked;
  return true;
}
