// Reproduce the v1.7.3 audit with TZ=Asia/Tokyo node --import tsx tools/playtest-audit.ts.
import { recordAchievementBattle } from '../src/core/achievements';
import { eventState } from '../src/core/arena-event';
import { type BattleResult, playerFormation, runBattle, stageEnemyFormation } from '../src/core/battle';
import { collectionBonus } from '../src/core/collection';
import { recordDaily } from '../src/core/daily';
import { BALANCE, DAILY, STAGES, heroDef } from '../src/core/data';
import { equipBest } from '../src/core/equipment';
import { recruit } from '../src/core/gacha';
import { awardStageLoot } from '../src/core/loot';
import { levelUpCostTo, powerOf } from '../src/core/progression';
import { actionRng, mulberry32 } from '../src/core/rng';
import { newSave } from '../src/core/save';
import { recordStageStars } from '../src/core/stage-stars';
import { spendStamina, staminaStatus } from '../src/core/stamina';
import { starUp } from '../src/core/stars';
import type { SaveData, StageDef } from '../src/core/types';

const start = new Date(2026, 11, 21, 15).getTime();
const seedBase = 10_000;
const trials = 200;
const compareN = 32;
const heroPower = (s: SaveData, id: string) => powerOf(s.heroes[id]!, s.artifacts, collectionBonus(s));
const power = (s: SaveData) => s.formation.reduce((n, id) => n + (id ? heroPower(s, id) : 0), 0);
// Mirror the v1.7.3 UI's autoFormation: sort first, then put frontline roles first.
function autoFormation(s: SaveData) {
  const front = (id: string) => ['坦克', '猛将'].includes(heroDef(id).role);
  const ids = Object.keys(s.heroes).sort((a, b) => heroPower(s, b) - heroPower(s, a)).slice(0, 5);
  s.formation = [...ids.filter(front), ...ids.filter((id) => !front(id))];
  while (s.formation.length < 5) s.formation.push(null);
}
const point = (s: SaveData, now: number) => ({
  power: power(s), coins: s.coins, ingots: s.ingots, stamina: staminaStatus(s, now).total,
  tickets: s.tickets, choice: s.shardChoice, artifactShards: s.artifactShards, bag: s.equipment.bag.length,
});
const labels = (s: SaveData) => s.formation.map((id) => id ? `${heroDef(id).name} Lv.${s.heroes[id]!.level}` : '空');
function seededBattle(s: SaveData, st: StageDef, seed: number) {
  return runBattle(playerFormation(s), stageEnemyFormation(st), mulberry32(seed));
}
function attempt(s: SaveData, st: StageDef, seed: number, now: number) {
  if (!spendStamina(s, DAILY.stamina.stageCost, now)) throw new Error('audit attempted without enough stamina');
  recordDaily(s, 'stages', 1, now);
  eventState(s, now).mainBattles++;
  const result = seededBattle(s, st, seed);
  let loot = '';
  let stars = 0;
  if (result.win) {
    s.clearedStages.push(st.id);
    s.coins += st.rewards.coins + st.firstClear.coins;
    s.ingots += st.rewards.ingots + st.firstClear.ingots;
    stars = recordStageStars(s, st.id, result).earned;
    const { drop } = awardStageLoot(s, st.chapter, true, actionRng(seed, 'loot'));
    if (drop) loot = `${drop.quality}:${drop.slot}`;
  }
  return { save: recordAchievementBattle(s, result), result, loot, stars };
}
function trace(seed: number, fill: boolean, ready = false) {
  let s = newSave(start);
  const rows: object[] = [{ step: '开档', ...point(s, start) }];
  if (fill) {
    const out = recruit(s, 10, mulberry32(seed), start);
    if (!out.ok) throw new Error(out.reason);
    recordDaily(s, 'pulls', 10, start);
    rows.push({ step: '首十连', pulls: out.pulls.map((r) => `${r.hero.name}/${r.hero.rarity}${r.isNew ? '新' : ''}`), ...point(s, start) });
    autoFormation(s);
    rows.push({ step: '一键布阵', formation: labels(s), ...point(s, start) });
    if (ready) {
      const paid = train(s, s.formation, 5);
      rows.push({ step: '五人升到5级', paid, ...point(s, start) });
    }
  }
  for (const [i, stage] of STAGES.entries()) {
    // A fast-route action schedule, not measured time spent in the UI.
    const now = start + (i + (fill ? 3 : 1)) * 60_000;
    const before = point(s, now);
    if (before.stamina < DAILY.stamina.stageCost) return { end: '体力', stage: stage.id, s, rows, now };
    const one = attempt(s, stage, seed + i * 101, now);
    s = one.save;
    rows.push({ step: stage.id, minute: (now - start) / 60_000, enemyLv: stage.enemyLevel,
      enemyPower: enemyPower(stage), win: one.result.win, events: one.result.events.length,
      rounds: one.result.rounds, stars: one.stars, drop: one.loot, ...point(s, now) });
    if (!one.result.win) return { end: '战败', stage: stage.id, s, rows, now, lost: one.result, index: i };
  }
  return { end: '通关', stage: '-', s, rows, now: start };
}
// Enemy power is a derived reference, not a UI display or a threshold.
function enemyPower(st: StageDef) {
  return stageEnemyFormation(st).reduce((n, c) => n + Math.round(c.atk * 6 + c.maxHp * .6 + c.def * 4 + c.speed * 2), 0);
}
function train(s: SaveData, ids: (string | null)[], level: number) {
  let cost = 0;
  for (const id of ids) if (id) {
    const h = s.heroes[id]!;
    const target = Math.max(h.level, Math.min(BALANCE.maxLevel, level));
    cost += levelUpCostTo(h.level, target);
  }
  if (cost > s.coins) return null;
  s.coins -= cost;
  for (const id of ids) if (id) s.heroes[id]!.level = Math.max(s.heroes[id]!.level, level);
  return cost;
}
function death(r: BattleResult) {
  for (const e of r.events) {
    const h = e.hits.find((x) => x.targetSide === 'player' && !x.heal && x.hpAfter === 0);
    if (h) return { round: e.round, actor: heroDef(e.actorId).name, who: heroDef(h.targetId).name, slot: h.targetSlot };
  }
  return null;
}
function sample(seed: number) {
  const found = trace(seed, true);
  const stage = STAGES.find((x) => x.id === found.stage)!;
  if (found.end !== '战败' || !found.lost) return { seed, ...found, s: undefined };
  const base = found.s;
  const out: object[] = [];
  const intervention = (name: string, use: (s: SaveData) => object | null) => {
    const s = structuredClone(base);
    const outcome = use(s);
    if (!outcome) { out.push({ name, unavailable: true }); return; }
    const original = seed + (found.index ?? 0) * 101;
    const same = seededBattle(s, stage, original);
    let wins = 0;
    for (let i = 0; i < compareN; i++) wins += Number(seededBattle(s, stage, original + (i + 1) * 1009).win);
    out.push({ name, ...outcome, power: power(s), sameSeedWin: same.win, wins });
  };
  intervention('原样', () => ({}));
  intervention('只互换前排', (s) => { [s.formation[0], s.formation[1]] = [s.formation[1]!, s.formation[0]!]; return {}; });
  intervention('小乔换后排许褚', (s) => {
    const slot = s.formation.indexOf('xuchu');
    if (slot < 2 || s.formation.includes('xiaoqiao')) return null;
    s.formation[slot] = 'xiaoqiao';
    return { formation: labels(s) };
  });
  intervention('小乔换许褚＋前排和司马懿各升到5', (s) => {
    const slot = s.formation.indexOf('xuchu');
    if (slot < 2 || s.formation.includes('xiaoqiao') || !s.formation.includes('simayi')) return null;
    s.formation[slot] = 'xiaoqiao';
    const spent = train(s, [...s.formation.slice(0, 2), 'simayi'], 5);
    return spent === null ? null : { formation: labels(s), spent };
  });
  intervention('只上一键装备', (s) => { for (const id of s.formation) if (id) equipBest(s, id); return { bagAfter: s.equipment.bag.length }; });
  intervention('只升星', (s) => {
    const starred: string[] = [];
    for (const id of s.formation) if (id) {
      const result = starUp(s.heroes[id]!);
      if (result.ok) { starred.push(heroDef(id).name); s.heroes[id] = result.hero; }
    }
    return starred.length ? { starred } : null;
  });
  for (const target of [3, 5, 8, 10]) {
    intervention(`仅前排到Lv.${target}`, (s) => { const spent = train(s, s.formation.slice(0, 2), target); return spent === null ? null : { spent }; });
    intervention(`全员到Lv.${target}`, (s) => { const spent = train(s, s.formation, target); return spent === null ? null : { spent }; });
  }
  return { seed, ...found, s: undefined, lost: undefined, firstDown: death(found.lost),
    enemyAlive: found.lost.enemyTeam.filter((h) => h.hp > 0).map((h) => [h.name, h.hp, h.maxHp]),
    enemyHpRatio: found.lost.enemyTeam.reduce((n, h) => n + Math.max(0, h.hp), 0)
      / found.lost.enemyTeam.reduce((n, h) => n + h.maxHp, 0),
    wallets: point(base, found.now), team: labels(base),
    shardBalances: base.formation.map((id) => id && [heroDef(id).name, base.heroes[id]!.shards]),
    hasStaminaForRetry: staminaStatus(base, found.now).total >= DAILY.stamina.stageCost,
    out };
}
for (const [name, fill, ready] of [['直推', false, false], ['首抽上阵', true, false], ['首抽上阵先练5级', true, true]] as const) {
  const bins: Record<string, number> = {};
  for (let i = 0; i < trials; i++) {
    const r = trace(seedBase + i, fill, ready);
    const tag = `${r.end} ${r.stage}`;
    bins[tag] = (bins[tag] ?? 0) + 1;
  }
  console.log(name, bins);
}
console.log(JSON.stringify(sample(seedBase), null, 2));
for (let i = 0; i < trials; i++) {
  const seed = seedBase + i;
  const r = trace(seed, true);
  const firstDrop = r.rows.find((row) => 'drop' in row && row.drop);
  if (firstDrop) {
    console.log('首件掉落探针', JSON.stringify({ seed, firstDrop, loss: r.stage }));
    break;
  }
}
