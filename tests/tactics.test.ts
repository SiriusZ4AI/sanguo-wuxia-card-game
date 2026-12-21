import { expect, it } from 'vitest';
import { makeCombatant, runBattle } from '../src/core/battle';
import { HEROES } from '../src/core/data';
import { mulberry32 } from '../src/core/rng';
import { previewCombos, previewTroops, TACTICS, troopForRole, troopMultiplier } from '../src/core/tactics';

it('全卡池有兵种；只在方向正确时克制，谋士医师中立', () => {
  expect(HEROES.every((h) => troopForRole(h.role))).toBe(true);
  for (const [a, d] of [['骑兵','弓兵'],['弓兵','步兵'],['步兵','骑兵']] as const) {
    expect(troopMultiplier(a, d)).toBe(1 + TACTICS.troops.bonus);
    expect(troopMultiplier(d, a)).toBe(1);
  }
  expect(troopMultiplier('谋士','医师')).toBe(1);
  expect(previewTroops(['zhangfei', null, 'huangzhong']).map((x) => [x.slot, x.troop])).toEqual([[0,'步兵'],[2,'弓兵']]);
});

function replay(killMember = false) {
  const player = ['zhangfei','guanyu','liubei'].map((id, i) => makeCombatant(id, 10, 'player', i));
  const enemy = [makeCombatant('caoren', 10, 'enemy', 0)];
  // 保证双方都有足够行动，方便独立验证技能周期。
  for (const a of [...player, ...enemy]) { a.atk = 10; a.hp = a.maxHp = 9900; }
  if (killMember) { player[1].hp = 0; player[2].hp = 0; }
  return runBattle(player, enemy, mulberry32(77));
}

it('含合击独立事件，同种子战报一致，合击保持原冷却节奏', () => {
  const result = replay();
  expect(result.events).toEqual(replay().events);
  const combos = result.events.filter((e) => e.kind === 'combo');
  const peach = combos.filter((e) => e.comboId === 'peach_oath');
  expect(peach.length).toBeGreaterThan(1);
  expect(peach[0].round).toBe(TACTICS.combos[0].firstRound);
  expect(peach[1].round - peach[0].round).toBeGreaterThanOrEqual(TACTICS.combos[0].cooldown);
  expect(peach[0].comboMembers).toContain('liubei');
  expect(result.events.some((e) => e.round === 3 && e.skill && !e.kind)).toBe(true);
  expect(replay(true).events.some((e) => e.kind === 'combo')).toBe(false);
});

it('预览与实际按存活成员门槛，重复成员不充数', () => {
  expect(previewCombos(['zhangfei','zhangfei',null])[0].ready).toBe(false);
  expect(previewCombos(['zhangfei','guanyu'])[0].ready).toBe(true);
});

it('每位武将都能组成可实战触发的缘分；新角色配对不需要未实装武将', () => {
  for (const hero of HEROES) {
    const def = TACTICS.combos.find(c => hero.tags.includes(c.tag));
    expect(def, hero.id).toBeDefined();
    const holders = HEROES.filter(h=>h.tags.includes(def!.tag));
    expect(holders.length).toBeGreaterThanOrEqual(def!.minMembers);
  }
  expect(TACTICS.troops.bonus).toBe(.12);
  expect(TACTICS.combos.every(c=>c.firstRound===2||c.firstRound===3)).toBe(true);
  const ids=['lvbu','diaochan'];
  const preview=previewCombos(ids).find(c=>c.id==='frontier')!;
  expect(preview.ready).toBe(true);
  const a=ids.map((id,i)=>makeCombatant(id,15,'player',i));
  const b=[makeCombatant('caoren',15,'enemy',0)];
  for(const fighter of [...a,...b]) {fighter.atk=10; fighter.hp=fighter.maxHp=10000;}
  expect(runBattle(a,b,mulberry32(17)).events.find(e=>e.comboId==='frontier')?.round).toBe(preview.firstRound);
});
