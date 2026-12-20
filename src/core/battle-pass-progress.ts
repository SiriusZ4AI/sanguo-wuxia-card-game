import config from '../../config/battle-pass.json';
import { ACTIVITY, activityScore } from './activity-score';
import { todayKey } from './day-key';
import type { SaveData } from './types';

export const BATTLE_PASS = config;
const DAY_MS = 86_400_000;
const epochDay = Date.parse(`${config.anchorMonday}T00:00:00Z`) / DAY_MS;
export const BATTLE_PASS_MAX_XP = config.xpPerLevel * config.levels.length;

export interface BattlePassProgress {
  season: number;
  xp: number;
  lastDate: string;
  lastPoints: number;
  paidUnlocked: boolean;
  claimedFree: number[];
  claimedPaid: number[];
}

export function battlePassCalendar(now: number) {
  const date = todayKey(now);
  const day = Date.parse(`${date}T00:00:00Z`) / DAY_MS;
  const season = Math.floor((day - epochDay) / config.seasonDays);
  const startDay = epochDay + Math.max(0, season) * config.seasonDays;
  const localMidnight = (civilDay: number) => {
    const utc = new Date(civilDay * DAY_MS);
    return +new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
  };
  return { date, season, startsAt: localMidnight(startDay), endsAt: localMidnight(startDay + config.seasonDays) };
}

const blank = (season: number): BattlePassProgress => ({
  season, xp: 0, lastDate: '', lastPoints: 0, paidUnlocked: false, claimedFree: [], claimedPaid: [],
});

export function restoreBattlePass(raw: unknown): BattlePassProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const state = raw as Partial<BattlePassProgress>;
  const { season, xp, lastDate, lastPoints, paidUnlocked } = state;
  if (typeof season !== 'number' || !Number.isSafeInteger(season)
    || typeof xp !== 'number' || !Number.isSafeInteger(xp) || xp < 0
    || typeof lastDate !== 'string' || (lastDate !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(lastDate))
    || typeof lastPoints !== 'number' || !Number.isSafeInteger(lastPoints) || lastPoints < 0) return null;
  const validClaims = (claims: unknown): number[] => Array.isArray(claims)
    ? [...new Set(claims.filter((n) => Number.isInteger(n) && n >= 1 && n <= config.levels.length))]
    : [];
  return {
    season, xp: Math.min(xp, BATTLE_PASS_MAX_XP), lastDate,
    lastPoints: Math.min(lastPoints, ACTIVITY.maxPoints), paidUnlocked: paidUnlocked === true,
    claimedFree: validClaims(state.claimedFree), claimedPaid: validClaims(state.claimedPaid),
  };
}

/** 仅记录该本地日活跃积分新增的差量；状态可投影但查询不落盘。 */
export function projectBattlePass(save: SaveData, now = Date.now()) {
  const calendar = battlePassCalendar(now);
  const stored = save.battlePass;
  const activity = activityScore(save, calendar.date);
  const blocked = !Number.isFinite(calendar.season) || calendar.season < 0 || activity.locked
    || (!!stored && (stored.season > calendar.season || stored.lastDate > calendar.date));
  const current = stored?.season === calendar.season ? stored : blank(calendar.season);
  if (blocked) return { ...calendar, progress: current, activityPoints: 0, blocked };
  const previous = current.lastDate === calendar.date ? current.lastPoints : 0;
  const points = Math.max(previous, activity.points);
  const progress = current.lastDate === calendar.date && previous === points ? current : {
    ...current, lastDate: calendar.date, lastPoints: points,
    xp: Math.min(BATTLE_PASS_MAX_XP, current.xp + (points - previous) * config.xpPerPoint),
  };
  return { ...calendar, progress, activityPoints: activity.points, blocked };
}

/** 现有活动来源结算后自动调用，调用方照常持久化。 */
export function syncBattlePass(save: SaveData, now = Date.now()) {
  const view = projectBattlePass(save, now);
  if (!view.blocked) save.battlePass = view.progress;
  return save;
}
