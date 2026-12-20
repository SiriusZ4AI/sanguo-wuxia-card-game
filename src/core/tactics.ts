import config from '../../config/combo.json';
import { HERO_BY_ID, heroDef } from './data';

export type Troop = '骑兵' | '步兵' | '弓兵' | '谋士' | '医师';
export type ComboDef = typeof config.combos[number];
export const TACTICS = config;
const troopMap = config.troops.byRole as Record<string, Troop>;
const beats = config.troops.beats as Partial<Record<Troop, Troop>>;
export function troopForRole(role: string): Troop | undefined { return troopMap[role]; }
export function troopForHero(id: string): Troop | undefined { return troopForRole(heroDef(id).role); }
export function troopMultiplier(attacker?: Troop, defender?: Troop): number {
  return attacker && defender && beats[attacker] === defender ? 1 + config.troops.bonus : 1;
}
export function previewTroops(ids: readonly (string | null)[]) {
  return ids.flatMap((id, slot) => id ? [{ id, slot, troop: troopForHero(id) }] : []);
}
export function comboMembers(ids: readonly string[], combo: ComboDef): string[] {
  return [...new Set(ids)].filter((id) => HERO_BY_ID.get(id)?.tags.includes(combo.tag));
}
export function previewCombos(ids: readonly (string | null)[]) {
  const selected = ids.filter((id): id is string => !!id);
  return config.combos.map((def) => {
    const members = comboMembers(selected, def);
    return { ...def, members, ready: members.length >= def.minMembers };
  });
}
