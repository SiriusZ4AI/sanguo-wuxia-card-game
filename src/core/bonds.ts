import config from '../../config/bonds.json';
import { HERO_BY_ID } from './data';

type StatBonus = Partial<Record<'atk' | 'hp' | 'def', number>>;
export interface BondDef {
  id: string;
  name: string;
  tag: string;
  minMembers: number;
  bonus: StatBonus;
}
export const BONDS: readonly BondDef[] = config.bonds;

export function bondProgress(formation: readonly (string | null)[]) {
  const unique = [...new Set(formation.filter((id): id is string => id !== null))];
  return BONDS.map((bond) => {
    const members = unique.filter((id) => HERO_BY_ID.get(id)?.tags.includes(bond.tag));
    return { ...bond, members, active: members.length >= bond.minMembers };
  });
}

/** 只给实际参与该缘分的上阵武将加成；多个缘分的同属性百分比相加。 */
export function bondBonuses(formation: readonly (string | null)[]): Map<string, StatBonus> {
  const result = new Map<string, StatBonus>();
  for (const bond of bondProgress(formation)) {
    if (!bond.active) continue;
    for (const id of bond.members) {
      const current = result.get(id) ?? {};
      for (const key of ['atk', 'hp', 'def'] as const) {
        const extra = bond.bonus[key];
        if (extra !== undefined) current[key] = (current[key] ?? 0) + extra;
      }
      result.set(id, current);
    }
  }
  return result;
}
