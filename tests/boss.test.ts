import { expect, it } from 'vitest';
import { BOSS, bossView, challengeBoss, claimBossReward, newBossState } from '../src/core/boss';
import { newShopState } from '../src/core/shop';
import { STAGES } from '../src/core/data';
import { startExpedition } from '../src/core/expedition';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';

const t = (day: number, hour = 0) => new Date(2026, 11, day, hour).getTime();
const monday = t(21, 9);
const tuesday = t(22);

it('轮换从本地周一开始；模拟榜单可复现、名字不重复、随时间单调推进', () => {
  const save = newSave(monday);
  const week = Array.from({ length: 7 }, (_, i) => bossView(save, t(21 + i)).boss.id);
  expect(new Set(week).size).toBe(7);
  expect(bossView(save, t(28)).boss.id).toBe(week[0]);
  const early = bossView(save, monday);
  const late = bossView(save, t(21, 22));
  expect(bossView(save, monday)).toEqual(early);
  expect(early.leaderboard).toHaveLength(BOSS.ai.count + 1);
  expect(new Set(early.leaderboard.map((r) => r.name)).size).toBe(BOSS.ai.count + 1);
  for (const earlyRow of early.leaderboard) expect(late.leaderboard.find(r => r.id === earlyRow.id)!.damage).toBeGreaterThanOrEqual(earlyRow.damage);
  expect(late.worldHp).toBeLessThan(early.worldHp);
  expect(early.rank).toBeNull();
  expect(save.boss).toEqual(newBossState());
});

it('按整章决定血量；已出刀日内锁定，次日才切换；回拨日期不能再次出刀', () => {
  const save = newSave(monday);
  const stageList = STAGES.filter(s => s.chapter === 1).map(s => s.id);
  save.clearedStages = stageList.slice(0, -1);
  expect(bossView(save, monday).chapter).toBe(0);
  const a = challengeBoss(save, monday)!.save;
  a.clearedStages = stageList;
  expect(bossView(a, monday).chapter).toBe(0);
  expect(bossView(a, tuesday).worldMaxHp).toBeGreaterThan(bossView(a, monday).worldMaxHp);
  const b = challengeBoss(a, tuesday)!.save;
  expect(bossView(b, monday).locked).toBe(true);
  expect(challengeBoss(b, monday)).toBeNull();
});

it('出刀复用战斗，计首领实际扣血而不计小怪；空阵容拒绝、每本地日限三次', () => {
  const wednesday = t(23, 9);
  const save = newSave(wednesday);
  const a = challengeBoss(save, wednesday)!;
  expect(a).toEqual(challengeBoss(save, wednesday));
  expect(a.damage).toBeGreaterThan(0);
  const enemy = a.battle.enemyTeam.find(e => e.id === a.view.boss.id)!;
  expect(a.battle.enemyTeam).toHaveLength(3);
  expect(a.damage).toBe(enemy.maxHp - Math.max(0, enemy.hp));
  expect(a.view.damageByAttempt).toEqual([a.damage]);
  const b = challengeBoss(a.save, wednesday)!;
  const c = challengeBoss(b.save, wednesday)!;
  expect(c.view.damage).toBe(a.damage + b.damage + c.damage);
  expect(challengeBoss(c.save, wednesday)).toBeNull();
  expect(challengeBoss(c.save, t(24))!.view.attemptsLeft).toBe(2);
  expect(challengeBoss({ ...save, formation: [null,null,null,null,null] }, wednesday)).toBeNull();
});

it('击杀后仍可计榜；隔日结算保留未领奖，未参战不发，跨档后也不能重复领奖', () => {
  const save = newSave(monday);
  expect(bossView(save, tuesday).pending).toEqual([]);
  const a = challengeBoss(save, t(21, 23))!;
  // Arrange a defeated global boss without changing the independent personal battle target.
  a.save.boss.day!.damage[0] = a.view.worldMaxHp;
  expect(bossView(a.save, t(21, 23)).worldHp).toBe(0);
  const b = challengeBoss(a.save, t(21, 23))!;
  expect(b.damage).toBeGreaterThan(0);
  expect(claimBossReward(b.save, b.view.date, t(21, 23))).toBeNull();
  const withAnotherDay = challengeBoss(b.save, tuesday)!.save;
  expect(bossView(withAnotherDay, t(25)).pending.map(p => p.date)).toEqual(['2026-12-21','2026-12-22']);
  const claimed = claimBossReward(withAnotherDay, b.view.date, t(25))!;
  expect(claimed.settlement.killed).toBe(true);
  expect(claimed.settlement.rank).toBe(1);
  expect(claimed.settlement.reward.ingots).toBe(BOSS.rewards[0].ingots + BOSS.killBonus.ingots);
  expect(claimed.save.shardChoice).toBe(save.shardChoice + claimed.settlement.reward.shards);
  expect(claimed.save.expedition.materials).toBe(save.expedition.materials + claimed.settlement.reward.materials);
  const imported = importSaveCode(exportSaveCode(claimed.save));
  expect(claimBossReward(imported, b.view.date, t(25))).toBeNull();
  expect(bossView(imported, t(25)).pending).toHaveLength(1);
});

it('v7 旧档的历练、竞技、活动与货币原样保留；v8 往返并拒绝无效状态', () => {
  const old = startExpedition(newSave(monday), 1234, monday)!;
  old.arena = { ...old.arena, points: 777, challenges: 4 };
  old.codex.claimed = ['owned-5'];
  old.coins = 4321;
  old.artifactShards = 17;
  old.artifacts = { levels:{iron_blade:2}, equippedByHero:{zhangfei:'iron_blade'}, owned:{iron_blade:true}, stars:{iron_blade:1}, grades:{iron_blade:1} };
  old.tickets = 23;
  old.shardChoice = 11;
  old.shop = { ...newShopState(), totalSpent: 1288, cumulativeClaimed: [68,128], topupFirstUsed: [6], titles: ['试用'], equippedTitle: '试用' };
  old.heroes.zhangfei.equip = { weapon: { level: 9, quality: 'orange', setId: 'qingfeng', nameIdx: 2 } };
  old.equipment.bag = [{ uid:'eq-9', slot:'weapon', level:0, quality:'purple', setId:'qingfeng', nameIdx:1 }];
  old.equipment.nextUid = 10;
  const { boss, ...prior } = old;
  const legacy = { ...prior, version: 7, event: { claimed: ['test'], example: 7 } };
  const upgraded = migrateSave(legacy);
  expect(upgraded).toMatchObject({ ...legacy, version: 13, boss: newBossState() });
  const next = challengeBoss(upgraded, monday)!.save;
  expect(importSaveCode(exportSaveCode(next))).toEqual(next);
  expect(() => migrateSave({ ...next, boss: { ...next.boss, day: { ...next.boss.day, damage: [-1] } } })).toThrow(/讨伐/);
  expect(() => migrateSave({ ...next, boss: undefined })).toThrow(/讨伐/);
});


it('复用既有历练 VIP 特权，讨伐额外次数不超过配置', () => {
  const save = newSave(monday);
  save.shop = { ...newShopState(), totalSpent: 12888 };
  let next = save;
  for (let i=0; i<BOSS.dailyAttempts + BOSS.maxVipExtraAttempts; i++) next = challengeBoss(next, monday)!.save;
  expect(bossView(next,monday).attemptsUsed).toBe(4);
  expect(challengeBoss(next,monday)).toBeNull();
});
