import config from '../../config/skills.json';
import type { OwnedHero, SaveData } from './types';

export const SKILLS = config;
export const BASE_SKILL_LEVEL = config.levels[0].level;
export const MAX_SKILL_LEVEL = config.levels.at(-1)!.level;

export function skillLevelOf(hero: Pick<OwnedHero, 'skillLevel'>): number {
  return hero.skillLevel ?? BASE_SKILL_LEVEL;
}
export function trainingSkillBonus(hero: Pick<OwnedHero, 'skillLevel'>): number {
  return config.levels.find(row => row.level === skillLevelOf(hero))?.bonus ?? 0;
}
export function skillTrainingStatus(save: SaveData, id: string) {
  if (!Object.hasOwn(save.heroes, id)) return null;
  const hero = save.heroes[id];
  const level = skillLevelOf(hero);
  const next = config.levels.find(row => row.level === level + 1) ?? null;
  return { level, bonus: trainingSkillBonus(hero), next, books: save.skillBooks, canUpgrade: !!next && save.skillBooks >= next.books };
}
export function upgradeSkill(save: SaveData, heroId: string) {
  const info = skillTrainingStatus(save, heroId);
  if (!info) return { ok:false, reason:'hero_not_owned' } as const;
  if (!info.next) return { ok:false, reason:'max_level' } as const;
  if (!info.canUpgrade) return { ok:false, reason:'insufficient_books' } as const;
  const {level,books} = info.next;
  const next: SaveData = { ...save, skillBooks: save.skillBooks - books,
    heroes: { ...save.heroes, [heroId]: { ...save.heroes[heroId], skillLevel: level } } };
  return { ok:true, save: next, spent: books, level } as const;
}

export interface TrainingLoot { skillBooks: number; artifactShards: number; artifactMaterials: number }
export function trainingLoot(dungeonId: string, tierId: string): TrainingLoot {
  const tier = (config.dungeonDrops as Record<string, TrainingLoot>)[tierId];
  return { skillBooks: dungeonId === 'training' ? tier?.skillBooks ?? 0 : 0,
    artifactShards: dungeonId === 'artifact' ? tier?.artifactShards ?? 0 : 0,
    artifactMaterials: dungeonId === 'artifact' ? tier?.artifactMaterials ?? 0 : 0 };
}
