import arena from '../../config/arena.json';
import config from '../../config/arena-season.json';
import { applyReward, type Reward } from './daily';
import { todayKey } from './day-key';
import type { SaveData } from './types';

export const ARENA_SEASON = config;
type RankId = keyof typeof config.rewards;
if (Object.keys(config.rewards).length !== arena.ranks.length
    || arena.ranks.some(({ id }) => !Object.hasOwn(config.rewards, id))
    || !Number.isSafeInteger(config.minimumMatches) || config.minimumMatches < 1 || config.minimumMatches > arena.dailyLimit * 7
    || !Number.isSafeInteger(config.retainPercentAboveStarter) || config.retainPercentAboveStarter < 0 || config.retainPercentAboveStarter > 100) {
  throw new Error('竞技赛季配置无效');
}
type Ledger = Pick<SaveData, 'arena' | 'arenaSeason' | 'createdAt'>;
type Receipt = { season: string; points: number; matches: number; claimed: boolean };
export type ArenaSeasonProgress = { season: string; lastDate: string; matches: number; previous: Receipt | null };

const DAY = 86400000;
function civil(key: unknown) {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return NaN;
  const date = new Date(key + 'T00:00:00.000Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === key ? +date / DAY : NaN;
}
const keyAt = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
function localMidnight(day: number) {
  const iso = keyAt(day);
  return +new Date(iso + 'T00:00:00');
}
function calendar(now: number) {
  const date = todayKey(now);
  const day = civil(date);
  if (!Number.isFinite(day)) return null;
  const monday = day - ((new Date(now).getDay() + 6) % 7);
  return { date, season: keyAt(monday), startsAt: localMidnight(monday), endsAt: localMidnight(monday + 7) };
}
export function arenaRank(points: number) {
  return [...arena.ranks].reverse().find((rank) => points >= rank.minPoints) ?? arena.ranks[0];
}
const matchCountOK = (n: number) => Number.isSafeInteger(n) && n >= 0 && n <= arena.dailyLimit * 7;
const validPoints = (n: number) => Number.isSafeInteger(n) && n >= arena.points.min;

export function restoreArenaSeason(raw: unknown): ArenaSeasonProgress | null {
  if (raw == null) return null;
  const { season, lastDate, matches, previous } = raw as ArenaSeasonProgress;
  const start = civil(season);
  const seen = civil(lastDate);
  if (!Number.isFinite(start) || (start + 3) % 7 !== 0 || !(seen >= start && seen < start + 7)
    || !matchCountOK(matches)
    || (previous !== null && (!previous || typeof previous.claimed !== 'boolean'
      || civil(previous.season) !== start - 7 || !validPoints(previous.points) || !matchCountOK(previous.matches)
      || previous.matches < config.minimumMatches))) throw new Error('竞技赛季存档格式损坏');
  return { season, lastDate, matches, previous: previous && { ...previous } };
}

export function retainedArenaPoints(points: number) {
  if (points <= arena.points.initial) return points;
  const rankIndex = arena.ranks.indexOf(arenaRank(points));
  const floor = arena.ranks[Math.max(0, rankIndex - 1)].minPoints;
  return Math.max(floor, arena.points.initial + Math.floor((points - arena.points.initial) * config.retainPercentAboveStarter / 100));
}

function project(save: Ledger, now: number) {
  const week = calendar(now);
  const old = save.arenaSeason;
  let points = save.arena.points;
  if (!week || now < save.createdAt || week.date < (old?.lastDate ?? '') || week.date < save.arena.date)
    return { week, progress: old, points, clockBlocked: true };
  if (!old) return { week, points, clockBlocked: false, progress: { season: week.season, lastDate: week.date, matches: 0, previous: null } };
  if (old.season === week.season)
    return { week, points, clockBlocked: false, progress: { ...old, lastDate: week.date } };
  const adjacent = civil(week.season) === civil(old.season) + 7;
  const previous = adjacent && old.matches >= config.minimumMatches
    ? { season: old.season, points, matches: old.matches, claimed: false } : null;
  if (old.matches > 0) points = retainedArenaPoints(points);
  return { week, points, clockBlocked: false, progress: { season: week.season, lastDate: week.date, matches: 0, previous } };
}

function rewardOf(points: number): Reward {
  return { ...config.rewards[arenaRank(points).id as RankId] };
}

/** Read-only projection; no rewards are granted when a week rolls over. */
export function arenaSeasonStatus(save: Ledger, now = Date.now()) {
  const { week, progress, points, clockBlocked } = project(save, now);
  const previous = progress?.previous;
  const claimable = !clockBlocked && !!previous && !previous.claimed;
  const bounds = progress ? civil(progress.season) : NaN;
  return {
    season: progress?.season ?? week?.season ?? null,
    startsAt: Number.isFinite(bounds) ? localMidnight(bounds) : week?.startsAt ?? null,
    endsAt: Number.isFinite(bounds) ? localMidnight(bounds + 7) : week?.endsAt ?? null,
    points, rank: arenaRank(points), matches: progress?.matches ?? 0, minimumMatches: config.minimumMatches,
    currentReward: rewardOf(points), nextStartPoints: progress?.matches ? retainedArenaPoints(points) : points,
    previous: previous ? { ...previous, rank: arenaRank(previous.points), reward: rewardOf(previous.points), claimable } : null,
    clockBlocked, hasRedDot: claimable,
  };
}

/** For entering the arena and for the battle/claim transaction. Persist only if this returns true. */
export function visitArenaSeason(save: Ledger, now = Date.now()) {
  const { progress, points, clockBlocked } = project(save, now);
  if (clockBlocked || !progress || save.arenaSeason?.lastDate === progress.lastDate) return false;
  save.arenaSeason = progress;
  if (save.arena.points !== points) save.arena = { ...save.arena, points };
  return true;
}

export function claimArenaSeason(save: SaveData, expectedSeason: string, now = Date.now()) {
  const view = arenaSeasonStatus(save, now);
  if (view.clockBlocked) return { ok: false, reason: 'clock' } as const;
  if (!view.previous) {
    const expired = view.season && civil(expectedSeason) < civil(view.season) - 7;
    return expired ? { ok: false, reason: 'stale' } as const : { ok: false, reason: 'no_settlement' } as const;
  }
  if (view.previous.season !== expectedSeason) return { ok: false, reason: 'stale' } as const;
  if (view.previous.claimed) return { ok: false, reason: 'claimed' } as const;
  const next = { ...save };
  visitArenaSeason(next, now);
  const progress = next.arenaSeason!;
  next.arenaSeason = { ...progress, previous: { ...progress.previous!, claimed: true } };
  applyReward(next, view.previous.reward, now);
  return { ok: true, save: next, season: expectedSeason, reward: view.previous.reward } as const;
}
