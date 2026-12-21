import { expect, it } from 'vitest';
import { BATTLE_RAGE, makeCombatant, runBattle, type BattleResult, type Combatant } from '../src/core/battle';
import { mulberry32 } from '../src/core/rng';

const unit = (id: string, side: Combatant['side'], slot: number, speed: number): Combatant => ({
  ...makeCombatant(id, 10, side, slot), speed, hp: 10000, maxHp: 10000, atk: 50,
});
const focused = () => runBattle(
  [unit('caoren', 'player', 0, 20), unit('zhangfei', 'player', 2, 10)],
  ['xuchu', 'guanyu', 'weiyan', 'ganning', 'caoren'].map((id, slot) => ({ ...unit(id, 'enemy', slot, 100 - slot), role: '坦克' })),
  () => 0.5,
);

it('被围攻的前排可提前一回合施法，未受击后排按普攻攒满', () => {
  const report = focused();
  const onlySkills = report.events.filter(e => e.actorSide === 'player' && e.skill && !e.kind);
  expect(onlySkills.find(e => e.actorSlot === 0)?.round).toBe(2);
  expect(onlySkills.find(e => e.actorSlot === 2)?.round).toBe(3);
  expect(onlySkills[0].rageChanges?.[0]).toEqual({ side: 'player', slot: 0, before: 100, after: 0, reason: 'cast' });
  const firstAction = report.events.find(e => e.round === 1 && e.actorSide === 'player' && e.actorSlot === 0);
  expect(firstAction?.rageChanges?.[0]).toEqual({
    side: 'player', slot: 0, before: 5 * BATTLE_RAGE.hitGain, after: 5 * BATTLE_RAGE.hitGain + BATTLE_RAGE.normalGain, reason: 'normal',
  });
});

it('怒气按阵营和格位可从空条逐事件复原，满怒不溢出，合击不参与', () => {
  const battle = () => runBattle(
    ['zhangfei','guanyu','liubei'].map((id, i) => unit(id, 'player', i, 120 - i)),
    [unit('zhangfei', 'enemy', 0, 80), unit('huatuo', 'enemy', 2, 70)], mulberry32(77),
  );
  const report = battle();
  expect(report).toEqual(battle());
  expect(report.events.some(e => e.kind === 'combo')).toBe(true);
  const state = new Map<string, number>();
  for (const event of report.events) {
    if (event.kind === 'combo') expect(event.rageChanges).toBeUndefined();
    for (const change of event.rageChanges ?? []) {
      const key = change.side + ':' + change.slot;
      expect(change.before).toBe(state.get(key) ?? report.rage!.initial);
      expect(change.after).toBeGreaterThanOrEqual(0);
      expect(change.after).toBeLessThanOrEqual(report.rage!.threshold);
      state.set(key, change.after);
    }
  }
  expect(state.has('player:0') && state.has('enemy:0')).toBe(true);
});

it('普疗充能、群疗耗怒但不增加治疗对象怒气；致命一击不给怒气', () => {
  const medic = unit('huatuo', 'player', 2, 120);
  const report = runBattle([medic], [unit('caoren', 'enemy', 0, 30)], () => 0.5);
  const moves = report.events.filter(e => e.actorId === medic.id);
  expect(moves[0].hits[0].heal).toBe(true);
  expect(moves[0].rageChanges).toEqual([{ side: 'player', slot: 2, before: 0, after: 50, reason: 'normal' }]);
  const heal = moves.find(e => e.skill)!;
  expect(heal.hits[0].heal).toBe(true);
  expect(heal.rageChanges).toEqual([{ side: 'player', slot: 2, before: 100, after: 0, reason: 'cast' }]);
  const dying = unit('caoren', 'enemy', 0, 30);
  dying.hp = 1;
  const fatal = runBattle([unit('zhangfei', 'player', 0, 50)], [dying], () => 0.5);
  expect(fatal.events[0].hits[0].hpAfter).toBe(0);
  expect(fatal.events[0].rageChanges?.some(r => r.reason === 'hit')).toBe(false);
});

it('技能伤害给每名存活目标各记一次怒气，旧调度用于无怒气基线', () => {
  const battle = (old = false): BattleResult => runBattle(
    [unit('caocao', 'player', 0, 10)],
    [unit('caoren', 'enemy', 0, 30), unit('zhangfei', 'enemy', 2, 20)],
    () => 0.5, old ? { skillTiming: 'rounds' } : {},
  );
  const event = battle().events.find(e => e.actorId === 'caocao' && e.skill)!;
  expect(event.rageChanges?.filter(e => e.reason === 'hit').map(e => e.slot)).toEqual([0, 2]);
  const old = battle(true);
  expect(old.rage).toBeUndefined();
  expect(old.events.some(e => e.rageChanges)).toBe(false);
});
