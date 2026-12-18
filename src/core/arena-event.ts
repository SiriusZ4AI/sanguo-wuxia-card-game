import arenaJson from '../../config/arena.json';
import eventJson from '../../config/event.json';
import { todayKey } from './daily';
import type { SaveData } from './types';

export const ARENA = arenaJson;
export const EVENT = eventJson.templates[0];

export interface ArenaState { points: number; date: string; usedToday: number }
export interface EventState {
  startedAt: number;
  cleared: string[];
  claimedTasks: string[];
  tokens: number;
  exchanged: Record<string, number>;
  dailyClaims: number;
  mainBattles: number;
}

export function arenaState(save: SaveData, now = Date.now()): ArenaState {
  if (!save.arena) save.arena = { points: ARENA.points.initial, date: todayKey(now), usedToday: 0 };
  if (save.arena.date !== todayKey(now)) { save.arena.date = todayKey(now); save.arena.usedToday = 0; }
  return save.arena;
}

export function arenaRank(points: number): string {
  let label = ARENA.ranks[0].label;
  for (const r of ARENA.ranks) if (points >= r.minPoints) label = r.label;
  return label;
}

export function arenaOpponents(teamPower: number) {
  const tier = [...ARENA.tiers].reverse().find((t) => teamPower >= t.minPower) ?? ARENA.tiers[0];
  return tier.opponents;
}

export function settleArena(save: SaveData, win: boolean, now = Date.now()): { pointsDelta: number; ingots: number; coins: number } {
  const state = arenaState(save, now);
  state.usedToday++;
  const reward = win ? ARENA.rewards.win : ARENA.rewards.loss;
  const delta = win ? ARENA.points.win : -ARENA.points.loss;
  state.points = Math.max(ARENA.points.min, state.points + delta);
  save.ingots += reward.ingots;
  save.coins += reward.coins;
  return { pointsDelta: delta, ingots: reward.ingots, coins: reward.coins };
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
