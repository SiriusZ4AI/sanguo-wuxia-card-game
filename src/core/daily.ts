import { DAILY } from './data';
import type { SaveData } from './types';

import { todayKey } from './day-key';
export { todayKey } from './day-key';
import { syncBattlePass } from './battle-pass-progress';

/** 按时间恢复体力（上限内），返回当前体力。 */
export function refreshStamina(save: SaveData, now = Date.now()): number {
  const { max, regenMinutesPerPoint } = DAILY.stamina;
  if (save.stamina >= max) {
    save.stamina = max;
    save.staminaUpdatedAt = now;
    return save.stamina;
  }
  const gained = Math.floor((now - save.staminaUpdatedAt) / (regenMinutesPerPoint * 60_000));
  if (gained > 0) {
    save.stamina = Math.min(max, save.stamina + gained);
    save.staminaUpdatedAt = save.stamina >= max ? now : save.staminaUpdatedAt + gained * regenMinutesPerPoint * 60_000;
  }
  return save.stamina;
}

export function spendStamina(save: SaveData, cost: number, now = Date.now()): boolean {
  refreshStamina(save, now);
  if (save.stamina < cost) return false;
  if (save.stamina >= DAILY.stamina.max) save.staminaUpdatedAt = now;
  save.stamina -= cost;
  return true;
}

export function buyStamina(save: SaveData, now = Date.now(), extraLimit = 0): string | null {
  const { cost, amount } = DAILY.stamina.buyWithIngots;
  const dailyLimit = DAILY.stamina.buyWithIngots.dailyLimit + extraLimit;
  const today = todayKey(now);
  if (save.staminaBuys.date !== today) save.staminaBuys = { date: today, count: 0 };
  if (save.staminaBuys.count >= dailyLimit) return `今日购买体力已达上限（${dailyLimit} 次）`;
  if (save.ingots < cost) return '元宝不够';
  save.ingots -= cost;
  refreshStamina(save, now);
  save.stamina += amount;
  save.staminaBuys.count++;
  return null;
}

function ensureDaily(save: SaveData, now = Date.now()) {
  const today = todayKey(now);
  if (save.daily.date !== today) save.daily = { date: today, pulls: 0, stages: 0, levelups: 0, claimed: [] };
}

export function recordDaily(save: SaveData, kind: 'pulls' | 'stages' | 'levelups', n = 1, now = Date.now()) {
  ensureDaily(save, now);
  save.daily[kind] += n;
  if (kind !== 'levelups') syncBattlePass(save, now);
}

export interface Reward {
  ingots?: number; coins?: number; stamina?: number;
  /** 招募券 */ tickets?: number;
  /** 自选武将碎片 */ shardChoice?: number;
  /** 神兵材料（历练材料账本） */ artifactMaterials?: number;
  /** 神兵碎片（锻造/升星） */ artifactShards?: number;
  /** 技能书 */ skillBooks?: number;
  /** 装备：指定品质随机件进背包（由 shop 层发放，需要随机源） */
  equip?: { quality: string; count: number };
  title?: string; frame?: string;
}

/** 货币类奖励直接到账；装备/称号/头像框由 shop.grantReward 处理。 */
export function applyReward(save: SaveData, reward: Reward) {
  if (reward.ingots) save.ingots += reward.ingots;
  if (reward.coins) save.coins += reward.coins;
  if (reward.stamina) save.stamina += reward.stamina;
  if (reward.tickets) save.tickets = (save.tickets ?? 0) + reward.tickets;
  if (reward.shardChoice) save.shardChoice = (save.shardChoice ?? 0) + reward.shardChoice;
  if (reward.artifactMaterials && save.expedition) save.expedition.materials += reward.artifactMaterials;
  if (reward.skillBooks) save.skillBooks = (save.skillBooks ?? 0) + reward.skillBooks;
  if (reward.artifactShards) save.artifactShards = (save.artifactShards ?? 0) + reward.artifactShards;
}

/** 今日签到，返回奖励；已签返回 null。7 天一循环。 */
export function signIn(save: SaveData, now = Date.now()): Reward | null {
  const today = todayKey(now);
  if (save.signIn.lastDate === today) return null;
  const reward = DAILY.signInRewards[save.signIn.totalDays % DAILY.signInRewards.length] as Reward;
  save.signIn.lastDate = today;
  save.signIn.totalDays++;
  syncBattlePass(save, now);
  applyReward(save, reward);
  return reward;
}

export function taskProgress(save: SaveData, taskId: string, now = Date.now()): number {
  ensureDaily(save, now);
  if (taskId.startsWith('pull')) return save.daily.pulls;
  if (taskId.startsWith('stage')) return save.daily.stages;
  if (taskId.startsWith('levelup')) return save.daily.levelups;
  return 0;
}

export function claimTask(save: SaveData, taskId: string, now = Date.now()): Reward | null {
  ensureDaily(save, now);
  const task = DAILY.dailyTasks.find((t) => t.id === taskId);
  if (!task || save.daily.claimed.includes(taskId)) return null;
  if (taskProgress(save, taskId, now) < task.target) return null;
  save.daily.claimed.push(taskId);
  syncBattlePass(save, now);
  applyReward(save, task.reward as Reward);
  return task.reward as Reward;
}
