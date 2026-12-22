import { affinityBonuses } from './affinity';
import { isTalentBranch, talentOption, type TalentBranch, type TalentEffects } from './talents';
import { collectionBonus, withCollectionStats, type CollectionBonus } from './collection';
import { BALANCE, heroDef } from './data';
import { equipBonuses, type EquipPiece } from './equipment';
import { BASE_STAR, STAR_GROWTH, starOf } from './stars';
import { applyArtifactAndAwakening, artifactBonuses, type ArtifactState } from './artifact';
import { awakeningBonuses } from './awakening';
import type { OwnedHero, SaveData } from './types';
import { heroLevelCap, heroLevelUnlock, levelGrowthSteps, levelCostScale } from './hero-level';
import { recordDaily } from './daily';

export interface Stats { atk: number; hp: number; def: number; speed: number }

export function statsAt(id: string, level: number, starOrEquip?: number | Record<string, EquipPiece>, equipArg?: Record<string, EquipPiece>, talent?: TalentBranch, affinityXp?: number): Stats {
  const def = heroDef(id);
  const base = BALANCE.rarityBase[def.rarity];
  const grow = 1 + BALANCE.rarityGrowthPerLevel[def.rarity] * levelGrowthSteps(level);
  const star = typeof starOrEquip === 'number' ? starOrEquip : BASE_STAR;
  const equip = typeof starOrEquip === 'object' ? starOrEquip : equipArg;
  const steps = star - BASE_STAR;
  const gear = equipBonuses(equip);
  const effects: TalentEffects = isTalentBranch(talent) ? talentOption(def, talent).effects : {};
  const affinity: Partial<Stats> = affinityBonuses(affinityXp);
  const bonus = (stat: 'atk' | 'hp' | 'def') => (1 + steps * STAR_GROWTH[stat]) * (1 + (gear[stat] ?? 0)) * (1 + (effects[stat] ?? 0)) * (1 + (affinity[stat] ?? 0));
  return {
    atk: Math.round(base.atk * def.atkFactor * grow * bonus('atk')),
    hp: Math.round(base.hp * def.hpFactor * grow * bonus('hp')),
    def: Math.round(base.def * grow * bonus('def')),
    speed: Math.round(def.speed * (1 + (gear.speed ?? 0)) * (1 + (effects.speed ?? 0))),
  };
}

export { enhanceCost } from './equipment';

/** 战力：攻防血加权，UI 与 sim 共用同一口径。 */
export function powerOf(hero: OwnedHero, artifacts?: ArtifactState, collection?: CollectionBonus): number {
  const base = statsAt(hero.id, hero.level, starOf(hero), hero.equip, hero.talent, hero.affinityXp);
  const enhanced = applyArtifactAndAwakening(base, awakeningBonuses(hero).stats,
    artifacts ? artifactBonuses(artifacts, hero.id) : {});
  const s = collection ? withCollectionStats(enhanced,collection) : enhanced;
  return Math.round(s.atk * 6 + s.hp * 0.6 + s.def * 4 + s.speed * 2);
}

export function levelUpCost(level: number): number {
  return Math.round(BALANCE.levelUpCostBase * Math.pow(level, BALANCE.levelUpCostExponent) * levelCostScale(level));
}

/** 升到 targetLevel 需要的铜钱总价（不含已达等级）。 */
export function levelUpCostTo(from: number, to: number): number {
  let sum = 0;
  for (let lv = from; lv < to; lv++) sum += levelUpCost(lv);
  return sum;
}


/** Read-only: quote a single hero's next level and the current chapter gate. */
export function heroLevelStatus(save: SaveData, heroId: string) {
  if (!Object.hasOwn(save.heroes, heroId)) return null;
  const hero = save.heroes[heroId], view = heroLevelUnlock(save);
  const nextLevel = hero.level < view.cap ? hero.level + 1 : null;
  const cost = nextLevel === null ? null : levelUpCost(hero.level);
  return { ...view, level: hero.level, nextLevel, cost, affordable: cost !== null && save.coins >= cost,
    nextBaseStats: nextLevel === null ? null : statsAt(heroId, nextLevel, starOf(hero), hero.equip, hero.talent, hero.affinityXp),
    nextPower: nextLevel === null ? null : powerOf({ ...hero, level: nextLevel }, save.artifacts, collectionBonus(save)) };
}

/** Quote a shared target for one or multiple heroes. Never lower a hero or double-charge a duplicate. */
export function heroLevelQuote(save: SaveData, heroIds: readonly string[], target: number) {
  const ids = [...new Set(heroIds)], cap = heroLevelCap(save);
  if (!Number.isSafeInteger(target) || target < 1 || target > cap ||
      !ids.length || ids.some(id => !Object.hasOwn(save.heroes, id))) return null;
  const entries = ids.map(id => {
    const from = save.heroes[id].level, to = Math.max(from, target);
    return { id, from, to, cost: levelUpCostTo(from, to) };
  });
  const cost = entries.reduce((sum, e) => sum + e.cost, 0);
  return { target, cap, entries, cost, affordable: cost > 0 && save.coins >= cost };
}

/** Requote on commit; disabled, capped or unaffordable purchases leave the input save intact. */
export function raiseHeroLevels(save: SaveData, heroIds: readonly string[], target: number, now = Date.now()) {
  const quote = heroLevelQuote(save, heroIds, target);
  if (!quote?.affordable) return null;
  const next: SaveData = { ...save, coins: save.coins - quote.cost, heroes: { ...save.heroes },
    daily: { ...save.daily, claimed: [...save.daily.claimed] } };
  let levels = 0;
  for (const e of quote.entries) {
    if (e.to !== e.from) {
      next.heroes[e.id] = { ...save.heroes[e.id], level: e.to };
      levels += e.to - e.from;
    }
  }
  recordDaily(next, 'levelups', levels, now);
  return { save: next, quote };
}
