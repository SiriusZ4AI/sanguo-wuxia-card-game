import { expect, it } from 'vitest';
import { ACHIEVEMENTS, achievementProgress, claimAchievement, newAchievementState, recordAchievementBattle } from '../src/core/achievements';
import { activityState, claimActivityChest, newActivityState, recordActivity } from '../src/core/activity';
import { STAGES } from '../src/core/data';
import { playArena } from '../src/core/arena';
import { startExpedition, settleExpedition } from '../src/core/expedition';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { todayKey } from '../src/core/daily';
import type { BattleEvent } from '../src/core/battle';
const now = new Date(2026,11,19,12).getTime(), nextDay = new Date(2026,11,20,0).getTime();

it('长期目标可从旧档推导，成就至少 24 项且无重复 ID，领取一次', () => {
  const save = newSave(now);
  expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(24);
  expect(new Set(ACHIEVEMENTS.map(a => a.id)).size).toBe(ACHIEVEMENTS.length);
  expect(claimAchievement(save, 'chapters-1')).toBeNull();
  save.clearedStages = STAGES.filter(s => s.chapter === 1).map(s => s.id);
  const claimed = claimAchievement(save, 'chapters-1')!;
  expect(claimed.save.coins).toBe(save.coins + claimed.reward.coins);
  expect(claimAchievement(claimed.save, 'chapters-1')).toBeNull();
  expect(save.achievements.claimed).toEqual([]);
  const gear = claimed.save.heroes.zhangfei.equip;
  claimed.save.heroes.zhangfei.equip = { ...gear, weapon: {quality:'blue', level:7, setId:'qingfeng', nameIdx:0} };
  expect(achievementProgress(claimed.save).find(a => a.id === 'gear-6')?.value).toBeGreaterThanOrEqual(7);
  expect(achievementProgress(claimed.save).find(a => a.id === 'chapters-1')).toMatchObject({value: 1, claimed: true});
});
it('只记录己方合击，竞技和历练实战/结算自动记账，不能重复结算', () => {
  const save = newSave(now);
  const combos = recordAchievementBattle(save, {events: [
    {kind:'combo', actorSide:'player'}, {kind:'combo', actorSide:'enemy'}, {actorSide:'player'},
  ] as BattleEvent[]});
  expect(combos.achievements.combos).toBe(1);
  const fight = playArena(combos, now, 100);
  if (!fight.ok) throw Error('测试竞技场未入战');
  expect(fight.save.activity.arena).toBe(1);
  const exp = startExpedition(fight.save, 123, now)!;
  const abandoned = settleExpedition({...exp, expedition:{...exp.expedition,run:{...exp.expedition.run!,phase:'lost'}}}, undefined, now)!;
  expect(abandoned.save.activity.expedition).toBe(0);
  const result = settleExpedition({...exp, expedition:{...exp.expedition,run:{...exp.expedition.run!,phase:'won',cleared:6}}}, undefined, now)!;
  expect(result.save.activity.expedition).toBe(1);
  expect(result.save.achievements.expeditions).toBe(1);
  expect(settleExpedition(result.save, undefined, now)).toBeNull();
});
it('轻度 54 点、完成 100 点；跨天重置，旧天不能再领奖', () => {
  let save = newSave(now);
  save.signIn.lastDate = todayKey(now);
  save.daily = { date: todayKey(now), pulls: 10, stages: 8, levelups: 3, claimed: ['pull1','stage3'] };
  expect(activityState(save, now).points).toBe(54);
  expect(claimActivityChest(save, 60, now)).toBeNull();
  save = claimActivityChest(save, 40, now)!.save;
  expect(claimActivityChest(save, 'stride', now)).toBeNull();
  save.daily.claimed.push('stage8','levelup3');
  for (let i=0;i<6;i++) save = recordActivity(recordActivity(save,'arena',now),'expedition',now);
  expect(activityState(save, now).points).toBe(100);
  expect(activityState(save, now).sources.find(s => s.kind==='arena')?.count).toBe(3);
  save = claimActivityChest(save, 'summit', now)!.save;
  expect(activityState(save, nextDay)).toMatchObject({points:0, claimed:[]});
  expect(claimActivityChest(save, 100, nextDay)).toBeNull();
  save = recordActivity(save,'arena',nextDay);
  expect(claimActivityChest(save, 20, now)).toBeNull();
});
it('v7/v8 迁移只补新字段，保存并往返当日进度', () => {
  const live = newSave(now);
  live.arena.points = 845;
  live.event = {startedAt:now,cleared:['a'],claimedTasks:[],tokens:12,exchanged:{},dailyClaims:0,mainBattles:0};
  const {achievements,activity,boss,...old} = live;
  const v7 = migrateSave({...old,version:7});
  expect(v7).toMatchObject({...old,version: 27,achievements:newAchievementState(),activity:newActivityState()});
  const v8 = migrateSave({...old,boss,expedition:{...old.expedition,materials:5},version:8});
  const next = recordActivity(v8,'arena',now);
  expect(next.expedition.materials).toBe(5);
  expect(importSaveCode(exportSaveCode(next))).toEqual(next);
});
