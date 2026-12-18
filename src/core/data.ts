import heroesJson from '../../config/heroes.json';
import stagesJson from '../../config/stages.json';
import gachaJson from '../../config/gacha.json';
import balanceJson from '../../config/balance.json';
import dailyJson from '../../config/daily.json';
import equipmentJson from '../../config/equipment.json';
import type { HeroDef, StageDef } from './types';

export const HEROES = heroesJson.heroes as HeroDef[];
export const HERO_BY_ID = new Map(HEROES.map((h) => [h.id, h]));
export const STAGES = stagesJson.stages as StageDef[];
export const GACHA = gachaJson;
export const BALANCE = balanceJson;
export const DAILY = dailyJson;
export const EQUIPMENT = equipmentJson;

export function heroDef(id: string): HeroDef {
  const h = HERO_BY_ID.get(id);
  if (!h) throw new Error(`未知武将 id: ${id}`);
  return h;
}
