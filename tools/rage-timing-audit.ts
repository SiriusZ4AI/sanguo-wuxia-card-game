// TZ=Asia/Tokyo node --import tsx tools/rage-timing-audit.ts
import { BATTLE_RAGE, makeCombatant, runBattle, stageEnemyFormation, type BattleResult, type Combatant } from '../src/core/battle';
import { BALANCE, STAGES } from '../src/core/data';
import { mulberry32 } from '../src/core/rng';
import { hitGainArms } from './rage-hit-gain-study';

declare const process: { argv: string[] };
const hitStudy = process.argv.includes('--hit-gain-study');

type Side = Combatant['side'];
type Outcome = Side | 'timeout' | 'draw';
type EarlyCast = { id: string; slot: number; heals: boolean; controls: boolean; multiTarget: boolean; hitsTaken: number };

function measure(result: BattleResult) {
  const sides: Side[] = ['player', 'enemy'];
  const teams = { player: result.playerTeam, enemy: result.enemyTeam };
  const hp = new Map([...result.playerTeam, ...result.enemyTeam].map(u => [`${u.side}:${u.slot}`, u.maxHp]));
  const eligible = { player: false, enemy: false };
  const damage = { player: 0, enemy: 0 };
  const casts: Record<Side, number[]> = { player: [], enemy: [] };
  const totalHp = Object.fromEntries(sides.map(s => [s, teams[s].reduce((n, u) => n + u.maxHp, 0)]));
  const early: Record<Side, EarlyCast[]> = { player: [], enemy: [] };
  const seenCast = new Set<string>();
  const hitsTaken = new Map<string, number>();
  let round = 1;
  const sample = () => {
    const metrics = (s: Side) => teams[s].reduce(([remaining, alive], u) => {
      const v = hp.get(`${s}:${u.slot}`)!;
      return [remaining + v, alive + Number(v > 0)];
    }, [0, 0]);
    const [p, pAlive] = metrics('player'), [e, eAlive] = metrics('enemy');
    if (pAlive && eAlive) {
      const pRatio = p / totalHp.player, eRatio = e / totalHp.enemy;
      eligible.player ||= pRatio <= 0.30 && eRatio - pRatio >= 0.25;
      eligible.enemy ||= eRatio <= 0.30 && pRatio - eRatio >= 0.25;
    }
  };
  for (const event of result.events) {
    if (event.round > round) sample();
    round = event.round;
    if (event.skill && event.kind !== 'combo') {
      casts[event.actorSide].push(round);
      if (hitStudy) {
        const actor = `${event.actorSide}:${event.actorSlot}`;
        if (round === 2 && !seenCast.has(actor)) early[event.actorSide].push({
          id: event.actorId, slot: event.actorSlot,
          heals: event.hits.some(h => h.heal),
          controls: event.signature?.effects.some(effect => effect.kind === 'slow') ?? false,
          multiTarget: new Set(event.hits.filter(h => !h.heal && h.targetSide !== event.actorSide).map(h => h.targetSlot)).size >= 2,
          hitsTaken: hitsTaken.get(actor) ?? 0,
        });
        seenCast.add(actor);
      }
    }
    const credited = new Set<string>();
    for (const hit of event.hits) {
      const slot = `${hit.targetSide}:${hit.targetSlot}`;
      const before = hp.get(slot)!;
      if (!hit.heal && hit.targetSide !== event.actorSide)
        damage[event.actorSide] += Math.max(0, before - hit.hpAfter);
      if (hitStudy && event.kind !== 'combo' && !hit.heal && hit.targetSide !== event.actorSide &&
          before > hit.hpAfter && hit.hpAfter > 0 && !credited.has(slot)) {
        credited.add(slot);
        hitsTaken.set(slot, (hitsTaken.get(slot) ?? 0) + 1);
      }
      hp.set(slot, hit.hpAfter);
    }
  }
  const pAlive = teams.player.some(u => u.hp > 0), eAlive = teams.enemy.some(u => u.hp > 0);
  const winner: Outcome = pAlive && eAlive ? 'timeout' : pAlive ? 'player' : eAlive ? 'enemy' : 'draw';
  return { winner, eligible, damage, casts, early, rounds: result.rounds };
}

const SEEDS = Array.from({ length: 200 }, (_, i) => 10000 + i);
const high = ['zhangfei', 'guanyu', 'xiaoqiao', 'zhaoyun', 'caocao'] as const;
const cases = [
  { stage: '1-3', level: 2, lineup: ['zhangfei', 'zhaoyun', 'xiaoqiao'], label: '初始三人' },
  { stage: '1-8', level: 5, lineup: ['zhangfei', 'zhaoyun', 'xiaoqiao', 'yuanshao', 'caoren'], label: '五人带治疗' },
  { stage: '1-8', level: 5, lineup: ['zhangfei', 'zhaoyun', 'weiyan', 'yuanshao', 'caoren'], label: '五人无治疗' },
  { stage: '2-8', level: 15, lineup: ['zhangfei', 'zhaoyun', 'xiaoqiao', 'yuanshao', 'caoren'], label: '中段五人' },
  { stage: '3-8', level: 23, lineup: ['zhangfei', 'zhaoyun', 'xiaoqiao', 'yuanshao', 'caoren'], label: '中段五人' },
  { stage: '2-8', level: 13, lineup: high, label: '中段高配' },
  { stage: '3-8', level: 24, lineup: high, label: '中段高配' },
  { stage: '4-8', level: 24, lineup: high, label: '后段高配' },
  { stage: '6-8', level: 30, lineup: high, label: '末章高配双三星' },
  { stage: '6-8', level: 30, lineup: ['zhangfei', 'zhaoyun', 'xiaoqiao', 'yuanshao', 'caoren'], label: '末章平配双三星' },
] as const;
type Measurement = ReturnType<typeof measure>;
const rounded = (n: number) => Number(n.toFixed(2));
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
function summarize(rows: Measurement[]) {
  const count = (winner: Outcome) => rows.filter(r => r.winner === winner).length;
  const bucket = (r: number) => r <= 4 ? String(r) : r <= 9 ? '5–9' : '10+';
  const hist = (rounds: number[]) => Object.fromEntries(['1', '2', '3', '4', '5–9', '10+'].map(b => [b, rounds.filter(r => bucket(r) === b).length]));
  return {
    wins: count('player'), losses: count('enemy'), timeout: count('timeout'), draws: count('draw'),
    rounds: rounded(mean(rows.map(r => r.rounds))),
    sides: Object.fromEntries((['player', 'enemy'] as const).map(s => {
      const damages = rows.map(r => r.damage[s]), average = mean(damages);
      const firstCasts = rows.flatMap(r => r.casts[s].slice(0, 1));
      const casts = rows.flatMap(r => r.casts[s]);
      return [s, {
        vulnerable: rows.filter(r => r.eligible[s]).length,
        comebacks: rows.filter(r => r.eligible[s] && r.winner === s).length,
        avgCasts: rounded(casts.length / rows.length), firstCast: hist(firstCasts), noCast: rows.length - firstCasts.length,
        allCasts: hist(casts), damageAvg: rounded(average),
        damageVariance: rounded(mean(damages.map(v => (v - average) ** 2))),
      }];
    })),
  };
}

function earlyBreakdown(rows: Measurement[]) {
  return Object.fromEntries((['player', 'enemy'] as const).map(side => {
    const events = rows.flatMap(row => row.early[side]);
    const ids: Record<string, number> = {};
    const actionsTaken: Record<number, number> = {};
    for (const event of events) {
      ids[event.id] = (ids[event.id] ?? 0) + 1;
      actionsTaken[event.hitsTaken] = (actionsTaken[event.hitsTaken] ?? 0) + 1;
    }
    return [side, {
      actorFirstAtTwo: events.length,
      front: events.filter(e => e.slot < 2).length,
      rear: events.filter(e => e.slot >= 2).length,
      heals: events.filter(e => e.heals).length,
      controls: events.filter(e => e.controls).length,
      multiTarget: events.filter(e => e.multiTarget).length,
      ids, actionsTaken,
    }];
  }));
}
if (BALANCE.battle.skillEveryRounds !== 3) throw new Error('Fixed-round reference must be every third round.');
for (const c of cases) {
  const stage = STAGES.find(s => s.id === c.stage)!;
  const team = c.lineup.map((id, slot) => makeCombatant(id, c.level, 'player', slot, c.level >= 27 && slot < 2 ? 3 : undefined));
  const foes = stageEnemyFormation(stage);
  const fight = (seed: number, fixed = false) => measure(runBattle(
    team.map(u => ({ ...u })), foes.map(u => ({ ...u })), mulberry32(seed),
    fixed ? { skillTiming: 'rounds' } : {},
  ));
  if (hitStudy) {
    const shipped = BATTLE_RAGE.hitGain;
    if (shipped !== 5) throw new Error('This study uses the v1.8.4 +5 baseline.');
    try {
      const arms = hitGainArms.map(gain => {
        BATTLE_RAGE.hitGain = gain;
        return SEEDS.map(seed => fight(seed));
      });
      const baseline = arms[0];
      console.log(JSON.stringify({ ...c, n: SEEDS.length, arms: hitGainArms.map((gain, i) => ({
        gain, ...summarize(arms[i]), early: earlyBreakdown(arms[i]),
        changedToWin: arms[i].filter((b, j) => baseline[j].winner !== 'player' && b.winner === 'player').length,
        changedFromWin: arms[i].filter((b, j) => baseline[j].winner === 'player' && b.winner !== 'player').length,
      })) }));
    } finally {
      BATTLE_RAGE.hitGain = shipped;
    }
    continue;
  }
  const arms = SEEDS.map(seed => [fight(seed, true), fight(seed)] as const);
  console.log(JSON.stringify({
    ...c, n: SEEDS.length, rounds: summarize(arms.map(pair => pair[0])),
    rage: summarize(arms.map(pair => pair[1])),
    changedToWin: arms.filter(([a, b]) => a.winner !== 'player' && b.winner === 'player').length,
    changedFromWin: arms.filter(([a, b]) => a.winner === 'player' && b.winner !== 'player').length,
  }));
}
