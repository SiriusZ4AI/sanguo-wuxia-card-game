import { ARENA, arenaEnemyFormation, arenaOpponentPower, arenaRank } from '../src/core/arena';
import { playerFormation, runBattle, type BattleOptions } from '../src/core/battle';
import { leaderboardPlayerPower } from '../src/core/ai-leaderboard';
import { mulberry32 } from '../src/core/rng';
import type { SaveData } from '../src/core/types';

type Opponent = typeof ARENA.tiers[number]['opponents'][number];
type DayStats = { power: number[]; points: number[]; tierCounts: Record<string, number>;
  wins: Record<string, { weak: number; median: number }>; };
type Mode = 'before' | 'after';
const modes: Mode[] = ['before', 'after'];
const days = [7, 14, 28];
const weakest = (a: Opponent, b: Opponent) => arenaOpponentPower(a) - arenaOpponentPower(b);
const templates = (mode: Mode) => ARENA.tiers.map(tier => ({
  ...tier,
  opponents: tier.opponents.map(o => mode === 'before' && o.id === 'grey_banners'
    ? { ...o, formation: o.formation.map((m, i) => ({ ...m, level: [23, 23, 22, 22, 21][i], star: 3 })) } : o)
    .sort(weakest),
}));
function summary(attempts: number, wins: number) {
  const winRate = wins / attempts;
  return { winRate: +(winRate * 100).toFixed(1), expected: +(winRate * ARENA.points.win - (1 - winRate) * ARENA.points.loss).toFixed(2) };
}
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

export function newArenaBalanceAudit(players: number, seedBase: number, options: BattleOptions) {
  const standings = { before: Array<number>(players).fill(ARENA.points.initial), after: Array<number>(players).fill(ARENA.points.initial) };
  const income = { before: { ingots: 0, coins: 0 }, after: { ingots: 0, coins: 0 } };
  const dayStats = { before: new Map<number, DayStats>(), after: new Map<number, DayStats>() };
  const configs = { before: templates('before'), after: templates('after') };
  const enemy = { before: new Map(configs.before.flatMap(t => t.opponents.map(o => [o.id, arenaEnemyFormation(o)]))),
    after: new Map(configs.after.flatMap(t => t.opponents.map(o => [o.id, arenaEnemyFormation(o)]))) };

  function record(snapshot: SaveData, p: number, day: number) {
    const power = leaderboardPlayerPower(snapshot);
    const party = playerFormation(snapshot);
    if (!party.length) throw new Error('竞技复核阵容为空');
    const paid = { before: { coins: 0, ingots: 0 }, after: { coins: 0, ingots: 0 } };
    for (const mode of modes) {
      const tiers = configs[mode];
      const currentTier = [...tiers].reverse().find(t => power >= t.minPower) ?? tiers[0];
      const fight = (opponentId: string, attempt: number) => {
        const seed = (seedBase ^ Math.imul(p * 64 + day * 2 + attempt + 1, 16381)) >>> 0;
        return runBattle(party.map(u => ({ ...u })), enemy[mode].get(opponentId)!.map(u => ({ ...u })), mulberry32(seed), options).win;
      };
      for (let attempt = 0; attempt < 2; attempt++) {
        const win = fight(currentTier.opponents[0].id, attempt);
        standings[mode][p] = Math.max(ARENA.points.min, standings[mode][p] + (win ? ARENA.points.win : -ARENA.points.loss));
        const reward = ARENA.rewards[win ? 'win' : 'loss'];
        income[mode].ingots += reward.ingots;
        income[mode].coins += reward.coins;
        paid[mode].coins += reward.coins;
        paid[mode].ingots += reward.ingots;
      }
      if (!days.includes(day)) continue;
      const row = dayStats[mode].get(day) ?? { power: [], points: [], tierCounts: {}, wins: {} };
      row.power.push(power);
      row.points.push(standings[mode][p]);
      row.tierCounts[currentTier.id] = (row.tierCounts[currentTier.id] ?? 0) + 1;
      for (const tier of tiers) {
        const wins = row.wins[tier.id] ?? { weak: 0, median: 0 };
        wins.weak += Number(fight(tier.opponents[0].id, 0));
        wins.median += Number(fight(tier.opponents[1].id, 0));
        row.wins[tier.id] = wins;
      }
      dayStats[mode].set(day, row);
    }
    return paid;
  }

  function report() {
    return Object.fromEntries(modes.map(mode => [mode, {
      income: { coins: income[mode].coins / players, ingots: income[mode].ingots / players },
      readings: days.map(day => {
        const s = dayStats[mode].get(day)!;
        const points = median(s.points);
        return { day, power: median(s.power), points, rank: arenaRank(points).label, tiers: s.tierCounts,
          matches: Object.fromEntries(Object.entries(s.wins).map(([tier, row]) => [tier, {
            weak: summary(players, row.weak), median: summary(players, row.median),
          }])) };
      })
    }]));
  }

  return { record, report };
}
