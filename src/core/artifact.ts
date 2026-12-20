import config from '../../config/artifact.json';
import type { Stats } from './progression';
import type { OwnedHero } from './types';

type Bonus = Partial<Record<keyof Stats, number>>;
export interface ArtifactDef {
  id: string;
  name: string;
  heroId: string | null;
  baseBonus: Bonus;
  perLevelBonus: Bonus;
}
/**
 * 神兵状态（v7 起）：
 * - owned：已锻造（获取过程：神兵碎片 + 神兵材料锻造，不再有武将自动得）
 * - levels：强化等级 0..maxLevel（铜钱）
 * - stars：升星 0..maxStar（神兵碎片 + 材料），属性倍率 + 专属技能倍率阶梯
 * - grades：升格 0..3 凡品/灵品/仙品/神品（材料 + 铜钱），属性与技能再放大、边框特效升级
 */
export interface ArtifactState {
  owned: Record<string, boolean>;
  levels: Record<string, number>;
  stars: Record<string, number>;
  grades: Record<string, number>;
  equippedByHero: Record<string, string>;
}

export const ARTIFACT = config;
export const MAX_ARTIFACT_STAR = config.maxStar;
export const MAX_ARTIFACT_GRADE = config.grades.length - 1;

const ARTIFACTS: readonly ArtifactDef[] = config.items;
const BY_ID = new Map(ARTIFACTS.map((item) => [item.id, item]));
const hasHero = (heroes: Readonly<Record<string, OwnedHero>>, id: string) => Object.hasOwn(heroes, id);

export function newArtifactState(): ArtifactState {
  return { owned: {}, levels: {}, stars: {}, grades: {}, equippedByHero: {} };
}

export function artifactDef(id: string): ArtifactDef | undefined {
  return BY_ID.get(id);
}

export function isArtifactOwned(state: ArtifactState, id: string): boolean {
  return !!state.owned[id];
}

/** 该武将详情里能看到的神兵：本人专属 + 通用（未锻造的也展示获取进度）。 */
export function availableArtifacts(heroes: Readonly<Record<string, OwnedHero>>): readonly ArtifactDef[] {
  return ARTIFACTS.filter((item) => item.heroId === null || hasHero(heroes, item.heroId));
}

export interface ArtifactCost { shards: number; materials: number; coins: number }
const noCost: ArtifactCost = { shards: 0, materials: 0, coins: 0 };

export function artifactForgeCost(id: string): ArtifactCost | null {
  const item = BY_ID.get(id);
  if (!item) return null;
  const c = item.heroId ? config.forge.sig : config.forge.generic;
  return { shards: c.shards, materials: c.materials, coins: 0 };
}

export function artifactStarCost(state: ArtifactState, id: string): ArtifactCost | null {
  if (!BY_ID.has(id)) return null;
  const c = config.starCosts[state.stars[id] ?? 0];
  return c ? { shards: c.shards, materials: c.materials, coins: 0 } : null;
}

export function artifactGradeCost(state: ArtifactState, id: string): ArtifactCost | null {
  if (!BY_ID.has(id)) return null;
  const c = config.gradeCosts[state.grades[id] ?? 0];
  return c ? { shards: 0, materials: c.materials, coins: c.coins } : null;
}

export function artifactUpgradeCost(state: ArtifactState, id: string): number | null {
  if (!BY_ID.has(id)) return null;
  return config.upgradeCoinCosts[state.levels[id] ?? 0] ?? null;
}

export interface ArtifactWallet { shards: number; materials: number; coins: number }
type ActionResult = { ok: true; state: ArtifactState; wallet: ArtifactWallet; spent: ArtifactCost } |
  { ok: false; reason: 'unknown_artifact' | 'hero_not_owned' | 'not_owned' | 'already_owned' | 'max_level' | 'max_star' | 'max_grade' | 'insufficient_shards' | 'insufficient_materials' | 'insufficient_coins' };

function pay(wallet: ArtifactWallet, cost: ArtifactCost): ArtifactWallet | ActionResult {
  if (wallet.shards < cost.shards) return { ok: false, reason: 'insufficient_shards' };
  if (wallet.materials < cost.materials) return { ok: false, reason: 'insufficient_materials' };
  if (wallet.coins < cost.coins) return { ok: false, reason: 'insufficient_coins' };
  return { shards: wallet.shards - cost.shards, materials: wallet.materials - cost.materials, coins: wallet.coins - cost.coins };
}

type GuardFail = { ok: false; reason: 'unknown_artifact' | 'hero_not_owned' | 'not_owned' };
function guardOwned(state: ArtifactState, heroes: Readonly<Record<string, OwnedHero>>, id: string): ArtifactDef | GuardFail {
  const item = BY_ID.get(id);
  if (!item) return { ok: false, reason: 'unknown_artifact' };
  if (item.heroId !== null && !hasHero(heroes, item.heroId)) return { ok: false, reason: 'hero_not_owned' };
  if (!state.owned[id]) return { ok: false, reason: 'not_owned' };
  return item;
}

/** 锻造神兵：消耗神兵碎片 + 神兵材料，获得后才能装备/养成。 */
export function forgeArtifact(state: ArtifactState, heroes: Readonly<Record<string, OwnedHero>>, id: string, wallet: ArtifactWallet): ActionResult {
  const item = BY_ID.get(id);
  if (!item) return { ok: false, reason: 'unknown_artifact' };
  if (item.heroId !== null && !hasHero(heroes, item.heroId)) return { ok: false, reason: 'hero_not_owned' };
  if (state.owned[id]) return { ok: false, reason: 'already_owned' };
  const cost = artifactForgeCost(id)!;
  const paid = pay(wallet, cost);
  if ('ok' in paid) return paid;
  return { ok: true, wallet: paid, spent: cost, state: { ...state, owned: { ...state.owned, [id]: true } } };
}

/** 升星：属性倍率提升，并按阶梯解锁专属技能倍率加成。 */
export function starUpArtifact(state: ArtifactState, heroes: Readonly<Record<string, OwnedHero>>, id: string, wallet: ArtifactWallet): ActionResult {
  const item = guardOwned(state, heroes, id);
  if ('ok' in item) return item;
  const cost = artifactStarCost(state, id);
  if (!cost) return { ok: false, reason: 'max_star' };
  const paid = pay(wallet, cost);
  if ('ok' in paid) return paid;
  return { ok: true, wallet: paid, spent: cost, state: { ...state, stars: { ...state.stars, [id]: (state.stars[id] ?? 0) + 1 } } };
}

/** 升格：凡品→灵品→仙品→神品，属性与技能倍率整体放大，边框/特效随格升级。 */
export function gradeUpArtifact(state: ArtifactState, heroes: Readonly<Record<string, OwnedHero>>, id: string, wallet: ArtifactWallet): ActionResult {
  const item = guardOwned(state, heroes, id);
  if ('ok' in item) return item;
  const cost = artifactGradeCost(state, id);
  if (!cost) return { ok: false, reason: 'max_grade' };
  const paid = pay(wallet, cost);
  if ('ok' in paid) return paid;
  return { ok: true, wallet: paid, spent: cost, state: { ...state, grades: { ...state.grades, [id]: (state.grades[id] ?? 0) + 1 } } };
}

type EquipResult = { ok: true; state: ArtifactState } |
  { ok: false; reason: 'unknown_artifact' | 'hero_not_owned' | 'wrong_hero' | 'already_equipped' | 'not_owned' };

export function equipArtifact(state: ArtifactState, heroes: Readonly<Record<string, OwnedHero>>, heroId: string, itemId: string | null): EquipResult {
  if (!hasHero(heroes, heroId)) return { ok: false, reason: 'hero_not_owned' };
  const equippedByHero = { ...state.equippedByHero };
  if (itemId === null) {
    delete equippedByHero[heroId];
    return { ok: true, state: { ...state, equippedByHero } };
  }
  const item = BY_ID.get(itemId);
  if (!item) return { ok: false, reason: 'unknown_artifact' };
  if (!state.owned[itemId]) return { ok: false, reason: 'not_owned' };
  if (item.heroId !== null && item.heroId !== heroId) return { ok: false, reason: 'wrong_hero' };
  if (Object.entries(equippedByHero).some(([id, equipped]) => id !== heroId && equipped === itemId)) {
    return { ok: false, reason: 'already_equipped' };
  }
  equippedByHero[heroId] = itemId;
  return { ok: true, state: { ...state, equippedByHero } };
}

type UpgradeResult = { ok: true; state: ArtifactState; coins: number; spent: number } |
  { ok: false; reason: 'unknown_artifact' | 'hero_not_owned' | 'not_owned' | 'max_level' | 'insufficient_coins' };

export function upgradeArtifact(state: ArtifactState, heroes: Readonly<Record<string, OwnedHero>>, itemId: string, coins: number): UpgradeResult {
  const item = guardOwned(state, heroes, itemId);
  if ('ok' in item) return item;
  const cost = artifactUpgradeCost(state, itemId);
  if (cost === null) return { ok: false, reason: 'max_level' };
  if (!Number.isFinite(coins) || coins < cost) return { ok: false, reason: 'insufficient_coins' };
  return { ok: true, coins: coins - cost, spent: cost, state: { ...state, levels: { ...state.levels, [itemId]: (state.levels[itemId] ?? 0) + 1 } } };
}

/** 星级+品格对神兵属性的整体倍率。 */
export function artifactStatMultiplier(state: ArtifactState, id: string): number {
  return (1 + (state.stars[id] ?? 0) * config.starStatMultiplierPerStar) *
    (1 + (state.grades[id] ?? 0) * config.gradeStatMultiplierPerGrade);
}

/** 某件神兵当前（强化/升星/升格后）的实际属性加成，与是否装备无关。 */
export function artifactItemBonuses(state: ArtifactState, id: string): Bonus {
  const item = BY_ID.get(id);
  if (!item) return {};
  const level = state.levels[id] ?? 0;
  const mult = artifactStatMultiplier(state, id);
  const out: Bonus = {};
  for (const stat of ['atk', 'hp', 'def', 'speed'] as const) {
    const value = ((item.baseBonus[stat] ?? 0) + (item.perLevelBonus[stat] ?? 0) * level) * mult;
    if (value) out[stat] = value;
  }
  return out;
}

export function artifactBonuses(state: ArtifactState, heroId: string): Bonus {
  const id = state.equippedByHero[heroId];
  const item = BY_ID.get(id);
  if (!item || !state.owned[id] || (item.heroId !== null && item.heroId !== heroId)) return {};
  return artifactItemBonuses(state, id);
}

/** 专属技能倍率加成：升星阶梯解锁，升格再放大。战斗中乘到技能倍率上。 */
export function artifactSkillBonus(state: ArtifactState, heroId: string): number {
  const id = state.equippedByHero[heroId];
  const item = BY_ID.get(id);
  if (!item || !state.owned[id] || (item.heroId !== null && item.heroId !== heroId)) return 0;
  const ladder = config.skillLadder[state.stars[id] ?? 0] ?? 0;
  return ladder * (1 + (state.grades[id] ?? 0) * config.gradeStatMultiplierPerGrade);
}

/** 叠在原 statsAt 的结果上；同属性相加后再乘，技能倍率另乘。 */
export function applyArtifactAndAwakening(base: Stats, awakening: Bonus, artifact: Bonus): Stats {
  const stats = { ...base };
  for (const stat of ['atk', 'hp', 'def', 'speed'] as const) {
    stats[stat] = Math.round(base[stat] * (1 + (awakening[stat] ?? 0) + (artifact[stat] ?? 0)));
  }
  return stats;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * 恢复/迁移神兵状态。旧存档（v6 及以前）没有 owned/stars/grades：
 * 已强化或已装备的神兵折算为已锻造，星级按强化等级折算（宁可多给），
 * 强化满级再送 1 格。绝不回收已有进度。
 */
export function restoreArtifactState(value: Partial<ArtifactState>, heroes: Readonly<Record<string, OwnedHero>>): ArtifactState {
  if (!isRecord(value) || !isRecord(value.levels) || !isRecord(value.equippedByHero)) {
    throw new Error('神兵存档格式损坏');
  }
  for (const key of ['owned', 'stars', 'grades'] as const) {
    if (value[key] !== undefined && !isRecord(value[key])) throw new Error('神兵存档格式损坏');
  }
  let result = newArtifactState();
  const legacy = value.owned === undefined;
  for (const [id, level] of Object.entries(value.levels)) {
    const item = BY_ID.get(id);
    if (!item || (item.heroId !== null && !hasHero(heroes, item.heroId)) ||
        !Number.isInteger(level) || level < 0 || level > config.maxLevel) throw new Error(`神兵 ${id} 等级或归属无效`);
    result.levels[id] = level;
  }
  for (const [id, owned] of Object.entries(value.owned ?? {})) {
    if (!BY_ID.has(id) || owned !== true) throw new Error(`神兵 ${id} 锻造状态无效`);
    result.owned[id] = true;
  }
  for (const [id, star] of Object.entries(value.stars ?? {})) {
    if (!BY_ID.has(id) || !Number.isInteger(star) || star < 0 || star > MAX_ARTIFACT_STAR) throw new Error(`神兵 ${id} 星级无效`);
    result.stars[id] = star;
  }
  for (const [id, grade] of Object.entries(value.grades ?? {})) {
    if (!BY_ID.has(id) || !Number.isInteger(grade) || grade < 0 || grade > MAX_ARTIFACT_GRADE) throw new Error(`神兵 ${id} 品格无效`);
    result.grades[id] = grade;
  }
  // 旧档折算：强化过或装备中的神兵视为已锻造，星级=强化等级，满级送灵品
  const equippedIds = new Set(Object.values(value.equippedByHero));
  for (const item of ARTIFACTS) {
    const level = result.levels[item.id] ?? 0;
    if (legacy && (level > 0 || equippedIds.has(item.id))) {
      result.owned[item.id] = true;
      result.stars[item.id] = Math.min(MAX_ARTIFACT_STAR, level);
      if (level >= config.maxLevel) result.grades[item.id] = 1;
    }
    // 有星级/品格/强化进度必然已锻造，防数据不一致丢进度
    if (level > 0 || (result.stars[item.id] ?? 0) > 0 || (result.grades[item.id] ?? 0) > 0) {
      result.owned[item.id] = true;
    }
  }
  for (const [heroId, itemId] of Object.entries(value.equippedByHero)) {
    if (typeof itemId !== 'string') throw new Error(`神兵装备 ${heroId} 无效`);
    const action = equipArtifact(result, heroes, heroId, itemId);
    if (!action.ok) throw new Error(`神兵装备 ${heroId} 无效`);
    result = action.state;
  }
  return result;
}

export { noCost as ARTIFACT_NO_COST };
