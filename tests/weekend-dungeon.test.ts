import { expect, it } from 'vitest';
import { STAGES } from '../src/core/data';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { challengeWeekendDungeon, visitWeekendDungeon, weekendCalendar, weekendDungeonStatus } from '../src/core/weekend-dungeon';

const t = (d: number, h = 0) => +new Date(2026, 11, d, h);
const sat = t(19), sun = t(20), mon = t(21), nextSat = t(26);
const strong = () => {
  const s = newSave(t(18));
  s.clearedStages = STAGES.filter(x => x.chapter <= 2).map(x => x.id);
  for (const hero of Object.values(s.heroes)) {
    hero.level = 80;
    hero.star = 5;
  }
  return s;
};
const request = (save: ReturnType<typeof newSave>, when: number, routeId = 'manuals') => {
  const view = weekendDungeonStatus(save, when);
  return { routeId, week: view.calendar!.week, expectedUsed: view.used };
};

it('设备本地周六 00:00 打开，周一 00:00 关闭；跨年仍按周一分账', () => {
  expect(weekendCalendar(sat - 1)).toMatchObject({ week: '2026-12-14', isWeekend: false, opensAt: sat, nextOpensAt: sat });
  expect(weekendCalendar(mon - 1)).toMatchObject({ week: '2026-12-14', isWeekend: true, closesAt: mon, nextOpensAt: nextSat });
  expect(weekendCalendar(mon)).toMatchObject({ week: '2026-12-21', isWeekend: false, opensAt: nextSat });
  expect(weekendCalendar(+new Date(2027, 0, 2))).toMatchObject({ week: '2026-12-28', isWeekend: true });
  expect(weekendCalendar(NaN)).toBeNull();
  const spring = +new Date(2026, 2, 9);
  expect(weekendCalendar(spring - 1)).toMatchObject({ isWeekend: true, closesAt: spring });
  expect(weekendCalendar(spring)).toMatchObject({ isWeekend: false, week: '2026-03-09' });
});

it('须通完第二章，界面是只读；工作日、空阵容都不掉体力', () => {
  const save = strong(), start = structuredClone(save);
  expect(weekendDungeonStatus(save, sat)).toMatchObject({ open: true, remaining: 2, hasRedDot: false, staminaCost: 6 });
  expect(save).toEqual(start);
  expect(challengeWeekendDungeon(save, request(save, mon), mon)).toEqual({ ok: false, reason: 'closed' });
  const empty = { ...save, formation: [] };
  expect(challengeWeekendDungeon(empty, request(empty, sat), sat)).toEqual({ ok: false, reason: 'empty_formation' });
  const locked = { ...save, clearedStages: ['2-8'] };
  expect(challengeWeekendDungeon(locked, request(locked, sat), sat)).toEqual({ ok: false, reason: 'locked' });
  expect(save).toEqual(start);
});

it('两次失败共享限次，失败仍花体力；旧按钮不能连续消耗新次数', () => {
  const save = strong();
  const id = Object.keys(save.heroes)[0];
  save.heroes[id].level = 1;
  save.heroes[id].star = 0;
  save.formation = [id];
  const old = request(save, sat, 'artifact');
  const first = challengeWeekendDungeon(save, old, sat);
  expect(first).toMatchObject({ ok: true, won: false, save: { stamina: 114 }, reward: null });
  if (!first.ok) throw new Error('首战未执行');
  expect(challengeWeekendDungeon(first.save, old, sat)).toEqual({ ok: false, reason: 'stale' });
  const second = challengeWeekendDungeon(first.save, request(first.save, sun, 'shards'), sun);
  expect(second).toMatchObject({ ok: true, won: false });
  if (!second.ok) throw new Error('次战未执行');
  expect(challengeWeekendDungeon(second.save, request(second.save, sun), sun)).toEqual({ ok: false, reason: 'attempt_limit' });
});

it('一次胜利当场入账且同周三路共享；储备自动补差，不增加日常/活跃/战令/材料次数', () => {
  const save = strong();
  save.stamina = 2;
  save.staminaUpdatedAt = sat;
  save.staminaReserve = 8;
  const res = challengeWeekendDungeon(save, request(save, sat, 'shards'), sat);
  expect(res).toMatchObject({ ok: true, won: true, reward: { shardChoice: 2 }, save: {
    stamina: 0, staminaReserve: 4, shardChoice: save.shardChoice + 2,
    daily: save.daily, activity: save.activity, battlePass: save.battlePass, dungeons: save.dungeons,
    weekendDungeon: { used: 1, clearedRoute: 'shards' }
  } });
  if (!res.ok) throw new Error('未挑战');
  const restored = importSaveCode(exportSaveCode(res.save));
  expect(challengeWeekendDungeon(restored, request(restored, sun, 'artifact'), sun)).toEqual({ ok: false, reason: 'cleared' });
  expect(restored.shardChoice).toBe(save.shardChoice + 2);
});

it('跨周自然归零，拒绝上周请求；访问后维持日期水位，回拨不重开上周', () => {
  const save = strong();
  const lastWeekRequest = request(save, sat);
  const done = challengeWeekendDungeon(save, lastWeekRequest, sat);
  if (!done.ok) throw new Error('未挑战');
  expect(visitWeekendDungeon(done.save, mon)).toBe(true);
  expect(visitWeekendDungeon(done.save, mon)).toBe(false);
  const restored = importSaveCode(exportSaveCode(done.save));
  expect(weekendDungeonStatus(restored, sun)).toMatchObject({ clockBlocked: true, remaining: 0 });
  expect(challengeWeekendDungeon(restored, lastWeekRequest, sun)).toEqual({ ok: false, reason: 'clock' });
  expect(challengeWeekendDungeon(restored, lastWeekRequest, nextSat)).toEqual({ ok: false, reason: 'stale' });
  expect(weekendDungeonStatus(restored, nextSat)).toMatchObject({ open: true, used: 0, remaining: 2, claimedRoute: null });
});

it('v19 升迁不改角色、储备或奖励，读入不发箱，拒绝不一致的周常账本', () => {
  const old = { ...strong(), version: 19, staminaReserve: 203, weekendDungeon: undefined };
  const migrated = migrateSave(old);
  expect(migrated).toMatchObject({ version: 27, staminaReserve: 203, heroes: old.heroes, weekendDungeon: null, shardChoice: old.shardChoice });
  expect(() => migrateSave({ ...migrated, weekendDungeon: { week: '2026-12-14', lastDate: '2026-12-19', used: 0, clearedRoute: 'manuals' } }))
    .toThrow('周常副本存档无效');
});
