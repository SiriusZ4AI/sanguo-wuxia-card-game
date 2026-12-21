import { describe, expect, it } from 'vitest';
import { makeCombatant, playerFormation, runBattle, type Combatant } from '../src/core/battle';
import { BALANCE, HEROES } from '../src/core/data';
import { newSave } from '../src/core/save';
import { signatureSkillStatus, signatureSplashShares, SIGNATURE_SKILLS } from '../src/core/signature-skills';

const skillRound = BALANCE.battle.skillEveryRounds;
const fighter = (id: string, side: Combatant['side'], slot: number, star?: number, speed = 50) =>
  ({ ...makeCombatant(id, 10, side, slot, star), atk: 100, def: 0, hp: 10000, maxHp: 10000, speed });
const skillIn = (player: Combatant[], enemy: Combatant[], id: string, signatureSkills = true) =>
  runBattle(player, enemy, () => 0.5, { signatureSkills, skillTiming: 'rounds' }).events
    .find(e => e.round === skillRound && e.actorId === id && e.skill && !e.kind)!;
const enemyLine = () => ['caoren','xuchu','zhugeliang','huangzhong'].map((id, i) => fighter(id, 'enemy', i));
const slots = (kind: string, event: ReturnType<typeof skillIn>) => event.signature?.effects.find(e => e.kind === kind)?.slots;

describe('专属技能质变', () => {
  it('全卡池都有三星与五星说明，旧档、各星级与未知卡正确', () => {
    expect(HEROES).toHaveLength(36);
    for (const { id } of HEROES) {
      expect(signatureSkillStatus({ id })?.next?.star).toBe(3);
      for (const [star, tier, next] of [[2, 0, 3], [3, 3, 5], [4, 3, 5], [5, 5, undefined]]) {
        const view = signatureSkillStatus({ id, star });
        expect(view?.currentTier).toBe(tier);
        expect(view?.next?.star).toBe(next);
        expect(view?.tiers.every(t => t.text.length > 8)).toBe(true);
      }
    }
    expect(signatureSkillStatus({ id: 'unknown' })).toBeNull();
  });

  it('三星单体多一击，五星增加减速；不影响主击，无额外目标不重复命中', () => {
    const cast = (star: number, count = 4, enabled = true) =>
      skillIn([fighter('zhaoyun', 'player', 0, star, 100)], enemyLine().slice(0, count), 'zhaoyun', enabled);
    const base = cast(2), third = cast(3), fifth = cast(5);
    expect(base.hits).toHaveLength(1);
    expect(third.hits).toHaveLength(2);
    expect(third.hits[0]).toEqual(base.hits[0]);
    expect(third.hits[1].amount).toBeLessThan(third.hits[0].amount / 2);
    expect(third.hits[1].crit).toBe(false);
    expect(new Set(third.hits.map(h => h.targetSlot)).size).toBe(2);
    expect(slots('slow', fifth)).toEqual([fifth.hits[0].targetSlot]);
    expect(cast(5, 1).hits).toHaveLength(1);
    expect(cast(5, 4, false).signature).toBeUndefined();
  });

  it('前排扩后排、后排扩前排；空排回退全体时不重复命中', () => {
    const guan = () => fighter('guanyu', 'player', 0, 3, 100);
    const front = skillIn([guan()], enemyLine(), 'guanyu');
    expect(front.hits.map(h => h.targetSlot)).toEqual([0, 1, 2]);
    expect(slots('splash', front)).toEqual([2]);
    const back = skillIn([fighter('taishici', 'player', 0, 3, 100)], enemyLine(), 'taishici');
    expect(back.hits.map(h => h.targetSlot)).toEqual([2, 3, 0]);
    const noFront = skillIn([guan()], enemyLine().slice(2), 'guanyu');
    expect(noFront.hits.map(h => h.targetSlot)).toEqual([2, 3]);
    expect(noFront.signature).toBeUndefined();
  });

  it('全体伤害不增加击数，三星减速一人、五星两人，并改变下一回合行动顺序', () => {
    const cast = (star: number) => {
      const allies = [fighter('caocao', 'player', 0, star, 100), fighter('ningchuan', 'player', 1, 0, 93)];
      const enemies = enemyLine();
      enemies[2].speed = 99;
      enemies[3].speed = 97;
      return runBattle(allies, enemies, () => 0.5, { skillTiming: 'rounds' }).events;
    };
    const third = cast(3), fifth = cast(5);
    const event = (events: typeof third) => events.find(e => e.actorId === 'caocao' && e.round === skillRound && e.skill)!;
    expect(event(fifth).hits).toHaveLength(4);
    expect(slots('slow', event(third))).toEqual([2]);
    expect(slots('slow', event(fifth))).toEqual([2, 3]);
    expect(third.filter(e => e.round === skillRound + 1).slice(0, 3).map(e => e.actorId)).toEqual(['caocao', 'huangzhong', 'ningchuan']);
    expect(fifth.filter(e => e.round === skillRound + 1).slice(0, 3).map(e => e.actorId)).toEqual(['caocao', 'ningchuan', 'zhugeliang']);
    expect(fifth.filter(e => e.round === skillRound + 2).slice(0, 3).map(e => e.actorId)).toEqual(['caocao', 'zhugeliang', 'huangzhong']);
  });

  it('全队治疗不重复命中，三星净化，五星护援实际降低伤害', () => {
    const cast = (star: number) => runBattle(
      [fighter('ningchuan', 'player', 0, star, 90), fighter('guchangfeng', 'player', 1, 0, 95)],
      [fighter('caocao', 'enemy', 0, 3, 100), fighter('weiyan', 'enemy', 1, 0, 80)],
      () => 0.5, { skillTiming: 'rounds' });
    const third = cast(3).events, fifth = cast(5).events;
    const spell = fifth.find(e => e.round === skillRound && e.actorId === 'ningchuan')!;
    expect(slots('cleanse', spell)).toEqual([1]);
    expect(slots('guard', spell)?.sort()).toEqual([0, 1]);
    expect(spell.hits.every(h => h.heal)).toBe(true);
    expect(spell.hits).toHaveLength(2);
    const damage = (events: typeof fifth) => events.find(e => e.round === skillRound && e.actorId === 'weiyan')!.hits[0].amount;
    expect(damage(fifth)).toBeLessThan(damage(third));
    expect(fifth.filter(e => e.round === skillRound + 1).slice(0, 3).map(e => e.actorId)).toEqual(['caocao', 'guchangfeng', 'ningchuan']);
  });

  it('实战阵容从现有存档读星；无显式星级的普通敌方不触发', () => {
    const save = newSave(123);
    save.heroes.zhaoyun.star = 3;
    expect(playerFormation(save).find(c => c.id === 'zhaoyun')?.star).toBe(3);
    const e = skillIn([fighter('xuchu', 'player', 0), fighter('caoren', 'player', 1)],
      [fighter('zhaoyun', 'enemy', 0)], 'zhaoyun');
    expect(e.signature).toBeUndefined();
    expect(e.hits).toHaveLength(1);
  });
});

it('五星前排武将只护当前血量比例最低的一人，显式星级的竞技对手也能质变', () => {
  const ally = fighter('ningchuan', 'player', 1, 0, 40);
  ally.hp = 5000;
  const guard = skillIn([fighter('guanyu', 'player', 0, 5, 120), ally], enemyLine(), 'guanyu');
  expect(slots('guard', guard)).toEqual([1]);
  const enemy = fighter('huangzhong', 'enemy', 2, 3, 120);
  const cast = skillIn([fighter('caoren', 'player', 0), fighter('xuchu', 'player', 1)], [enemy], 'huangzhong');
  expect(cast.hits).toHaveLength(2);
  expect(cast.signature?.tier).toBe(3);
});

it('五星后排专属控制的是原命中组，不包含前排溅射目标', () => {
  const foes = enemyLine();
  foes[0].speed = 98;
  foes[3].speed = 72;
  const cast = skillIn([fighter('taishici', 'player', 0, 5, 120)], foes, 'taishici');
  expect(slots('splash', cast)).toEqual([0, 1]);
  expect(slots('slow', cast)).toEqual([3]);
});

it('五星单点/排攻用同一溅射预算，未命中多目标才分摊', () => {
  const total = SIGNATURE_SKILLS.splashFraction;
  expect(signatureSplashShares(0, 4)).toEqual([]);
  expect(signatureSplashShares(3, 4)).toEqual([total]);
  expect(signatureSplashShares(5, 0)).toEqual([]);
  expect(signatureSplashShares(5, 1)).toEqual([total]);
  expect(signatureSplashShares(5, 4)).toEqual([total / 2, total / 2]);
  const enemies = (count: number) => Array.from({ length: count }, (_, i) => fighter('xuchu', 'enemy', i));
  for (const [id, originals] of [['zhaoyun', 1], ['guanyu', 2], ['taishici', 3]] as const) {
    const cast = (star: number) => skillIn([fighter(id, 'player', 0, star, 120)], enemies(5), id);
    const three = cast(3), five = cast(5);
    expect(five.hits.slice(0, originals)).toEqual(three.hits.slice(0, originals));
    expect(new Set(five.hits.map(h => h.targetSlot)).size).toBe(originals + 2);
    expect(five.hits.slice(originals).every(h => !h.crit)).toBe(true);
    const extraDamage = (ev: typeof three) => ev.hits.slice(originals).reduce((sum, hit) => sum + hit.amount, 0);
    expect(Math.abs(extraDamage(five) - extraDamage(three))).toBeLessThanOrEqual(1); // same defenses, rounding only
  }
  const cast = (star: number) => skillIn([fighter('zhaoyun', 'player', 0, star, 120)], enemies(2), 'zhaoyun');
  expect(cast(5).hits).toEqual(cast(3).hits);
});

it('当前和下一形态可直接由一份星级状态渲染', () => {
  const locked = signatureSkillStatus({ id: 'zhaoyun', star: 2 })!;
  const three = signatureSkillStatus({ id: 'zhaoyun', star: 3 })!;
  const five = signatureSkillStatus({ id: 'zhaoyun', star: 5 })!;
  expect(locked.current.star).toBe(0);
  expect(locked.next?.name).toBe(three.current.name);
  expect(three.next?.name).toBe(five.current.name);
  expect(five.current.text).toContain('两人平分');
  expect(five.current).toBe(five.tiers[1]);
  expect(five.next).toBeNull();
});
