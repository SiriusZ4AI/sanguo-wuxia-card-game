import config from '../../config/weekend-dungeon.json';
import { getHighestClearedChapter } from './achievements';
import { enemyFormation, playerFormation, runBattle, type BattleOptions } from './battle';
import { applyReward, type Reward } from './daily';
import { todayKey } from './day-key';
import { mulberry32 } from './rng';
import { spendStamina, staminaStatus } from './stamina';
import type { SaveData } from './types';

export const WEEKEND_DUNGEON = config;
type Route = typeof config.routes[number];
export type WeekendDungeonProgress = { week: string; lastDate: string; used: number; clearedRoute: string | null };

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const civilDay = (key: string) => {
  if (!datePattern.test(key)) return NaN;
  const utc = new Date(key + 'T00:00:00Z');
  if (!Number.isFinite(+utc) || utc.toISOString().slice(0, 10) !== key) return NaN;
  return +utc / 86_400_000;
};
const toKey = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);
const localMidnight = (day: number) => {
  const d = new Date(day * 86_400_000);
  return +new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};

export function weekendCalendar(now: number) {
  const d = new Date(now);
  const date = todayKey(now);
  const day = civilDay(date);
  if (!Number.isFinite(day)) return null;
  const elapsed = (d.getDay() + 6) % 7;
  const monday = day - elapsed;
  return { date, week: toKey(monday), isWeekend: elapsed >= 5,
    opensAt: localMidnight(monday + 5), closesAt: localMidnight(monday + 7),
    nextOpensAt: localMidnight(monday + (elapsed >= 5 ? 12 : 5)) };
}

export function restoreWeekendDungeon(raw: unknown): WeekendDungeonProgress | null {
  if (raw == null) return null;
  const { week, lastDate, used, clearedRoute } = raw as WeekendDungeonProgress;
  if (typeof week !== 'string' || typeof lastDate !== 'string' || !Number.isFinite(civilDay(week)) ||
    !Number.isFinite(civilDay(lastDate)) || (civilDay(week) + 3) % 7 !== 0 ||
    civilDay(lastDate) < civilDay(week) || civilDay(lastDate) >= civilDay(week) + 7 ||
    !Number.isSafeInteger(used) || used < 0 || used > config.attemptsPerWeek ||
    (used > 0 && civilDay(lastDate) < civilDay(week) + 5) ||
    (clearedRoute !== null && (!used || !config.routes.some(r => r.id === clearedRoute)))) {
    throw new Error('周常副本存档无效');
  }
  return { week, lastDate, used, clearedRoute };
}

function project(save: SaveData, now: number) {
  const calendar = weekendCalendar(now);
  const previous = save.weekendDungeon;
  const unlocked = getHighestClearedChapter(save.clearedStages) >= config.unlockChapter;
  const clockBlocked = !calendar || now < save.createdAt || (!!previous && previous.lastDate > calendar.date);
  const current: WeekendDungeonProgress | null = calendar && !clockBlocked
    ? previous?.week === calendar.week ? previous : { week: calendar.week, lastDate: calendar.date, used: 0, clearedRoute: null }
    : null;
  const open = unlocked && !clockBlocked && !!calendar?.isWeekend;
  const used = current?.used ?? 0;
  const claimedRoute = current?.clearedRoute ?? null;
  const attemptsLeft = claimedRoute ? 0 : config.attemptsPerWeek - used;
  const remaining = open ? attemptsLeft : 0;
  const canAfford = staminaStatus(save, now).total >= config.staminaCost;
  return { current, view: { calendar, unlocked, clockBlocked, open, used, claimedRoute, attemptsLeft, remaining,
    staminaCost: config.staminaCost, maxAttempts: config.attemptsPerWeek, unlockChapter: config.unlockChapter,
    canAfford, canChallenge: remaining > 0 && canAfford, hasRedDot: false,
    routes: config.routes.map((r) => ({ ...r, enemies: [...r.enemies], reward: { ...r.reward } as Reward })) } };
}

/** Read-only; UI can display time, formation and rations without writing. */
export function weekendDungeonStatus(save: SaveData, now = Date.now()) {
  return project(save, now).view;
}

/** Mark the newest civil date observed on the weekend screen, including a closed weekday. */
export function visitWeekendDungeon(save: SaveData, now = Date.now()): boolean {
  const { current, view } = project(save, now);
  if (!view.unlocked || !current || !view.calendar || save.weekendDungeon?.lastDate === view.calendar.date) return false;
  save.weekendDungeon = { ...current, lastDate: view.calendar.date };
  return true;
}

function routeSeed(week: string, route: Route, attempt: number) {
  let seed = Number(week.replace(/-/g, '')) + attempt;
  for (const c of route.id) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) | 0;
  return seed;
}

type Reason = 'invalid_route' | 'locked' | 'closed' | 'clock' | 'stale' | 'cleared' | 'attempt_limit' | 'empty_formation' | 'stamina';
const reject = (reason: Reason) => ({ ok: false, reason } as const);
type WeekendRequest = { routeId: string; week: string; expectedUsed: number };

export function challengeWeekendDungeon(save: SaveData, request: WeekendRequest, now = Date.now(), options?: BattleOptions) {
  const { current, view } = project(save, now);
  const route = config.routes.find(r => r.id === request.routeId);
  if (!route) return reject('invalid_route');
  if (!view.unlocked) return reject('locked');
  if (view.clockBlocked || !current || !view.calendar) return reject('clock');
  if (!view.open) return reject('closed');
  if (request.week !== current.week || request.expectedUsed !== current.used) return reject('stale');
  if (view.claimedRoute) return reject('cleared');
  if (!view.remaining) return reject('attempt_limit');
  const party = playerFormation(save);
  if (!party.length) return reject('empty_formation');
  const next = { ...save };
  if (!spendStamina(next, config.staminaCost, now)) return reject('stamina');
  const battle = runBattle(party, enemyFormation(route.enemies, route.enemyLevel),
    mulberry32(routeSeed(current.week, route, current.used)), options);
  next.weekendDungeon = { ...current, lastDate: view.calendar.date, used: current.used + 1, clearedRoute: battle.win ? route.id : null };
  const reward = battle.win ? { ...route.reward } as Reward : null;
  if (reward) applyReward(next, reward, now);
  return { ok: true, won: battle.win, save: next, reward, battle } as const;
}
