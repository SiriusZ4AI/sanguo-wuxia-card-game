import { affinityBonuses } from './affinity';
import { isTalentBranch, talentOption, type TalentBranch, type TalentEffects } from './talents';
import { withCollectionStats, type CollectionBonus } from './collection';
import { BALANCE, heroDef } from './data';
import { EQUIPMENT, equipBonuses, type EquipPiece } from './equipment';
import { BASE_STAR, STAR_GROWTH, starOf } from './stars';
import { applyArtifactAndAwakening, artifactBonuses, type ArtifactState } from './artifact';
import { awakeningBonuses } from './awakening';
import type { OwnedHero } from './types';

export interface Stats { atk: number; hp: number; def: number; speed: number }

export function statsAt(id: string, level: number, starOrEquip?: number | Record<string, EquipPiece>, equipArg?: Record<string, EquipPiece>, talent?: TalentBranch, affinityXp?: number): Stats {
  const def = heroDef(id);
  const base = BALANCE.rarityBase[def.rarity];
  const grow = 1 + BALANCE.rarityGrowthPerLevel[def.rarity] * (level - 1);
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

export function enhanceCost(level: number, costFactor = 1): number {
  return Math.round(EQUIPMENT.enhanceCostBase * Math.pow(level + 1, EQUIPMENT.enhanceCostExponent) * costFactor);
}

/** 战力：攻防血加权，UI 与 sim 共用同一口径。 */
export function powerOf(hero: OwnedHero, artifacts?: ArtifactState, collection?: CollectionBonus): number {
  const base = statsAt(hero.id, hero.level, starOf(hero), hero.equip, hero.talent, hero.affinityXp);
  const enhanced = applyArtifactAndAwakening(base, awakeningBonuses(hero).stats,
    artifacts ? artifactBonuses(artifacts, hero.id) : {});
  const s = collection ? withCollectionStats(enhanced,collection) : enhanced;
  return Math.round(s.atk * 6 + s.hp * 0.6 + s.def * 4 + s.speed * 2);
}

export function levelUpCost(level: number): number {
  return Math.round(BALANCE.levelUpCostBase * Math.pow(level, BALANCE.levelUpCostExponent));
}

/** 升到 targetLevel 需要的铜钱总价（不含已达等级）。 */
export function levelUpCostTo(from: number, to: number): number {
  let sum = 0;
  for (let lv = from; lv < to; lv++) sum += levelUpCost(lv);
  return sum;
}
