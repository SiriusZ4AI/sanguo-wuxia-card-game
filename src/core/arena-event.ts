import eventJson from '../../config/event.json';
import type { SaveData } from './types';

export const EVENT = eventJson.templates[0];

export interface EventState {
  startedAt: number;
  cleared: string[];
  claimedTasks: string[];
  tokens: number;
  exchanged: Record<string, number>;
  dailyClaims: number;
  mainBattles: number;
}

export function eventState(save: SaveData, now = Date.now()): EventState {
  if (!save.event || now - save.event.startedAt > EVENT.durationDays * 86_400_000) {
    save.event = { startedAt: now, cleared: [], claimedTasks: [], tokens: 0, exchanged: {}, dailyClaims: 0, mainBattles: 0 };
  }
  return save.event;
}

export function eventMetric(save: SaveData, metric: string): number {
  const state = eventState(save);
  if (metric === 'eventFirstClears') return state.cleared.length;
  if (metric === 'dailyClaims') return state.dailyClaims;
  if (metric === 'mainClearsOrSweeps') return state.mainBattles;
  return 0;
}

export function claimEventTask(save: SaveData, taskId: string): boolean {
  const state = eventState(save);
  const task = EVENT.tasks.find((t) => t.id === taskId);
  if (!task || state.claimedTasks.includes(taskId)) return false;
  if (eventMetric(save, task.metric) < task.target) return false;
  state.claimedTasks.push(taskId);
  state.tokens += task.reward.tokens;
  save.ingots += task.reward.ingots;
  save.coins += task.reward.coins;
  return true;
}

export function exchangeEvent(save: SaveData, itemId: string): boolean {
  const state = eventState(save);
  const item = EVENT.shop.find((i) => i.id === itemId);
  if (!item) return false;
  if ((state.exchanged[itemId] ?? 0) >= item.limit) return false;
  if (state.tokens < item.tokenCost) return false;
  state.tokens -= item.tokenCost;
  state.exchanged[itemId] = (state.exchanged[itemId] ?? 0) + 1;
  save.ingots += item.reward.ingots;
  save.coins += item.reward.coins;
  return true;
}
