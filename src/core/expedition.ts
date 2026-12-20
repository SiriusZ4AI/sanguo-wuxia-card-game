import { AI_ROSTER } from './ai-roster';
import { legacyMaterialSellRate } from './exchange';
import { recordActivity } from './activity';
import { recordAchievementBattle, recordExpeditionWin } from './achievements';
import config from '../../config/expedition.json';
import { enemyFormation, playerFormation, runBattle, type BattleResult, type Combatant } from './battle';
import { todayKey } from './daily';
import { heroDef, STAGES } from './data';
import { ARTIFACT } from './artifact';
import { mulberry32, pick, type Rng } from './rng';
import type { SaveData } from './types';
import { EQUIPMENT, rollDrop, type BagItem } from './equipment';

export const EXPEDITION = { ...config, settlement: { ...config.settlement, materialCopperValue: legacyMaterialSellRate } };
type Kind = keyof typeof config.weights;
type BattleKind = keyof typeof config.enemyRules;
type Boost = typeof config.boosts[number];
type Scene = typeof config.eventPool[number];
export interface ExpeditionNode { id: string; kind: Kind; floor: number; lane: number; next: string[]; scene?: string; enemies?: string[] }
type Phase = 'route' | 'battle' | 'event' | 'shop' | 'draft' | 'won' | 'lost';
export interface ExpeditionRun {
  seed: number; chapter: number; squad: Combatant[]; map: ExpeditionNode[][]; phase: Phase;
  floor: number; lane: number; nodeId?: string; vigor: number; silver: number; boosts: string[];
  assist?: { id: string; slot: number; basePower: number };
  revivesUsed: number; draft: string[]; cleared: number; retry: boolean;
}
export interface ExpeditionState { date: string; started: number; materials: number; run?: ExpeditionRun }
export type ExpeditionAction =
  { type: 'node'; id: string } | { type: 'battle' } | { type: 'event'; index: number } |
  { type: 'buy' } | { type: 'leave' } | { type: 'boost'; id: string } | { type: 'abandon' };
type Step = { run: ExpeditionRun; battle?: BattleResult };
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const isBattle = (kind: Kind): kind is BattleKind => kind === 'battle' || kind === 'elite' || kind === 'boss';
const makeId = (floor: number, lane: number) => `${floor}:${lane}`;
const boostMap = new Map(config.boosts.map((b) => [b.id, b]));
const events = new Map(config.eventPool.map((e) => [e.id, e]));

export function newExpeditionState(): ExpeditionState { return { date: '', started: 0, materials: 0 }; }

function weighted<T>(rng: Rng, values: readonly T[], weight: (value: T) => number): T {
  let target = rng() * values.reduce((sum, value) => sum + weight(value), 0);
  for (const value of values) { target -= weight(value); if (target < 0) return value; }
  return values[values.length - 1];
}

export function expeditionMap(seed: number): ExpeditionNode[][] {
  const rng = mulberry32(seed);
  const lanes = Array.from({ length: config.nodesPerFloor }, (_, i) => i);
  const pool = Object.keys(config.weights) as Kind[];
  return Array.from({ length: config.floors }, (_, idx) => {
    const floor = idx + 1;
    return (floor === config.floors ? [Math.floor(lanes.length / 2)] : lanes).map((lane) => {
      const kind = floor === config.floors ? 'boss' : floor === 1 ? config.first[lane] as Kind
        : weighted(rng, pool.filter((k) => k !== 'boss' && (k !== 'elite' || floor >= config.eliteFrom)), (k) => config.weights[k]);
      const next = floor === config.floors ? [] : floor + 1 === config.floors
        ? [makeId(floor + 1, Math.floor(lanes.length / 2))]
        : lanes.filter((j) => Math.abs(lane - j) <= config.routeRadius).map((j) => makeId(floor + 1, j));
      return {
        id: makeId(floor, lane), kind, floor, lane, next,
        ...(kind === 'event' ? { scene: pick(rng, config.eventPool).id } : {}),
        ...(isBattle(kind) ? { enemies: [...pick(rng, config.squads)] } : {}),
      };
    });
  });
}

function chapterUnlocked(save: SaveData): number {
  const cleared = new Set(save.clearedStages);
  const chapters = [...new Set(STAGES.map((s) => s.chapter))];
  return chapters.reduce((best, chapter) => {
    const stages = STAGES.filter((s) => s.chapter === chapter);
    return stages.every((s) => cleared.has(s.id)) ? Math.max(best, chapter) : best;
  }, 0);
}

export function startExpedition(save: SaveData, seed: number, now: number, extraEntries = 0): SaveData | null {
  if (!Number.isSafeInteger(seed) || !Number.isFinite(now) || save.expedition.run) return null;
  const date = todayKey(now);
  const current = save.expedition;
  const started = date > current.date ? 0 : current.started;
  if (started >= config.dailyEntries + extraEntries) return null;
  const squad = playerFormation(save);
  if (!squad.length) return null;
  const run: ExpeditionRun = {
    seed, chapter: chapterUnlocked(save), squad, map: expeditionMap(seed), phase: 'route', floor: 0, lane: -1,
    vigor: config.startingVigor, silver: config.startingSilver, boosts: [], revivesUsed: 0, draft: [], cleared: 0, retry: false,
  };
  return { ...save, expedition: { ...current, date: date > current.date ? date : current.date, started: started + 1, run } };
}

export function runBoosts(run: ExpeditionRun) {
  const sum = (kind: string) => run.boosts.reduce((value, id) => {
    const b = boostMap.get(id);
    return value + (b?.kind === kind ? b.value : 0);
  }, 0);
  return { atk: sum('atk'), def: sum('def'), hp: sum('hp'), speed: sum('speed'),
    skill: sum('skill'), bond: sum('bond'), reviveVigor: sum('revive') };
}

export function expeditionBattleTeam(run: ExpeditionRun): Combatant[] {
  const b = runBoosts(run);
  return run.squad.map((unit) => {
    const linked = !unit.borrowedFrom && heroDef(unit.id).tags.some(tag =>
      run.squad.some(other => !other.borrowedFrom && other.id !== unit.id && heroDef(other.id).tags.includes(tag)));
    const hp = Math.max(1, Math.round(unit.maxHp * (1 + b.hp) * run.vigor / config.startingVigor));
    return { ...unit, maxHp: hp, hp, atk: Math.round(unit.atk * (1 + b.atk + (linked ? b.bond : 0))),
      def: Math.round(unit.def * (1 + b.def)), speed: Math.round(unit.speed * (1 + b.speed)),
      skillMultiplier: unit.skillMultiplier * (1 + b.skill) };
  });
}

export function expeditionTeamPower(team: Combatant[]): number {
  return team.reduce((sum, u) => sum + u.atk * 6 + u.maxHp * 0.6 + u.def * 4 + u.speed * 2, 0);
}

export function expeditionEnemy(run: ExpeditionRun, node: ExpeditionNode): Combatant[] {
  if (!isBattle(node.kind) || !node.enemies) return [];
  const rule = config.enemyRules[node.kind];
  const base = config.chapterLevelBase[Math.min(run.chapter, config.chapterLevelBase.length - 1)];
  const level = Math.max(config.minimumEnemyLevel, base + (node.floor - 1) * config.floorLevelStep + rule.level);
  const original = enemyFormation(node.enemies, level);
  const factor = rule.factor * (node.kind === 'boss' ? config.bossChapterFactors[Math.min(run.chapter, config.bossChapterFactors.length - 1)] : 1) * clamp((run.assist?.basePower ?? expeditionTeamPower(run.squad)) * config.scale.teamPowerRatio / expeditionTeamPower(original), config.scale.minimum, config.scale.maximum);
  return original.map((enemy) => {
    const hp = Math.max(1, Math.round(enemy.maxHp * factor));
    return { ...enemy, maxHp: hp, hp, atk: Math.max(1, Math.round(enemy.atk * factor)), def: Math.round(enemy.def * factor) };
  });
}

export function expeditionChoices(run: ExpeditionRun): ExpeditionNode[] {
  if (run.phase !== 'route') return [];
  const from = run.floor === 0 ? undefined : run.map[run.floor - 1].find((n) => n.id === run.nodeId);
  return (run.map[run.floor] ?? []).filter((n) => !from || from.next.includes(n.id));
}

export function expeditionScene(run: ExpeditionRun): Scene | undefined {
  const scene = run.map[run.floor - 1]?.find((n) => n.id === run.nodeId)?.scene;
  return scene ? events.get(scene) : undefined;
}

function draw(run: ExpeditionRun): string[] {
  const pool = config.boosts.filter((b) => !run.boosts.includes(b.id));
  const rng = mulberry32(run.seed ^ Math.imul(run.floor, 2654435761));
  return Array.from({ length: Math.min(config.draftSize, pool.length) }, () => {
    const item = weighted(rng, pool, (b) => config.rarityWeights[b.rarity as keyof typeof config.rarityWeights]);
    pool.splice(pool.indexOf(item), 1);
    return item.id;
  });
}

function after(run: ExpeditionRun, draft = false): ExpeditionRun {
  const cleared = run.floor;
  if (run.floor === config.floors) return { ...run, cleared, phase: 'won', draft: [] };
  if (draft && run.boosts.length < config.maxPicks) return { ...run, cleared, phase: 'draft', draft: draw(run) };
  return { ...run, cleared, phase: 'route', draft: [] };
}

export function advanceExpedition(run: ExpeditionRun, action: ExpeditionAction): Step | null {
  if (run.phase === 'won' || run.phase === 'lost') return null;
  if (action.type === 'abandon') return { run: { ...run, phase: 'lost', draft: [] } };
  if (action.type === 'node' && run.phase === 'route') {
    const node = expeditionChoices(run).find((n) => n.id === action.id);
    if (!node) return null;
    const r = { ...run, floor: node.floor, lane: node.lane, nodeId: node.id, retry: false };
    if (isBattle(node.kind)) return { run: { ...r, phase: 'battle' } };
    if (node.kind === 'event' || node.kind === 'shop') return { run: { ...r, phase: node.kind } };
    if (node.kind === 'rest') return { run: after({ ...r, vigor: clamp(r.vigor + config.restVigor, config.vigorFloor, config.startingVigor) }) };
    return { run: after({ ...r, silver: r.silver + config.chestSilver }, true) };
  }
  if (action.type === 'battle' && run.phase === 'battle') {
    const node = run.map[run.floor - 1]?.find((n) => n.id === run.nodeId);
    if (!node || !isBattle(node.kind)) return null;
    const seed = run.seed ^ Math.imul(run.floor * config.nodesPerFloor + run.lane, 1664525) ^ Number(run.retry);
    const battle = runBattle(expeditionBattleTeam(run), expeditionEnemy(run, node), mulberry32(seed));
    if (!battle.win) {
      const tokens = run.boosts.filter((id) => boostMap.get(id)?.kind === 'revive');
      const token = tokens[run.revivesUsed];
      if (token) return { battle, run: { ...run, revivesUsed: run.revivesUsed + 1, retry: true,
        vigor: clamp(run.vigor + boostMap.get(token)!.value, config.vigorFloor, config.startingVigor) } };
      return { battle, run: { ...run, phase: 'lost' } };
    }
    const elite = node.kind === 'elite';
    const vigor = clamp(run.vigor - (elite ? config.eliteFatigue : config.battleFatigue), config.vigorFloor, config.startingVigor);
    return { battle, run: after({ ...run, vigor, silver: run.silver + (elite ? config.eliteSilver : config.regularSilver) }, true) };
  }
  if (action.type === 'event' && run.phase === 'event') {
    const option = expeditionScene(run)?.options[action.index];
    if (!option || run.silver + option.silver < 0) return null;
    return { run: after({ ...run, silver: run.silver + option.silver,
      vigor: clamp(run.vigor + option.vigor, config.vigorFloor, config.startingVigor) }, option.draft) };
  }
  if (run.phase === 'shop' && action.type === 'leave') return { run: after(run) };
  if (run.phase === 'shop' && action.type === 'buy' && run.silver >= config.shopPrice && run.boosts.length < config.maxPicks) {
    return { run: after({ ...run, silver: run.silver - config.shopPrice }, true) };
  }
  if (run.phase === 'draft' && action.type === 'boost' && run.draft.includes(action.id)) {
    const item: Boost = boostMap.get(action.id)!;
    return { run: { ...run, boosts: [...run.boosts, item.id], phase: 'route', draft: [],
      silver: run.silver + (item.kind === 'silver' ? item.value : 0) } };
  }
  return null;
}

export function stepExpedition(save: SaveData, action: ExpeditionAction) {
  if (!save.expedition.run) return null;
  const step = advanceExpedition(save.expedition.run, action);
  if (!step) return null;
  const next = { ...save, expedition: { ...save.expedition, run: step.run } };
  return { save: step.battle && !step.run.assist ? recordAchievementBattle(next, step.battle) : next, battle: step.battle };
}

export function settleExpedition(save: SaveData, shardHeroId?: string, now = Date.now()) {
  const { run } = save.expedition;
  if (!run || (run.phase !== 'won' && run.phase !== 'lost')) return null;
  const won = run.phase === 'won';
  const table = config.settlement;
  const reward = { coins: table.perFloor.coins * run.cleared + (won ? table.final.coins : 0),
    ingots: table.perFloor.ingots * run.cleared + (won ? table.final.ingots : 0),
    shards: won ? table.final.shards : Number(run.cleared >= table.lossFloorShards),
    materials: won ? table.final.materials : 0,
    artifactShards: won ? ARTIFACT.drops.expeditionWin : ARTIFACT.drops.expeditionLoss };
  const local = run.squad.filter(unit=>!unit.borrowedFrom);
  const id = shardHeroId ?? local[0]?.id;
  const equipCount = won ? EQUIPMENT.drops.expedition.winCount
    : run.cleared >= EQUIPMENT.drops.expedition.lossMinCleared ? EQUIPMENT.drops.expedition.lossCount : 0;
  if (reward.shards && (!id || !Object.hasOwn(save.heroes, id) || !local.some((unit) => unit.id === id))) return null;
  const heroes = reward.shards && id ? { ...save.heroes, [id]: { ...save.heroes[id], shards: save.heroes[id].shards + reward.shards } } : save.heroes;
  const { run: _done, ...keep } = save.expedition;
  const settled: SaveData = { ...save, heroes, coins: save.coins + reward.coins, ingots: save.ingots + reward.ingots,
    equipment: save.equipment ? { ...save.equipment, bag: [...save.equipment.bag] } : save.equipment,
    artifactShards: (save.artifactShards ?? 0) + reward.artifactShards,
    expedition: { ...keep, materials: keep.materials + reward.materials } };
  const equipment: BagItem[] = [];
  const dropRng = mulberry32(run.seed ^ 0x5eed);
  for (let i = 0; i < equipCount; i++) {
    const item = rollDrop(settled, dropRng, 'expedition', run.chapter);
    if (item) equipment.push(item);
  }
  const counted = won && !run.assist ? recordExpeditionWin(settled) : settled;
  return { reward: { ...reward, equipment }, save: run.cleared > 0 ? recordActivity(counted, 'expedition', now) : counted };
}

export function redeemExpeditionMaterials(save: SaveData, count: number): SaveData | null {
  if (!Number.isSafeInteger(count) || count < 1 || count > save.expedition.materials) return null;
  const coins = save.coins + count * legacyMaterialSellRate;
  if(!Number.isSafeInteger(coins)||coins<0) return null;
  return { ...save, coins,
    expedition: { ...save.expedition, materials: save.expedition.materials - count } };
}

export function restoreExpeditionState(state: ExpeditionState): ExpeditionState {
  if (!state || typeof state.date !== 'string' || !Number.isSafeInteger(state.started) || state.started < 0 ||
      state.started > config.dailyEntries + 10 || !Number.isSafeInteger(state.materials) || state.materials < 0) throw new Error('历练存档格式损坏');
  const r = state.run;
  if (r && (!Array.isArray(r.map) || r.map.length !== config.floors || !Array.isArray(r.squad) || !r.squad.length ||
      !Array.isArray(r.boosts) || !Array.isArray(r.draft) || !Number.isSafeInteger(r.seed) ||
      !Number.isInteger(r.floor) || r.floor < 0 || r.floor > config.floors ||
      !['route','battle','event','shop','draft','won','lost'].includes(r.phase))) throw new Error('历练进行中存档格式损坏');
  if (r) {
    const guests = r.squad.filter(u=>u?.borrowedFrom);
    if (r.assist ? (!AI_ROSTER.some(a=>a.id===r.assist!.id) || guests.length!==1 || r.squad.length<2 ||
      guests[0].side!=='player' || guests[0].borrowedFrom!==r.assist.id || guests[0].slot!==r.assist.slot ||
      !Number.isInteger(r.assist.slot) || r.assist.slot<0 || r.assist.slot>4 ||
      !Number.isFinite(r.assist.basePower) || r.assist.basePower<=0)
      : guests.length!==0) throw new Error('历练助战存档无效');
  }
  return state;
}
