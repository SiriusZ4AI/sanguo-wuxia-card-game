import config from '../../config/stage-stars.json';
import type { BattleResult } from './battle';
import { STAGES } from './data';
import { applyReward, type Reward } from './daily';
import type { SaveData } from './types';

export const THREE_STAR_SWEEP_COPPER_PCT = config.threeStarSweepCopperPct;

export type StageStars = 0 | 1 | 2 | 3;
export interface StageStarProgress {
  best: Partial<Record<string, StageStars>>;
  claimedChests: string[];
}

const STAGE_BY_ID = new Map(STAGES.map((stage) => [stage.id, stage]));
const STAGES_BY_CHAPTER = new Map<number, string[]>();
for (const stage of STAGES) {
  const ids = STAGES_BY_CHAPTER.get(stage.chapter) ?? [];
  ids.push(stage.id);
  STAGES_BY_CHAPTER.set(stage.chapter, ids);
}

const CHESTS: ReadonlyArray<{ id: string; stars: number; reward: Readonly<Reward> }> = config.chests;
const chestKey = (chapter: number, id: string) => `${chapter}:${id}`;

export function restoreStageStars(raw: unknown, cleared: readonly string[]): StageStarProgress {
  const saved = raw && typeof raw === 'object' ? raw as Partial<StageStarProgress> : {};
  const best: StageStarProgress['best'] = {};
  for (const id of new Set(cleared)) {
    if (!STAGE_BY_ID.has(id)) continue;
    const n = saved.best?.[id];
    best[id] = n === 2 || n === 3 ? n : 1;
  }
  const valid = new Set([...STAGES_BY_CHAPTER.keys()].flatMap((chapter) => CHESTS.map((tier) => chestKey(chapter, tier.id))));
  const claimedChests = Array.isArray(saved.claimedChests)
    ? [...new Set(saved.claimedChests.filter((key) => valid.has(key)))]
    : [];
  return { best, claimedChests };
}

export function stageStarRoundLimit(stageId: string): number | undefined {
  const stage = STAGE_BY_ID.get(stageId);
  if (!stage) return undefined;
  return (config.stageRoundLimits as Record<string, number>)[stageId]
    ?? (config.chapterRoundLimits as Record<string, number>)[stage.chapter]
    ?? config.defaultRoundLimit;
}

export function getStageStars(save: SaveData, stageId: string): StageStars {
  return STAGE_BY_ID.has(stageId) && save.clearedStages.includes(stageId) ? (save.stageStars.best[stageId] || 1) : 0;
}

export function stageStarGoal(stageId: string): { kind: 'health' | 'rounds'; target: number; text: string } | undefined {
  const limit = stageStarRoundLimit(stageId);
  if (limit === undefined) return undefined;
  if (config.healthGoalStages.includes(stageId)) {
    const target = config.healthGoalPct;
    return { kind: 'health', target, text: `全队剩余总血量 ≥${target}%` };
  }
  return { kind: 'rounds', target: limit, text: `≤${limit} 回合` };
}

export function stageStarReview(stageId: string, result: BattleResult) {
  const goal = stageStarGoal(stageId);
  if (!goal || !result.win) return { earned: 0 as StageStars, missing: [] as string[] };
  const noLoss = result.playerTeam.length > 0 && result.playerTeam.every(unit => unit.hp > 0)
    && !result.events.some(event => event.hits.some(hit => hit.targetSide === 'player' && !hit.heal && hit.hpAfter === 0));
  const maximum = result.playerTeam.reduce((sum, unit) => sum + unit.maxHp, 0);
  const remaining = result.playerTeam.reduce((sum, unit) => sum + Math.max(0, Math.min(unit.hp, unit.maxHp)), 0);
  const met = goal.kind === 'health'
    ? maximum > 0 && remaining * 100 >= maximum * goal.target
    : result.rounds > 0 && result.rounds <= goal.target;
  const missing = [
    ...(noLoss ? [] : ['有人倒下']),
    ...(met ? [] : [goal.kind === 'health'
      ? `全队剩余血量 ${maximum > 0 ? Math.floor(remaining * 100 / maximum) : 0}%（需 ≥${goal.target}%）`
      : `用了 ${result.rounds} 回合（需 ≤${goal.target}）`]),
  ];
  return { earned: (1 + Number(noLoss) + Number(met)) as StageStars, missing };
}

/** Cleared is the only stage restriction; both sweep actions use this single-run quote. */
export function stageSweepReward(save: SaveData, stageId: string, vipBonusPct = 0) {
  const stage = STAGE_BY_ID.get(stageId);
  const stars = getStageStars(save, stageId);
  if (!stage || !stars) return null;
  const threeStarCopperPct = stars === 3 ? THREE_STAR_SWEEP_COPPER_PCT : 0;
  const starCopper = Math.round(stage.rewards.coins * threeStarCopperPct / 100);
  return {
    coins: Math.round(stage.rewards.coins * (1 + vipBonusPct)) + starCopper,
    ingots: Math.round(stage.rewards.ingots * (1 + vipBonusPct)),
    threeStarCopperPct, starCopper,
  };
}

/** 在普通主线胜利写入 clearedStages 后调用；扫荡、精英和回放不调用。 */
export function recordStageStars(save: SaveData, stageId: string, result: BattleResult) {
  const previous = getStageStars(save, stageId);
  const { earned } = stageStarReview(stageId, result);
  if (!previous || !earned) return { earned: 0 as StageStars, previous, best: previous };
  const best = Math.max(previous, earned) as StageStars;
  save.stageStars.best[stageId] = best;
  return { earned, previous, best };
}

export function chapterStarProgress(save: SaveData, chapter: number) {
  const ids = STAGES_BY_CHAPTER.get(chapter) ?? [];
  const stars = ids.reduce((sum, id) => sum + getStageStars(save, id), 0);
  const maxStars = ids.length * 3;
  const chests = ids.length ? CHESTS.map((tier) => {
    const claimed = save.stageStars.claimedChests.includes(chestKey(chapter, tier.id));
    return { ...tier, reward: { ...tier.reward }, claimed, claimable: !claimed && stars >= tier.stars };
  }) : [];
  return { stars, maxStars, chests };
}

export function claimChapterStarChest(save: SaveData, chapter: number, tierId: string): Reward | null {
  const tier = chapterStarProgress(save, chapter).chests.find((chest) => chest.id === tierId && chest.claimable);
  if (!tier) return null;
  applyReward(save, tier.reward);
  save.stageStars.claimedChests.push(chestKey(chapter, tierId));
  return tier.reward;
}
