import { BALANCE, EQUIPMENT, heroDef } from './data';
import type { OwnedHero } from './types';

export interface Stats { atk: number; hp: number; def: number; speed: number }

export function statsAt(id: string, level: number, equip?: Record<string, number>): Stats {
  const def = heroDef(id);
  const base = BALANCE.rarityBase[def.rarity];
  const grow = 1 + BALANCE.levelGrowthPerLevel * (level - 1);
  const bonus = (stat: string) => {
    const slot = EQUIPMENT.slots.find((s) => s.stat === stat);
    return slot ? 1 + slot.perLevel * (equip?.[slot.id] ?? 0) : 1;
  };
  return {
    atk: Math.round(base.atk * def.atkFactor * grow * bonus('atk')),
    hp: Math.round(base.hp * def.hpFactor * grow * bonus('hp')),
    def: Math.round(base.def * grow * bonus('def')),
    speed: def.speed,
  };
}

export function enhanceCost(level: number): number {
  return Math.round(EQUIPMENT.enhanceCostBase * Math.pow(level + 1, EQUIPMENT.enhanceCostExponent));
}

/** 战力：攻防血加权，UI 与 sim 共用同一口径。 */
export function powerOf(hero: OwnedHero): number {
  const s = statsAt(hero.id, hero.level, hero.equip);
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
