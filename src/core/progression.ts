import { BALANCE, heroDef } from './data';
import type { OwnedHero } from './types';

export interface Stats { atk: number; hp: number; def: number; speed: number }

export function statsAt(id: string, level: number): Stats {
  const def = heroDef(id);
  const base = BALANCE.rarityBase[def.rarity];
  const grow = 1 + BALANCE.levelGrowthPerLevel * (level - 1);
  return {
    atk: Math.round(base.atk * def.atkFactor * grow),
    hp: Math.round(base.hp * def.hpFactor * grow),
    def: Math.round(base.def * grow),
    speed: def.speed,
  };
}

/** 战力：攻防血加权，UI 与 sim 共用同一口径。 */
export function powerOf(hero: OwnedHero): number {
  const s = statsAt(hero.id, hero.level);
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
