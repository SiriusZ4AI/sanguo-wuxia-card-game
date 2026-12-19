import { expect, it } from 'vitest';
import { DUNGEONS, challengeDungeon, dungeonState, newDungeonState, trainDungeonHero } from '../src/core/dungeons';
import { STAGES } from '../src/core/data';
import { levelUpCost } from '../src/core/progression';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import type { SaveData } from '../src/core/types';
const today = new Date(2026,11,19,12).getTime();
const tomorrow = new Date(2026,11,20,0).getTime();
const fight = { dungeonId: 'gold', tierId: 'scout', mode: 'fight' } as const;
const sweep = { ...fight, mode: 'sweep' } as const;
function strong() {
  const s = newSave(today);
  for (const hero of Object.values(s.heroes)) hero.level = 30;
  return s;
}
function victory(s: SaveData, request: Parameters<typeof challengeDungeon>[1], time = today) {
  const result = challengeDungeon(s, request, time);
  if (!result.ok || !result.won) throw Error('测试阵容未获胜');
  return result;
}

it('按通关整章解锁；每日次数独立且难度共享，胜后才可扫荡且跨日保留', () => {
  const s = strong();
  expect(dungeonState(s, today).dungeons).toHaveLength(4);
  expect(challengeDungeon(s, sweep, today)).toMatchObject({ok:false,reason:'not_cleared'});
  expect(challengeDungeon(s, {...fight,tierId:'veteran'},today)).toMatchObject({ok:false,reason:'locked'});
  s.clearedStages = STAGES.filter(x => x.chapter <= 2).map(x => x.id);
  const first = victory(s, fight);
  expect(first.battle).toBeDefined();
  expect(first.save.stamina).toBe(s.stamina - DUNGEONS.staminaCost);
  expect(first.save.coins).toBe(s.coins + first.reward.coins);
  const second = victory(first.save, sweep);
  expect(second.battle).toBeUndefined();
  expect(challengeDungeon(second.save,{...fight,tierId:'veteran'},today)).toMatchObject({ok:false,reason:'daily_limit'});
  expect(dungeonState(second.save,today).dungeons.find(d=>d.id==='training')?.remaining).toBe(2);
  const reset = victory(second.save,sweep,tomorrow);
  expect(dungeonState(reset.save,tomorrow).dungeons[0]).toMatchObject({remaining:1});
  expect(challengeDungeon(reset.save,sweep,today)).toMatchObject({ok:false,reason:'locked'});
  expect(s.dungeons).toEqual(newDungeonState());
});
it('体力不足与非法目标不扣次数，失败扣票但不解锁扫荡', () => {
  const s = newSave(today);
  expect(challengeDungeon({...s,stamina:0}, fight, today)).toMatchObject({ok:false,reason:'stamina'});
  expect(challengeDungeon(s, {...fight,dungeonId:'shards',shardHeroId:'bad'}, today)).toMatchObject({ok:false,reason:'invalid_shard_target'});
  s.formation = ['xiaoqiao',null,null,null,null];
  const r = challengeDungeon(s,fight,today);
  if (!r.ok) throw Error(r.reason);
  expect(r.won).toBe(false);
  expect(r.reward).toBeNull();
  expect(r.save.coins).toBe(s.coins);
  expect(challengeDungeon(r.save,sweep,today)).toMatchObject({ok:false,reason:'not_cleared'});
  expect(dungeonState(r.save,today).dungeons[0].remaining).toBe(1);
});
it('碎片只进选定武将、神兵材料入原有账户；教习札仅抵正常升级成本', () => {
  const s = strong();
  const shards = victory(s,{...fight,dungeonId:'shards',shardHeroId:'zhaoyun'});
  expect(shards.save.heroes.zhaoyun.shards).toBe(s.heroes.zhaoyun.shards + shards.reward.shards);
  const artifact = victory(shards.save,{...fight,dungeonId:'artifact'});
  expect(artifact.save.boss.materials).toBe(s.boss.materials + artifact.reward.artifactMaterials);
  const training = victory(artifact.save,{...fight,dungeonId:'training'});
  training.save.heroes.xiaoqiao = {...training.save.heroes.xiaoqiao,level:1};
  expect(trainDungeonHero(training.save,'xiaoqiao',levelUpCost(1)+1,today)).toBeNull();
  const credits = training.reward.trainingCredits;
  const trained = trainDungeonHero(training.save,'xiaoqiao',credits,today)!;
  expect(trained.heroes.xiaoqiao.level).toBe(2);
  expect(trained.coins).toBe(training.save.coins - levelUpCost(1) + credits);
  expect(trained.daily.levelups).toBe(1);
  expect(trained.dungeons.trainingCredits).toBe(training.save.dungeons.trainingCredits - credits);
  expect(training.save.daily.levelups).toBe(0);
});
it('v5/6/7 存档按版本迁移，成就、活跃、Boss、已有副本状态不丢', () => {
  const {dungeons, ...old} = strong();
  old.boss.materials = 7;
  old.achievements.combos = 55;
  const migrated = migrateSave({...old,version:7});
  expect(migrated).toMatchObject({...old,version:8,dungeons:newDungeonState()});
  const done = victory(migrated,fight).save;
  expect(importSaveCode(exportSaveCode(done))).toEqual(done);
  expect(migrateSave({...old,version:6}).boss.materials).toBe(7);
  expect(migrateSave({...old,version:5}).dungeons).toEqual(newDungeonState());
  expect(() => migrateSave({...done,dungeons:{...done.dungeons,trainingCredits:-1}})).toThrow(/材料副本/);
});
