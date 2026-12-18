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
export interface ArtifactState {
  levels: Record<string, number>;
  equippedByHero: Record<string, string>;
}

const ARTIFACTS: readonly ArtifactDef[] = config.items;
const BY_ID = new Map(ARTIFACTS.map((item) => [item.id, item]));
const hasHero = (heroes: Readonly<Record<string, OwnedHero>>, id: string) => Object.hasOwn(heroes, id);

export function newArtifactState(): ArtifactState {
  return { levels: {}, equippedByHero: {} };
}

export function availableArtifacts(heroes: Readonly<Record<string, OwnedHero>>): readonly ArtifactDef[] {
  return ARTIFACTS.filter((item) => item.heroId === null || hasHero(heroes, item.heroId));
}

export function artifactUpgradeCost(state: ArtifactState, id: string): number | null {
  if (!BY_ID.has(id)) return null;
  return config.upgradeCoinCosts[state.levels[id] ?? 0] ?? null;
}

type EquipResult = { ok: true; state: ArtifactState } |
  { ok: false; reason: 'unknown_artifact' | 'hero_not_owned' | 'wrong_hero' | 'already_equipped' };

export function equipArtifact(state: ArtifactState, heroes: Readonly<Record<string, OwnedHero>>, heroId: string, itemId: string | null): EquipResult {
  if (!hasHero(heroes, heroId)) return { ok: false, reason: 'hero_not_owned' };
  const equippedByHero = { ...state.equippedByHero };
  if (itemId === null) {
    delete equippedByHero[heroId];
    return { ok: true, state: { ...state, equippedByHero } };
  }
  const item = BY_ID.get(itemId);
  if (!item) return { ok: false, reason: 'unknown_artifact' };
  if (item.heroId !== null && item.heroId !== heroId) return { ok: false, reason: 'wrong_hero' };
  if (Object.entries(equippedByHero).some(([id, equipped]) => id !== heroId && equipped === itemId)) {
    return { ok: false, reason: 'already_equipped' };
  }
  equippedByHero[heroId] = itemId;
  return { ok: true, state: { ...state, equippedByHero } };
}

type UpgradeResult = { ok: true; state: ArtifactState; coins: number; spent: number } |
  { ok: false; reason: 'unknown_artifact' | 'hero_not_owned' | 'max_level' | 'insufficient_coins' };

export function upgradeArtifact(state: ArtifactState, heroes: Readonly<Record<string, OwnedHero>>, itemId: string, coins: number): UpgradeResult {
  const item = BY_ID.get(itemId);
  if (!item) return { ok: false, reason: 'unknown_artifact' };
  if (item.heroId !== null && !hasHero(heroes, item.heroId)) return { ok: false, reason: 'hero_not_owned' };
  const cost = artifactUpgradeCost(state, itemId);
  if (cost === null) return { ok: false, reason: 'max_level' };
  if (!Number.isFinite(coins) || coins < cost) return { ok: false, reason: 'insufficient_coins' };
  return { ok: true, coins: coins - cost, spent: cost, state: { ...state, levels: { ...state.levels, [itemId]: (state.levels[itemId] ?? 0) + 1 } } };
}

export function artifactBonuses(state: ArtifactState, heroId: string): Bonus {
  const id = state.equippedByHero[heroId];
  const item = BY_ID.get(id);
  if (!item || (item.heroId !== null && item.heroId !== heroId)) return {};
  const level = state.levels[id] ?? 0;
  const out: Bonus = {};
  for (const stat of ['atk', 'hp', 'def', 'speed'] as const) {
    const value = (item.baseBonus[stat] ?? 0) + (item.perLevelBonus[stat] ?? 0) * level;
    if (value) out[stat] = value;
  }
  return out;
}

/** 叠在原 statsAt 的结果上；同属性相加后再乘，技能倍率另乘。 */
export function applyArtifactAndAwakening(base: Stats, awakening: Bonus, artifact: Bonus): Stats {
  const stats = { ...base };
  for (const stat of ['atk', 'hp', 'def', 'speed'] as const) {
    stats[stat] = Math.round(base[stat] * (1 + (awakening[stat] ?? 0) + (artifact[stat] ?? 0)));
  }
  return stats;
}

export function restoreArtifactState(value: ArtifactState, heroes: Readonly<Record<string, OwnedHero>>): ArtifactState {
  if (!value || typeof value.levels !== 'object' || value.levels === null || Array.isArray(value.levels) ||
      typeof value.equippedByHero !== 'object' || value.equippedByHero === null || Array.isArray(value.equippedByHero)) {
    throw new Error('神兵存档格式损坏');
  }
  let result = newArtifactState();
  for (const [id, level] of Object.entries(value.levels)) {
    const item = BY_ID.get(id);
    if (!item || (item.heroId !== null && !hasHero(heroes, item.heroId)) ||
        !Number.isInteger(level) || level < 0 || level > config.maxLevel) throw new Error(`神兵 ${id} 等级或归属无效`);
    result.levels[id] = level;
  }
  for (const [heroId, itemId] of Object.entries(value.equippedByHero)) {
    if (typeof itemId !== 'string') throw new Error(`神兵装备 ${heroId} 无效`);
    const action = equipArtifact(result, heroes, heroId, itemId);
    if (!action.ok) throw new Error(`神兵装备 ${heroId} 无效`);
    result = action.state;
  }
  return result;
}
