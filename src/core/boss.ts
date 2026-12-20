import { AI_ROSTER } from './ai-roster';
import { recordAchievementBattle } from './achievements';
import config from '../../config/boss.json';
import { vipLevel } from './shop';
import { playerFormation, runBattle, type Combatant } from './battle';
import { STAGES } from './data';
import { applyReward, todayKey } from './daily';
import { mulberry32 } from './rng';
import type { SaveData } from './types';

export const BOSS = config;
type BossDef = typeof config.rotationMondayFirst[number];
export interface BossReward { ingots: number; coins: number; shards: number; materials: number }
interface BossDay { date: string; chapter: number; damage: number[]; progress: number }
export interface BossSettlement { date: string; rank: number; killed: boolean; damage: number; reward: BossReward }
export interface BossState { day: BossDay | null; pending: BossSettlement[] }
export interface BossRankEntry { id: string; name: string; damage: number; isPlayer: boolean; rank: number }

export function newBossState(): BossState { return { day: null, pending: [] }; }

function clock(date: string): Date {
  const d = new Date(date + 'T00:00:00');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(+d) || todayKey(+d) !== date) throw new Error('讨伐存档日期无效');
  return d;
}

function dayProgress(date: string, now: number) {
  const start = clock(date);
  const end = new Date(+start);
  end.setDate(end.getDate() + 1);
  return Math.max(0, Math.min(1, (now - +start) / (+end - +start)));
}

function seedOf(date: string) { return Number(date.replace(/-/g, '')); }
function bossOf(date: string) { return config.rotationMondayFirst[(clock(date).getDay() + 6) % 7]; }
function fullChapter(save: SaveData) {
  const cleared = new Set(save.clearedStages);
  for (let chapter = config.referenceScoreByChapter.length - 1; chapter > 0; chapter--) {
    const stages = STAGES.filter((s) => s.chapter === chapter);
    if (stages.length && stages.every((s) => cleared.has(s.id))) return chapter;
  }
  return 0;
}

function attemptLimit(save: SaveData) {
  const extra = save.shop ? vipLevel(save).perks.expeditionExtraEntries : 0;
  return config.dailyAttempts + Math.min(config.maxVipExtraAttempts, Math.max(0, extra));
}

function scoreOf(day: BossDay) { return config.referenceScoreByChapter[day.chapter]; }
function totalDamage(day: BossDay) { return day.damage.reduce((a, b) => a + b, 0); }

function board(day: BossDay, progress: number) {
  const rng = mulberry32(seedOf(day.date));
  const spec = config.ai;
  const scale = 1 + (rng() * 2 - 1) * spec.dailyVariance;
  const roster = [...AI_ROSTER];
  const players = Array.from({ length: spec.count }, () => {
    const identity = roster.splice(Math.floor(rng() * roster.length), 1)[0];
    const target = scoreOf(day) * scale * (spec.minScoreFactor + rng() * (spec.maxScoreFactor - spec.minScoreFactor));
    const finish = spec.earliestFinish + rng() * (spec.latestFinish - spec.earliestFinish);
    const fraction = Math.min(1, spec.startProgress + progress * (1 - spec.startProgress) / finish);
    return { ...identity, damage: Math.round(target * fraction), isPlayer: false };
  });
  const damage = totalDamage(day);
  const rows: Omit<BossRankEntry, 'rank'>[] = [...players, { id: 'player', name: '你', damage, isPlayer: true }];
  // Stable ties: seeded AI order, then the player. Even when dead, excess damage counts for the rankings.
  const leaderboard = rows.sort((a, b) => b.damage - a.damage).map((r, i) => ({ ...r, rank: i + 1 }));
  const worldMaxHp = Math.round(scoreOf(day) * config.worldHpFactor * bossOf(day.date).hpFactor);
  const worldHp = Math.max(0, worldMaxHp - damage - players.reduce((sum, row) => sum + row.damage, 0));
  return { leaderboard, worldHp, worldMaxHp, rank: day.damage.length ? leaderboard.find((row) => row.isPlayer)!.rank : null, damage };
}

function makeSettlement(day: BossDay): BossSettlement | null {
  const final = board(day, 1);
  if (final.rank === null) return null;
  const tier = config.rewards.find((r) => final.rank! / final.leaderboard.length <= r.maxPercentile)!;
  const extra = final.worldHp === 0 ? config.killBonus : { ingots: 0, coins: 0, shards: 0, materials: 0 };
  return { date: day.date, rank: final.rank, killed: final.worldHp === 0, damage: final.damage,
    reward: { ingots: tier.ingots + extra.ingots, coins: tier.coins + extra.coins, shards: tier.shards + extra.shards, materials: tier.materials + extra.materials } };
}

/** Device-local calendar like other daily modes. A rollback cannot reopen yesterday. */
function sync(save: SaveData, now: number): BossState {
  if (!Number.isFinite(now)) throw new Error('讨伐时间无效');
  const state = save.boss;
  const date = todayKey(now);
  if (state.day && state.day.date >= date) return state;
  const past = state.day && makeSettlement(state.day);
  return { ...state, day: { date, chapter: fullChapter(save), damage: [], progress: 0 },
    pending: past ? [...state.pending, past] : state.pending };
}

/** Read-only. UI can refresh the simulated leaderboard without mutating the save. */
export function bossView(save: SaveData, now: number) {
  const state = sync(save, now);
  const day = state.day!;
  const locked = todayKey(now) < day.date;
  const progress = Math.max(day.progress, dayProgress(day.date, now));
  return {
    date: day.date, boss: bossOf(day.date), chapter: day.chapter, attemptsUsed: day.damage.length,
    attemptLimit: attemptLimit(save), attemptsLeft: locked ? 0 : Math.max(0, attemptLimit(save) - day.damage.length), locked,
    damageByAttempt: day.damage.slice(), pending: state.pending.map((p) => ({ ...p, reward: { ...p.reward } })), materials: save.expedition.materials,
    ...board(day, progress)
  };
}

function bossSquad(day: BossDay, boss: BossDef): Combatant[] {
  const score = config.combatScaleByChapter[day.chapter];
  const atk = Math.round(score * config.bossAtkPerScore * boss.atkFactor);
  const def = Math.round(config.bossDefByChapter[day.chapter] * boss.defFactor);
  const hp = Math.round(score * config.trainingHpFactor);
  const core: Combatant = {
    id: boss.id, name: boss.name, side: 'enemy', slot: boss.adds.length ? 2 : 0, level: day.chapter,
    atk, def, speed: config.bossSpeed, maxHp: hp, hp, role: '讨伐首领', faction: '讨伐',
    skillName: boss.skill, skillKind: 'damage', skillMultiplier: boss.skillMultiplier, skillTarget: boss.target
  };
  return [core, ...boss.adds.map((name, slot): Combatant => {
    const hp = Math.round(score * config.summons.hpFactor);
    return { ...core, id: `${boss.id}-guard-${slot}`, name, slot, role: '随从',
      atk: Math.round(atk * config.summons.atkFactor), def: Math.round(def * config.summons.defFactor), speed: config.summons.speed,
      hp, maxHp: hp, skillName: '瓮卫突击', skillMultiplier: 1, skillTarget: 'lowest' };
  })].sort((a, b) => a.slot - b.slot);
}

export function challengeBoss(save: SaveData, now: number) {
  const state = sync(save, now);
  const day = state.day!;
  if (todayKey(now) !== day.date || day.damage.length >= attemptLimit(save)) return null;
  const team = playerFormation(save);
  if (!team.length) return null;
  const boss = bossOf(day.date);
  const enemies = bossSquad(day, boss);
  const before = enemies.find((c) => c.id === boss.id)!.hp;
  const battle = runBattle(team, enemies, mulberry32(seedOf(day.date) * (config.dailyAttempts + config.maxVipExtraAttempts) + day.damage.length));
  // HP loss caps overkill; damage to summoned guards does not count toward the world boss.
  const damage = before - Math.max(0, battle.enemyTeam.find((c) => c.id === boss.id)!.hp);
  const next = recordAchievementBattle({ ...save, boss: { ...state, day: { ...day, damage: [...day.damage, damage],
    progress: Math.max(day.progress, dayProgress(day.date, now)) } } }, battle);
  return { save: next, battle, damage, view: bossView(next, now) };
}

/** Claim a finalized past day once. Shards and artifact materials use the existing shared wallets. */
export function claimBossReward(save: SaveData, date: string, now: number) {
  const state = sync(save, now);
  if (date >= todayKey(now)) return null;
  const settlement = state.pending.find((p) => p.date === date);
  if (!settlement) return null;
  const r = settlement.reward;
  const next: SaveData = { ...save, expedition: { ...save.expedition },
    boss: { ...state, pending: state.pending.filter((p) => p.date !== date) } };
  applyReward(next, { ingots: r.ingots, coins: r.coins, shardChoice: r.shards, artifactMaterials: r.materials });
  return { save: next, settlement };
}

const natural = (value: number) => Number.isSafeInteger(value) && value >= 0;
export function restoreBossState(state: BossState): BossState {
  if (!state || !Array.isArray(state.pending) || !Object.hasOwn(state, 'day')) throw new Error('讨伐存档无效');
  const day = state.day;
  if (day !== null) {
    clock(day.date);
    if (!natural(day.chapter) || day.chapter >= config.referenceScoreByChapter.length || !Array.isArray(day.damage)
      || day.damage.length > config.dailyAttempts + config.maxVipExtraAttempts || !day.damage.every(natural)
      || !Number.isFinite(day.progress) || day.progress < 0 || day.progress > 1) throw new Error('讨伐当日存档无效');
  }
  const dates = new Set<string>();
  for (const p of state.pending) {
    if (!p || !day) throw new Error('讨伐结算存档无效');
    clock(p.date);
    if (dates.has(p.date) || p.date >= day.date || !natural(p.damage) || !natural(p.rank) || p.rank < 1
      || p.rank > config.ai.count + 1 || typeof p.killed !== 'boolean' || !p.reward
      || !(['ingots', 'coins', 'shards', 'materials'] as const).every((name) => natural(p.reward[name]))) throw new Error('讨伐结算存档无效');
    dates.add(p.date);
  }
  return { ...state, day: day && { ...day, damage: day.damage.slice() },
    pending: state.pending.map((p) => ({ ...p, reward: { ...p.reward } })) };
}
