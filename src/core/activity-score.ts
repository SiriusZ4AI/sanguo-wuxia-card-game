import config from '../../config/activity.json';
import { DAILY } from './data';
import type { SaveData } from './types';

export const ACTIVITY = config;
export type ActivityKind = keyof typeof config.sources;

/** 活跃度宝箱、界面及战令共用此计算，不另外维护来源计数。 */
export function activityScore(save: SaveData, date: string) {
  const locked = save.activity.date > date;
  const sameDay = save.activity.date === date;
  const tasks = save.daily.date === date ? save.daily : null;
  const knownClaims = tasks ? DAILY.dailyTasks.filter((task) => tasks.claimed.includes(task.id)).length : 0;
  const values: Record<ActivityKind, number> = {
    signIn: Number(save.signIn.lastDate === date), dailyTask: knownClaims,
    stage: tasks?.stages ?? 0, recruit: tasks?.pulls ?? 0,
    expedition: sameDay ? save.activity.expedition : 0,
    arena: sameDay ? save.activity.arena : 0,
  };
  const sources = (Object.keys(config.sources) as ActivityKind[]).map((kind) => {
    const spec = config.sources[kind];
    const count = Math.max(0, Math.min(values[kind], spec.cap));
    return { kind, count, cap: spec.cap, points: count * spec.points };
  });
  const points = Math.min(config.maxPoints, sources.reduce((sum, row) => sum + row.points, 0));
  return { points, sources, locked };
}
