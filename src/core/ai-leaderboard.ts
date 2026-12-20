import config from '../../config/ai-leaderboard.json';
import tower from '../../config/tower.json';
import { AI_ROSTER } from './ai-roster';
import { ARENA, arenaRank } from './arena';
import { collectionBonus } from './collection';
import { todayKey } from './day-key';
import { powerOf } from './progression';
import { mulberry32 } from './rng';
import type { SaveData } from './types';

export type AiBoard = 'power' | 'tower' | 'arena';
export const AI_BOARDS = ['power', 'tower', 'arena'] as const;
export const AI_LEADERBOARD = config;
const DAY_MS = 86_400_000;
const dateIndex = (key: string) => Date.parse(key + 'T00:00:00Z') / DAY_MS;

export function restoreLeaderboardDate(value: unknown): string {
  if (value === '' || value == null) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(dateIndex(value)) &&
    new Date(dateIndex(value) * DAY_MS).toISOString().slice(0, 10) === value) return value;
  throw new Error('江湖榜存档日期无效');
}

function calendar(save: SaveData, now: number) {
  const born = todayKey(save.createdAt);
  const date = todayKey(now);
  const last = save.leaderboardDate || born;
  const frozen = !Number.isFinite(dateIndex(date)) || date < born || date < last;
  const effectiveDate = frozen ? (last > born ? last : born) : date;
  return { effectiveDate, frozen, day: Math.max(0, dateIndex(effectiveDate) - dateIndex(born)) };
}

/** Marks a civil-date high-water on entering/resuming the board. No daily simulation state. */
export function visitAiLeaderboard(save: SaveData, now = Date.now()) {
  const c = calendar(save, now);
  if (c.frozen || c.effectiveDate === save.leaderboardDate) return false;
  save.leaderboardDate = c.effectiveDate;
  return true;
}

function scaleAt(values: number[], day: number, proficiency: number, pace: number): number {
  const adjusted = Math.max(0, Math.min(config.days.at(-1)!, day * pace));
  let i = config.days.findIndex(a => a >= adjusted);
  if (i < 1) i = 1;
  const ratio = (adjusted - config.days[i - 1]) / (config.days[i] - config.days[i - 1]);
  return Math.round((values[i - 1] + (values[i] - values[i - 1]) * ratio) * proficiency);
}

const arenaTemplateTiers = new Map(ARENA.tiers.map(t => [t.id, t.opponents]));

export function aiProfilesAtAge(createdAt: number, day: number) {
  return AI_ROSTER.map((identity, i) => {
    // Separate stable pace and aptitude per discipline. Curves cross as specialties mature;
    // nothing is rerolled at midnight and no value is based on the user's strength.
    const band = config.bands[Math.min(config.bands.length - 1, Math.floor(i * config.bands.length / AI_ROSTER.length))];
    const rng = mulberry32((Math.trunc(createdAt) | 0) ^ Math.imul(i + 1, 48271));
    const stat = (key: AiBoard) => scaleAt(band[key], day, .86 + .29 * rng(), .78 + .45 * rng());
    const power = stat('power');
    const towerFloor = Math.min(tower.floors.length, stat('tower'));
    const arena = Math.max(ARENA.points.min, stat('arena'));
    const options = arenaTemplateTiers.get(band.arenaTier)!;
    const template = options[Math.floor(rng() * options.length)];
    return { ...identity, band: band.id, power, tower: towerFloor, arena,
      template: { id: template.id, name: template.name,
        heroIds: template.formation.map(m => m.heroId) } };
  });
}

export function leaderboardPlayerPower(save: Pick<SaveData, 'heroes' | 'formation' | 'artifacts'>) {
  const collected = collectionBonus(save);
  const ids = new Set(save.formation.filter((id): id is string => !!id && Object.hasOwn(save.heroes, id)));
  return [...ids].reduce((sum, id) => sum + powerOf(save.heroes[id], save.artifacts, collected), 0);
}

/** Returns fresh objects and has no rewards, networking, matchmaking or write effects. */
export function aiLeaderboardStatus(save: SaveData, now = Date.now()) {
  const c = calendar(save, now);
  const ai = aiProfilesAtAge(save.createdAt, c.day);
  const player = { id: 'player', name: '你', band: null, template: null,
    power: leaderboardPlayerPower(save), tower: save.towerCleared ?? 0, arena: save.arena.points };
  const board = (key: AiBoard) => {
    const rows = [...ai, player].map(row => ({ id: row.id, name: row.name, band: row.band,
      template: row.template ? { ...row.template, heroIds: [...row.template.heroIds] } : null,
      value: row[key], isPlayer: row.id === 'player', division: key === 'arena' ? arenaRank(row.arena).label : null }))
      .sort((a, b) => b.value - a.value || Number(b.isPlayer) - Number(a.isPlayer) || a.id.localeCompare(b.id))
      .map((entry, index) => ({ ...entry, rank: index + 1 }));
    const position = rows.findIndex(r => r.isPlayer);
    const ahead = rows[position - 1] ?? null;
    return { rows, playerRank: position + 1, player: rows[position], ahead,
      behind: rows[position + 1] ?? null, gapToPass: ahead ? ahead.value - rows[position].value : 0 };
  };
  return { ...c, label: '单机模拟 · 非真实玩家', aiCount: ai.length, hasRedDot: false, hasRewards: false,
    boards: { power: board('power'), tower: board('tower'), arena: board('arena') } };
}
