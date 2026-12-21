import { isTalentBranch, talentOption, type TalentBranch } from './talents';
import { collectionBonus, withCollectionStats } from './collection';
import { trainingSkillBonus } from './skills';
import { BALANCE, DAILY, heroDef } from './data';
import { bondBonuses } from './bonds';
import { SIGNATURE_SKILLS, signatureSplashShares, signatureStyle, signatureTier, type SignatureTier } from './signature-skills';
import { starOf } from './stars';
import { applyArtifactAndAwakening, artifactBonuses, artifactSkillBonus } from './artifact';
import { awakeningBonuses } from './awakening';
import type { SaveData, StageDef } from './types';
import { statsAt} from './progression';
import { comboMembers, troopForRole, troopMultiplier, TACTICS, type Troop } from './tactics';
import { pick, type Rng} from './rng';

export interface Combatant {
id: string;
name: string;
side: 'player' | 'enemy';
slot: number; // 0,1 前排；2,3,4 后排
level: number;
atk: number;
def: number;
speed: number;
maxHp: number;
hp: number;
role: string;
troop?: Troop;
faction: string;
skillName: string;
skillKind: 'damage' | 'heal';
skillMultiplier: number;
skillTarget: string;
borrowedFrom?: string; // Offline expedition guest, never a combo member.
star?: number; // Explicitly starred units only; campaign mobs and bosses have no signature tier.
}

export interface RageChange {
side: Combatant['side'];
slot: number;
before: number;
after: number;
reason: 'normal' | 'hit' | 'cast';
}

export interface BattleEvent {
round: number;
actorId: string;
actorSide: 'player' | 'enemy';
actorSlot: number;
skill: boolean;
skillName?: string;
kind?: 'combo';
comboId?: string;
comboMembers?: string[];
rageChanges?: RageChange[];
signature?: { tier: Exclude<SignatureTier, 0>; effects: { kind: 'splash' | 'slow' | 'guard' | 'cleanse'; slots: number[] }[] };
hits: { targetId: string; targetSide: 'player' | 'enemy'; targetSlot: number; amount: number; crit: boolean; heal: boolean; hpAfter: number; maxHp: number}[];
text: string;
}

export interface BattleResult {
rage?: { initial: number; threshold: number };
win: boolean;
rounds: number;
events: BattleEvent[];
playerTeam: Combatant[];
enemyTeam: Combatant[];
}

export function makeCombatant(id: string, level: number, side: 'player' | 'enemy', slot: number, star?: number, equip?: Record<string, import('./equipment').EquipPiece>, talent?: TalentBranch, affinityXp?: number): Combatant {
const def = heroDef(id);
const s = statsAt(id, level, star, equip, side === 'player' ? talent : undefined, side === 'player' ? affinityXp : undefined);
return {
id, name: def.name, side, slot, level,
atk: s.atk, def: s.def, speed: s.speed, maxHp: s.hp, hp: s.hp,
role: def.role, troop: troopForRole(def.role), faction: def.faction, skillName: def.skill.name, skillKind: def.skill.kind,
skillMultiplier: def.skill.multiplier, skillTarget: def.skill.target,
...(star === undefined ? {} : { star }),
};
}

/** 玩家阵容：星级 + 装备 + 上阵缘分加成。 */
export function playerFormation(save: Pick<SaveData, 'formation' | 'heroes' | 'artifacts'>): Combatant[] {
  const seen = new Set<string>();
  const ids = save.formation.map((id) => {
    if (!id || !Object.hasOwn(save.heroes, id) || seen.has(id)) return null;
    seen.add(id);
    return id;
  });
  const bonuses = bondBonuses(ids);
  const collection = collectionBonus(save);
  return ids.flatMap((id, slot) => {
    if (!id) return [];
    const hero = save.heroes[id];
    const fighter = makeCombatant(id, hero.level, 'player', slot, starOf(hero), hero.equip, hero.talent, hero.affinityXp);
    const boosted = applyArtifactAndAwakening(
      { atk: fighter.atk, hp: fighter.maxHp, def: fighter.def, speed: fighter.speed },
      awakeningBonuses(hero).stats, artifactBonuses(save.artifacts, id));
    fighter.atk = boosted.atk;
    fighter.def = boosted.def;
    fighter.speed = boosted.speed;
    fighter.maxHp = boosted.hp;
    fighter.hp = boosted.hp;
    fighter.skillMultiplier *= 1 + awakeningBonuses(hero).skill + artifactSkillBonus(save.artifacts, id) + trainingSkillBonus(hero)
      + (isTalentBranch(hero.talent) ? talentOption(heroDef(id), hero.talent).effects.skill ?? 0 : 0);
    const boost = bonuses.get(id);
    if (boost) {
      fighter.atk = Math.round(fighter.atk * (1 + (boost.atk ?? 0)));
      fighter.def = Math.round(fighter.def * (1 + (boost.def ?? 0)));
      fighter.maxHp = Math.round(fighter.maxHp * (1 + (boost.hp ?? 0)));
      fighter.hp = fighter.maxHp;
    }
    const collected = withCollectionStats({atk:fighter.atk,hp:fighter.maxHp},collection);
    fighter.atk=collected.atk;
    fighter.maxHp=collected.hp;
    fighter.hp=fighter.maxHp;
    return [fighter];
  });
}

/** 敌方按 config 顺序布阵：坦克/猛将优先前排。 */
export function enemyFormation(ids: string[], level: number): Combatant[] {
const frontRoles = new Set(['坦克', '猛将']);
const sorted = [...ids].sort((a, b) => Number(frontRoles.has(heroDef(b).role)) - Number(frontRoles.has(heroDef(a).role)));
return sorted.map((id, i) => makeCombatant(id, level, 'enemy', i));
}

export function stageEnemyFormation(stage: StageDef): Combatant[] {
  const enemy = enemyFormation(stage.enemies, stage.enemyGrowthLevel ?? stage.enemyLevel);
  return stage.enemyGrowthLevel === undefined ? enemy : enemy.map(c => ({ ...c, level: stage.enemyLevel }));
}

const alive = (team: Combatant[]) => team.filter((c) => c.hp > 0);
const frontAlive = (team: Combatant[]) => alive(team).filter((c) => c.slot < 2);
const backAlive = (team: Combatant[]) => alive(team).filter((c) => c.slot >= 2);
const lowestHp = (team: Combatant[]) => alive(team).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];

function normalTarget(actor: Combatant, foes: Combatant[], rng: Rng): Combatant {
const front = frontAlive(foes);
// 射手/谋士/剑客可越过前排打后排，近战必须先清前排
const ranged = ['射手', '谋士', '剑客'].includes(actor.role);
if (ranged && backAlive(foes).length && rng() < 0.45) return pick(rng, backAlive(foes));
if (front.length) return lowestHp(front.length? foes.filter((c) => c.slot < 2 && c.hp > 0): foes);
return lowestHp(foes);
}

function skillTargets(actor: Combatant, allies: Combatant[], foes: Combatant[]): Combatant[] {
switch (actor.skillTarget) {
case 'all': return alive(foes);
case 'front': return frontAlive(foes).length? frontAlive(foes): alive(foes);
case 'back': return backAlive(foes).length? backAlive(foes): alive(foes);
case 'lowest': return [lowestHp(foes)];
case 'allies': return alive(allies);
default: return [lowestHp(foes)];
}
}

function dealDamage(actor: Combatant, target: Combatant, multiplier: number, rng: Rng | undefined, dampening = 1) {
const variance = rng ? 1 + (rng() * 2 - 1) * BALANCE.battle.damageVariance : 1;
const crit = rng ? rng() < BALANCE.battle.critRate : false;
const counter = (DAILY.factionCounter as Record<string, string | number>)[actor.faction] === target.faction ? 1 + DAILY.factionCounter.bonus : 1;
const raw = actor.atk * multiplier * counter * troopMultiplier(actor.troop, target.troop) * dampening * (100 / (100 + target.def)) * variance * (crit ? BALANCE.battle.critMultiplier : 1);
const amount = Math.max(1, Math.round(raw));
target.hp = Math.max(0, target.hp - amount);
return { targetId: target.id, targetSide: target.side, targetSlot: target.slot, amount, crit, heal: false, hpAfter: target.hp, maxHp: target.maxHp};
}

type Timed = { until: number; fraction: number };
type TacticsState = {
  comboAt: Map<string, number>; sideAt: Map<Combatant['side'], number>;
  guard: Map<Combatant, Timed>; slow: Map<Combatant, Timed>;
};
const modifier = (map: Map<Combatant, Timed>, unit: Combatant, round: number) => {
  const effect = map.get(unit);
  return effect && effect.until >= round ? effect.fraction : 0;
};

const byHp = (a: Combatant, b: Combatant) => a.hp / a.maxHp - b.hp / b.maxHp || a.slot - b.slot;
const bySpeed = (a: Combatant, b: Combatant) => b.speed - a.speed || a.slot - b.slot;

function applyModifier(map: Map<Combatant, Timed>, target: Combatant, round: number, effect: Timed) {
  const old = map.get(target);
  // Do not stack or replace a stronger active combo with a minor signature effect.
  if (old && old.until >= round && old.fraction > effect.fraction) return false;
  if (old && old.until >= effect.until && old.fraction >= effect.fraction) return false;
  map.set(target, effect);
  return true;
}

function castSkill(actor: Combatant, allies: Combatant[], foes: Combatant[], round: number, tactics: TacticsState,
  rng: Rng, signaturesEnabled: boolean): BattleEvent {
  const primary = skillTargets(actor, allies, foes);
  const heal = actor.skillKind === 'heal';
  const tier = signaturesEnabled ? signatureTier(actor.star ?? 0) : 0;
  const style = tier ? signatureStyle(actor.id) : undefined;
  const effects: NonNullable<BattleEvent['signature']>['effects'] = [];
  const hits = primary.map((target) => {
    if (!heal) return dealDamage(actor, target, actor.skillMultiplier, rng, 1 - modifier(tactics.guard, target, round));
    const amount = Math.round(actor.atk * actor.skillMultiplier);
    target.hp = Math.min(target.maxHp, target.hp + amount);
    return { targetId: target.id, targetSide: target.side, targetSlot: target.slot, amount,
      crit: false, heal: true, hpAfter: target.hp, maxHp: target.maxHp };
  });
  const record = (kind: (typeof effects)[number]['kind'], targets: Combatant[]) => {
    if (targets.length) effects.push({ kind, slots: targets.map((target) => target.slot) });
  };
  if (style === 'single' || style === 'front' || style === 'back') {
    const candidates = alive(foes).filter((t) => !primary.includes(t))
      .sort((a, b) => (style === 'front' ? Number(b.slot >= 2) - Number(a.slot >= 2) :
        style === 'back' ? Number(b.slot < 2) - Number(a.slot < 2) : 0) || byHp(a, b));
    const shares = signatureSplashShares(tier, candidates.length);
    const extra = candidates.slice(0, shares.length);
    extra.forEach((target, i) => {
      // No additional RNG draws; each target retains its own defense, counters and guard.
      hits.push(dealDamage(actor, target, actor.skillMultiplier * shares[i], undefined,
        1 - modifier(tactics.guard, target, round)));
    });
    record('splash', extra);
  }
  if (style === 'heal') {
    const target = alive(allies).filter((t) => modifier(tactics.slow, t, round) > 0).sort(byHp)[0];
    if (target) {
      tactics.slow.delete(target);
      record('cleanse', [target]);
    }
  }
  if (style === 'all' || (tier === 5 && (style === 'single' || style === 'back'))) {
    const slots = alive(style === 'all' ? foes : primary).sort(bySpeed).slice(0, style === 'all' && tier === 5 ? 2 : 1);
    record('slow', slots.filter(t => applyModifier(tactics.slow, t, round, {
      until: round + 1, fraction: SIGNATURE_SKILLS.damageSlowFraction,
    })));
  }
  if (tier === 5 && (style === 'front' || style === 'heal')) {
    const slots = alive(allies).sort(byHp).slice(0, style === 'heal' ? SIGNATURE_SKILLS.guardExtraAllies : 1);
    record('guard', slots.filter(t => applyModifier(tactics.guard, t, round, {
      until: round + 1, fraction: SIGNATURE_SKILLS.guardFraction,
    })));
  }
  const kills = hits.filter((h) => !h.heal && h.hpAfter === 0).length;
  return { round, actorId: actor.id, actorSide: actor.side, actorSlot: actor.slot, skill: true, skillName: actor.skillName, hits,
    ...(style && tier && effects.length ? { signature: { tier, effects } } : {}),
    text: `${actor.name} 施展${heal ? '，全队回复' : kills ? `，击倒 ${kills} 人` : ''}` };
}

function applyCombo(team: Combatant[], foes: Combatant[], round: number, state: TacticsState): BattleEvent | null {
  const allies = alive(team);
  const opponents = alive(foes);
  const side = allies[0]?.side;
  if (!side || !opponents.length || round - (state.sideAt.get(side) ?? -Infinity) < TACTICS.sideGap) return null;
  for (const combo of TACTICS.combos) {
    if (round < combo.firstRound) continue;
    const key = side + ':' + combo.id;
    if (round - (state.comboAt.get(key) ?? -Infinity) < combo.cooldown) continue;
    const members = comboMembers(allies.filter(a=>!a.borrowedFrom).map((a) => a.id), combo);
    if (members.length < combo.minMembers) continue;
    const participants = allies.filter((a) => !a.borrowedFrom && members.includes(a.id));
    const actor = participants[0];
    const atk = participants.reduce((sum, a) => sum + a.atk, 0) / participants.length;
    const heal = combo.effect === 'heal_guard';
    const control = combo.effect === 'control';
    const targets = heal ? allies : control ? [...opponents].sort((a, b) => b.speed - a.speed).slice(0, TACTICS.controlTargets) : opponents;
    const hits = targets.map((target) => {
      const hp = target.hp;
      if (heal) {
        target.hp = Math.min(target.maxHp, hp + Math.round(atk * combo.multiplier));
        state.guard.set(target, { until: round + TACTICS.guardRounds, fraction: combo.secondary });
      } else {
        const damp = 1 - modifier(state.guard, target, round);
        target.hp = Math.max(0, hp - Math.max(1, Math.round(atk * combo.multiplier * 100 / (100 + target.def) * damp)));
        if (control && target.hp > 0) state.slow.set(target, { until: round + TACTICS.controlRounds, fraction: combo.secondary });
      }
      return { targetId: target.id, targetSide: target.side, targetSlot: target.slot, amount: Math.abs(target.hp - hp), crit: false, heal, hpAfter: target.hp, maxHp: target.maxHp };
    });
    state.comboAt.set(key, round);
    state.sideAt.set(side, round);
    return { kind: 'combo', comboId: combo.id, comboMembers: members, round, actorId: actor.id, actorSide: side,
      actorSlot: actor.slot, skill: true, skillName: combo.name, hits, text: `${combo.name}！` };
  }
  return null;
}

export const BATTLE_RAGE = BALANCE.battle.rage;

export interface BattleOptions {
  signatureSkills?: boolean;
  /** Baseline for controlled simulations and tests of independent battle mechanics. */
  skillTiming?: 'rounds';
}

/** Seeded battle. A unit at full rage casts on its own next action. */

export function runBattle(player: Combatant[], enemy: Combatant[], rng: Rng, options: BattleOptions = {}): BattleResult {
const events: BattleEvent[] = [];
const all = [...player,...enemy];
const rage = options.skillTiming === 'rounds' ? null : new Map(all.map(unit => [unit, BATTLE_RAGE.initial]));
const bySlot = new Map(all.map(unit => [unit.side + ':' + unit.slot, unit]));
const emit = (event: BattleEvent, actor: Combatant) => {
  if (rage) {
    const changes: RageChange[] = [];
    const change = (unit: Combatant, amount: number, reason: RageChange['reason']) => {
      const before = rage.get(unit)!;
      const after = Math.min(BATTLE_RAGE.threshold, Math.max(0, before + amount));
      if (before === after) return;
      rage.set(unit, after);
      changes.push({ side: unit.side, slot: unit.slot, before, after, reason });
    };
    change(actor, event.skill ? -BATTLE_RAGE.threshold : BATTLE_RAGE.normalGain, event.skill ? 'cast' : 'normal');
    const seen = new Set<Combatant>();
    for (const hit of event.hits) {
      if (hit.heal || hit.amount <= 0 || hit.hpAfter <= 0 || hit.targetSide === actor.side) continue;
      const target = bySlot.get(hit.targetSide + ':' + hit.targetSlot);
      if (!target || seen.has(target)) continue;
      seen.add(target);
      change(target, BATTLE_RAGE.hitGain, 'hit');
    }
    if (changes.length) event.rageChanges = changes;
  }
  events.push(event);
};
const tactics: TacticsState = { comboAt: new Map(), sideAt: new Map(), guard: new Map(), slow: new Map() };
let round = 0;
while (round < BALANCE.battle.maxRounds && alive(player).length && alive(enemy).length) {
round++;
const speed = (unit: Combatant) => unit.speed * (1 - modifier(tactics.slow, unit, round));
const order = alive(all).sort((a, b) => speed(b) - speed(a) || a.slot - b.slot);
for (const actor of order) {
if (actor.hp <= 0) continue;
const allies = actor.side === 'player'? player: enemy;
const foes = actor.side === 'player'? enemy: player;
if (!alive(foes).length) break;
const useSkill = rage ? rage.get(actor)! >= BATTLE_RAGE.threshold : round % BALANCE.battle.skillEveryRounds === 0;
if (useSkill) {
  emit(castSkill(actor, allies, foes, round, tactics, rng, options.signatureSkills !== false), actor);
} else if (actor.role === '医师') {
const t = lowestHp(allies);
const amount = Math.round(actor.atk * 0.9);
t.hp = Math.min(t.maxHp, t.hp + amount);
emit({ round, actorId: actor.id, actorSide: actor.side, actorSlot: actor.slot, skill: false, hits: [{ targetId: t.id, targetSide: t.side, targetSlot: t.slot, amount, crit: false, heal: true, hpAfter: t.hp, maxHp: t.maxHp}], text: `${actor.name} 为 ${t.name} 疗伤 +${amount}`}, actor);
} else {
const t = normalTarget(actor, foes, rng);
const hit = dealDamage(actor, t, 1, rng, 1 - modifier(tactics.guard, t, round));
emit({ round, actorId: actor.id, actorSide: actor.side, actorSlot: actor.slot, skill: false, hits: [hit], text: `${actor.name} 攻击 ${t.name}，-${hit.amount}${hit.crit? '（暴击）': ''}${hit.hpAfter === 0? `，${t.name} 倒下`: ''}`}, actor);
}
}
// 合击是回合末独立事件，不替换普通技能、不消耗更多随机数。
for (const side of new Set(order.map((unit) => unit.side))) {
  const combo = side === 'player' ? applyCombo(player, enemy, round, tactics) : applyCombo(enemy, player, round, tactics);
  if (combo) events.push(combo);
}
}
return { win: alive(enemy).length === 0 && alive(player).length > 0, rounds: round, events, playerTeam: player, enemyTeam: enemy,
  ...(rage ? { rage: { initial: BATTLE_RAGE.initial, threshold: BATTLE_RAGE.threshold } } : {})};
}
