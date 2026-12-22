import config from '../../config/achievements.json';
import towerConfig from '../../config/tower.json';
import stageStarConfig from '../../config/stage-stars.json';
import codexConfig from '../../config/codex.json';
import dungeonsConfig from '../../config/dungeons.json';
import activityConfig from '../../config/activity.json';
import weekendConfig from '../../config/weekend-dungeon.json';
import artifactConfig from '../../config/artifact.json';
import battlePassConfig from '../../config/battle-pass.json';
import type { BattleResult } from './battle';
import { DAILY, HERO_BY_ID, STAGES } from './data';
import { vipLevel } from './shop';
import { applyReward, type Reward } from './daily';
import type { SaveData } from './types';
import { BASE_HERO_LEVEL_CAP } from './hero-level';

type Definition = { id: string; group: string; name: string; description: string; metric: string; target: number;
  tier: number; points: number; kind: 'reward' | 'record'; reward: Reward };
export const REWARD_ACHIEVEMENTS = config.milestones;
export const ACHIEVEMENTS: Definition[] = [
  ...REWARD_ACHIEVEMENTS.map(def => {
    const tier = REWARD_ACHIEVEMENTS.filter(other => other.metric === def.metric && other.target <= def.target).length;
    return { ...def, tier, points: tier * 10, kind: 'reward' as const };
  }),
  ...config.recognitions.map(def => ({ ...def, points: def.tier * 10, kind: 'record' as const, reward: {} })),
];
export interface AchievementState { claimed: string[]; expeditions: number; combos: number }
export function newAchievementState(): AchievementState { return { claimed: [], expeditions: 0, combos: 0 }; }

export function getHighestClearedChapter(cleared: readonly string[]) {
  const ids = new Set(cleared);
  const chapters = new Map<number, boolean>();
  for (const stage of STAGES) chapters.set(stage.chapter, (chapters.get(stage.chapter) ?? true) && ids.has(stage.id));
  return Math.max(0, ...[...chapters].filter(([, done]) => done).map(([chapter]) => chapter));
}

export function achievementMetrics(save: SaveData) {
  const heroes = Object.values(save.heroes);
  const cleared = new Set(save.clearedStages);
  const claimed = new Set(save.achievements.claimed);
  const distinctKnown = (ids: readonly string[], known: readonly string[]) =>
    new Set(ids.filter(id => known.includes(id))).size;
  const ownedDefinitions = heroes.flatMap(h => {
    const def = HERO_BY_ID.get(h.id);
    return def ? [def] : [];
  });
  const gear = [...heroes.flatMap(h => Object.values(h.equip ?? {})), ...save.equipment.bag];
  const forged = artifactConfig.items.filter(a => save.artifacts.owned[a.id] === true);
  const routeMetric = (id: string) => Number(save.weekendDungeon?.clearedRoute === id || claimed.has('record-weekend-' + id));
  const knownChestKeys = [...new Set(STAGES.map(s => s.chapter))].flatMap(ch => stageStarConfig.chests.map(c => ch + ':' + c.id));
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
    eliteClears: distinctKnown(save.eliteCleared ?? [], towerConfig.eliteStages.map(e => e.id)),
    threeStars: STAGES.filter(s => cleared.has(s.id) && save.stageStars.best[s.id] === 3).length,
    starChests: distinctKnown(save.stageStars.claimedChests, knownChestKeys),
    mainPulls: save.gacha.totalPulls,
    srOwned: ownedDefinitions.filter(d => d.rarity === 'SR').length,
    factionMin: Math.min(...['魏','蜀','吴','群'].map(f => ownedDefinitions.filter(d => d.faction === f).length)),
    codexClaims: distinctKnown(save.codex.claimed, codexConfig.milestones.map(m => m.id)),
    fiveStarHeroes: heroes.filter(h => (h.star ?? 0) >= 5).length,
    awakenedHeroes: heroes.filter(h => (h.awakening ?? 0) >= 1).length,
    level40Heroes: heroes.filter(h => h.level >= 40).length,
    level50Heroes: heroes.filter(h => h.level >= 50).length,
    skillSteps: heroes.reduce((sum,h) => sum + Math.max(0,(h.skillLevel ?? 1) - 1),0),
    affinityFriends: heroes.filter(h => (h.affinityXp ?? 0) >= 144).length,
    redGear: gear.filter(p => p.quality === 'red').length,
    refinedGear: gear.filter(p => p.refinement?.affix !== undefined).length,
    ascendedGear: gear.filter(p => (p.ascensionTier ?? 0) > 0).length,
    forgedArtifacts: forged.length,
    artifactStars: forged.reduce((sum,a) => sum + (save.artifacts.stars[a.id] ?? 0),0),
    artifactGrades: forged.reduce((sum,a) => sum + (save.artifacts.grades[a.id] ?? 0),0),
    arenaMatches: save.arena.wins + save.arena.losses,
    arenaPeakRecorded: Math.max(save.arena.points, save.arenaSeason?.previous?.points ?? 0),
    dungeonTiers: dungeonsConfig.dungeons.reduce((sum,d) =>
      sum + distinctKnown(save.dungeons.cleared[d.id] ?? [], d.tiers.map(t => t.id)),0),
    npcFriends: save.friends?.ids.length ?? 0,
    guildContribution: save.guild?.contribution ?? 0,
    signInDays: save.signIn.totalDays,
    dailyClaims: distinctKnown(save.daily.claimed, DAILY.dailyTasks.map(t => t.id)),
    activityChests: distinctKnown(save.activity.claimed, activityConfig.chests.map(c => c.id)),
    passFreeClaims: new Set((save.battlePass?.claimedFree ?? []).filter(n => Number.isSafeInteger(n) && n >= 1 && n <= battlePassConfig.levels.length)).size,
    weekendRoutes: weekendConfig.routes.reduce((sum,r) => sum + routeMetric(r.id),0),
    ...Object.fromEntries(weekendConfig.routes.map(r => ['weekend-' + r.id, routeMetric(r.id)])),

  };
  return metrics;
}

export function achievementProgress(save: SaveData) {
  const claimed = new Set(save.achievements.claimed);
  const metrics = achievementMetrics(save);
  return ACHIEVEMENTS.map(def => {
    const value = metrics[def.metric] ?? 0;
    const wasClaimed = claimed.has(def.id);
    const reached = value >= def.target;
    return { ...def, value, displayValue: wasClaimed ? Math.max(value, def.target) : value,
      claimed: wasClaimed, achieved: reached || wasClaimed,
      claimable: def.kind === 'reward' && !wasClaimed && reached,
      pendingRecord: def.kind === 'record' && !wasClaimed && reached };
  });
}

/** Call only at a committed save boundary (load of an authorized save or real game persist).
 *  Memoizes medals in the existing claimed-ID set; no rewards or repeat notifications. */
export function recordAchievementRecognitions(save: SaveData): SaveData {
  const ids = achievementProgress(save).filter(a => a.pendingRecord).map(a => a.id);
  if (!ids.length) return save;
  return { ...save, achievements: { ...save.achievements, claimed: [...save.achievements.claimed, ...ids] } };
}

export function achievementSummary(save: SaveData) {
  const rows = achievementProgress(save);
  return { total: rows.length, achieved: rows.filter(r => r.achieved).length, recorded: rows.filter(r => r.claimed).length,
    points: rows.reduce((n,r) => n + (r.claimed ? r.points : 0), 0),
    maxPoints: rows.reduce((n,r) => n + r.points, 0),
    claimable: rows.filter(r => r.claimable).length,
    recognitionPending: rows.filter(r => r.pendingRecord).length };
}

export function claimAchievement(save: SaveData, id: string) {
  const item = achievementProgress(save).find(a => a.id === id && a.claimable);
  if (!item) return null;
  const economic = REWARD_ACHIEVEMENTS.find(def => def.id === id);
  if (!economic) return null;
  const { reward } = economic;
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
