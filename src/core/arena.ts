import { arenaRank, arenaSeasonStatus, visitArenaSeason } from './arena-season';
export { arenaRank } from './arena-season';
import { collectionBonus } from './collection';
import { recordActivity } from './activity';
import { recordAchievementBattle } from './achievements';
import config from '../../config/arena.json';
import { makeCombatant, playerFormation, runBattle, type BattleOptions } from './battle';
import { todayKey } from './daily';
import { powerOf } from './progression';
import { mulberry32 } from './rng';
import type { SaveData } from './types';

export const ARENA = config;
export interface ArenaState { date: string; challenges: number; points: number; wins: number; losses: number }
type Opponent = typeof config.tiers[number]['opponents'][number];
type Outcome = 'win' | 'loss';
type Reward = typeof config.rewards.win;

export function newArenaState(): ArenaState {
  return { date: '', challenges: 0, points: config.points.initial, wins: 0, losses: 0 };
}

export function restoreArenaState(value: ArenaState): ArenaState {
  if (!value || typeof value.date !== 'string' || (value.date !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(value.date)) ||
      ![value.challenges, value.points, value.wins, value.losses].every((v) => Number.isSafeInteger(v) && v >= 0) ||
      value.points < config.points.min || value.challenges > config.dailyLimit) throw new Error('竞技场存档格式损坏');
  return { ...value };
}

export function arenaDailyState(state: ArenaState, now: number): ArenaState {
  const date = todayKey(now);
  // 更早的本地日期不刷新次数（例如向后调时钟）。
  return date > state.date ? { ...state, date, challenges: 0 } : { ...state };
}

export function arenaTierForPower(playerPower: number) {
  if (!Number.isFinite(playerPower) || playerPower < 0) throw new Error('竞技场战力参数无效');
  return [...config.tiers].reverse().find((t) => playerPower >= t.minPower) ?? config.tiers[0];
}

export function arenaOpponentPower(opponent: Opponent) {
  return opponent.formation.reduce((sum, m) => sum + powerOf({ id: m.heroId, level: m.level, star: m.star, shards: 0 }), 0);
}

/** UI and settlement share this tier boundary. "Approach" is a hint, never a win prediction. */
export function arenaOpponentChoices(playerPower: number) {
  const tier = arenaTierForPower(playerPower);
  return { tierId: tier.id, opponents: tier.opponents.map(opponent => ({
    opponent, power: arenaOpponentPower(opponent),
    approach: opponent.id === 'grey_banners' ? '进阶试锋：想稳段位可先挑战这一队' : null,
  })) };
}

export function matchArenaOpponent(playerPower: number, seed: number) {
  if (!Number.isSafeInteger(seed)) throw new Error('竞技场匹配参数无效');
  const { tierId, opponents } = arenaOpponentChoices(playerPower);
  const close = opponents.map(({ opponent, power }) => ({ opponent, power }))
    .sort((a, b) => Math.abs(a.power - playerPower) - Math.abs(b.power - playerPower))
    .slice(0, config.match.nearbyCandidates);
  return { tierId, ...close[Math.floor(mulberry32(seed)() * close.length)] };
}

export function arenaEnemyFormation(opponent: Opponent) {
  return opponent.formation.map((member, slot) => makeCombatant(member.heroId, member.level, 'enemy', slot, member.star));
}

export type ArenaSettlement =
  | { ok: false; reason: 'daily_limit' }
  | { ok: true; state: ArenaState; reward: Reward; delta: number; rank: ReturnType<typeof arenaRank> };

export function settleArena(state: ArenaState, outcome: Outcome, now: number): ArenaSettlement {
  const active = arenaDailyState(state, now);
  if (active.challenges >= config.dailyLimit) return { ok: false, reason: 'daily_limit' };
  const won = outcome === 'win';
  const points = Math.max(config.points.min, active.points + (won ? config.points.win : -config.points.loss));
  return {
    ok: true, reward: { ...config.rewards[outcome] }, delta: points - active.points, rank: arenaRank(points),
    state: { ...active, points, challenges: active.challenges + 1, wins: active.wins + Number(won), losses: active.losses + Number(!won) },
  };
}

/** 离线开战 + 结算。UI 消费返回的新存档一次，再播放战报。 */
export function playArena(save: SaveData, now: number, seed: number, opponentId?: string, options?: BattleOptions) {
  if (arenaSeasonStatus(save, now).clockBlocked) return { ok: false, reason: 'clock' } as const;
  if (arenaDailyState(save.arena, now).challenges >= config.dailyLimit) return { ok: false, reason: 'daily_limit' } as const;
  const team = playerFormation(save);
  if (team.length === 0) return { ok: false, reason: 'empty_formation' } as const;
  const collection = collectionBonus(save);
  const power = team.reduce((sum, unit) => sum + powerOf(save.heroes[unit.id], save.artifacts, collection), 0);
  const choices = arenaOpponentChoices(power);
  const picked = opponentId === undefined ? undefined : choices.opponents.find(row => row.opponent.id === opponentId);
  if (opponentId !== undefined && !picked) return { ok: false, reason: 'opponent_unavailable' } as const;
  const match = picked ? { tierId: choices.tierId, opponent: picked.opponent, power: picked.power }
    : matchArenaOpponent(power, seed);
  const result = runBattle(team, arenaEnemyFormation(match.opponent), mulberry32(seed), options);
  const next = { ...save };
  visitArenaSeason(next, now);
  const settlement = settleArena(next.arena, result.win ? 'win' : 'loss', now);
  if (!settlement.ok) return settlement;
  const season = next.arenaSeason!;
  next.arenaSeason = { ...season, matches: season.matches + 1 };
  return {
    ...settlement, match, result,
    save: recordActivity(recordAchievementBattle({ ...next, arena: settlement.state, coins: save.coins + settlement.reward.coins, ingots: save.ingots + settlement.reward.ingots }, result), 'arena', now),
  };
}
