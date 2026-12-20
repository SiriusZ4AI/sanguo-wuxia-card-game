import config from '../../config/activity.json';
import { DAILY } from './data';
import { applyReward } from './daily';
import { todayKey } from './daily';
import type { SaveData } from './types';

export const ACTIVITY = config;
export type ActivityKind = keyof typeof config.sources;
export interface DailyActivityState { date: string; expedition: number; arena: number; claimed: string[] }
export function newActivityState(): DailyActivityState { return { date: '', expedition: 0, arena: 0, claimed: [] }; }

function daily(save: SaveData, date: string): DailyActivityState {
  return save.activity.date >= date ? save.activity : { ...newActivityState(), date };
}

export function activityState(save: SaveData, now = Date.now()) {
  const date = todayKey(now);
  const state = daily(save, date);
  const locked = state.date > date;
  const tasks = save.daily.date === date ? save.daily : null;
  const knownClaims = tasks ? DAILY.dailyTasks.filter(t => tasks.claimed.includes(t.id)).length : 0;
  const values: Record<ActivityKind, number> = {
    signIn: Number(save.signIn.lastDate === date), dailyTask: knownClaims, stage: tasks?.stages ?? 0, recruit: tasks?.pulls ?? 0,
    expedition: locked ? 0 : state.expedition, arena: locked ? 0 : state.arena,
  };
  const sources = (Object.keys(config.sources) as ActivityKind[]).map(kind => {
    const spec = config.sources[kind];
    const count = Math.max(0, Math.min(values[kind], spec.cap));
    return { kind, count, cap: spec.cap, points: count * spec.points };
  });
  const points = Math.min(config.maxPoints, sources.reduce((n, row) => n + row.points, 0));
  return { date, points, maxPoints: config.maxPoints, locked, sources, claimed: locked ? [] : state.claimed.slice(),
    chests: config.chests.map(c => ({ ...c, claimed: !locked && state.claimed.includes(c.id),
      claimable: !locked && points >= c.points && !state.claimed.includes(c.id) })) };
}

/** Sign-in/quest/stage/recruit already derive from daily fields; calling this for them is a harmless no-op. */
export function recordActivity(save: SaveData, kind: ActivityKind, now = Date.now()): SaveData {
  if (kind !== 'arena' && kind !== 'expedition') return save;
  const date = todayKey(now);
  const state = daily(save, date);
  if (state.date > date || state[kind] >= config.sources[kind].cap) return save;
  return { ...save, activity: { ...state, [kind]: state[kind] + 1 } };
}

export function claimActivityChest(save: SaveData, tier: string | number, now = Date.now()) {
  const view = activityState(save, now);
  const chest = view.chests.find(c => (c.id === tier || c.points === tier) && c.claimable);
  if (!chest) return null;
  const state = daily(save, view.date);
  const { reward } = chest;
  const next: SaveData = { ...save, expedition: { ...save.expedition },
    activity: { ...state, claimed: [...state.claimed, chest.id] } };
  applyReward(next, reward);
  return { save: next, reward };
}

export function restoreActivityState(s: DailyActivityState): DailyActivityState {
  if (!s || typeof s.date !== 'string' || (s.date !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(s.date)) ||
    !Array.isArray(s.claimed) || s.claimed.some(id => typeof id !== 'string') ||
    ![s.arena, s.expedition].every(n => Number.isSafeInteger(n) && n >= 0)) throw new Error('活跃度存档无效');
  return { ...s, claimed: [...new Set(s.claimed)] };
}
