import config from '../../config/achievements.json';
import type { BattleResult } from './battle';
import { HERO_BY_ID, STAGES } from './data';
import { vipLevel } from './shop';
import { applyReward } from './daily';
import type { SaveData } from './types';
import { BASE_HERO_LEVEL_CAP } from './hero-level';

export const ACHIEVEMENTS = config.milestones;
export interface AchievementState { claimed: string[]; expeditions: number; combos: number }
export function newAchievementState(): AchievementState { return { claimed: [], expeditions: 0, combos: 0 }; }

export function getHighestClearedChapter(cleared: readonly string[]) {
  const ids = new Set(cleared);
  const chapters = new Map<number, boolean>();
  for (const stage of STAGES) chapters.set(stage.chapter, (chapters.get(stage.chapter) ?? true) && ids.has(stage.id));
  return Math.max(0, ...[...chapters].filter(([, done]) => done).map(([chapter]) => chapter));
}

export function achievementProgress(save: SaveData) {
  const heroes = Object.values(save.heroes);
  const cleared = new Set(save.clearedStages);
  const claimed = new Set(save.achievements.claimed);
  const metrics: Record<string, number> = {
    chapters: getHighestClearedChapter(save.clearedStages),
    stages: STAGES.filter(s => cleared.has(s.id)).length,
    heroes: heroes.length,
    ssr: heroes.filter(h => HERO_BY_ID.get(h.id)?.rarity === 'SSR').length,
    stars: heroes.reduce((n, h) => n + (h.star ?? 0), 0),
    awakening: heroes.reduce((n, h) => n + (h.awakening ?? 0), 0),
    arenaWins: save.arena.wins,
    tower: save.towerCleared ?? 0,
    expeditions: save.achievements.expeditions,
    combos: save.achievements.combos,
    maxHeroes: heroes.filter(h => h.level >= BASE_HERO_LEVEL_CAP).length,
    gear: heroes.reduce((n, h) => n + Object.values(h.equip ?? {}).reduce((sum, level) => sum + level.level, 0), 0),
    artifacts: Object.values(save.artifacts.levels).reduce((n, level) => n + level, 0),
    simSpend: save.shop?.totalSpent ?? 0,
    vip: save.shop ? vipLevel(save).level : 0,
  };
  return ACHIEVEMENTS.map(def => {
    const value = metrics[def.metric] ?? 0;
    const wasClaimed = claimed.has(def.id);
    return { ...def, value, claimed: wasClaimed, claimable: !wasClaimed && value >= def.target };
  });
}

export function claimAchievement(save: SaveData, id: string) {
  const item = achievementProgress(save).find(a => a.id === id && a.claimable);
  if (!item) return null;
  const { reward } = item;
  const next: SaveData = { ...save, expedition: { ...save.expedition },
    achievements: { ...save.achievements, claimed: [...save.achievements.claimed, id] } };
  applyReward(next, reward);
  return { save: next, reward };
}

/** Once when a real battle is committed, never on replay, preview, or sweep. */
export function recordAchievementBattle(save: SaveData, battle: Pick<BattleResult, 'events'>): SaveData {
  const combos = battle.events.filter(e => e.kind === 'combo' && e.actorSide === 'player').length;
  if (!combos) return save;
  return { ...save, achievements: { ...save.achievements, combos: save.achievements.combos + combos } };
}

export function recordExpeditionWin(save: SaveData): SaveData {
  return { ...save, achievements: { ...save.achievements, expeditions: save.achievements.expeditions + 1 } };
}

export function restoreAchievementState(s: AchievementState): AchievementState {
  if (!s || !Array.isArray(s.claimed) || s.claimed.some(id => typeof id !== 'string') ||
    ![s.expeditions, s.combos].every(n => Number.isSafeInteger(n) && n >= 0)) throw new Error('成就存档无效');
  return { claimed: [...new Set(s.claimed)], expeditions: s.expeditions, combos: s.combos };
}
