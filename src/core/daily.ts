import { DAILY } from './data';
import type { SaveData } from './types';

export function todayKey(now = Date.now()): string {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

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

export function buyStamina(save: SaveData, now = Date.now()): string | null {
  const { cost, amount, dailyLimit } = DAILY.stamina.buyWithIngots;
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
}

export interface Reward { ingots?: number; coins?: number }

export function applyReward(save: SaveData, reward: Reward) {
  if (reward.ingots) save.ingots += reward.ingots;
  if (reward.coins) save.coins += reward.coins;
}

/** 今日签到，返回奖励；已签返回 null。7 天一循环。 */
export function signIn(save: SaveData, now = Date.now()): Reward | null {
  const today = todayKey(now);
  if (save.signIn.lastDate === today) return null;
  const reward = DAILY.signInRewards[save.signIn.totalDays % DAILY.signInRewards.length] as Reward;
  save.signIn.lastDate = today;
  save.signIn.totalDays++;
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
  applyReward(save, task.reward as Reward);
  return task.reward as Reward;
}
