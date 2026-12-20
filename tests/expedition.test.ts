import { expect, it } from 'vitest';
import { advanceExpedition, expeditionBattleTeam, expeditionChoices, expeditionMap, EXPEDITION, settleExpedition, startExpedition, stepExpedition } from '../src/core/expedition';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { HERO_BY_ID } from '../src/core/data';

it('种子复现地图，路线相连，敌军与事件引用有效', () => {
  const map = expeditionMap(772);
  expect(map).toEqual(expeditionMap(772));
  expect(map).not.toEqual(expeditionMap(773));
  expect(map.at(-1)?.map((n) => n.kind)).toEqual(['boss']);
  const ids = new Set(map.flat().map((n) => n.id));
  expect(map.flat().every((n) => n.next.every((id) => ids.has(id)) && (n.enemies ?? []).every((id) => HERO_BY_ID.has(id)))).toBe(true);
});

it('每日次数在开局时预扣、同日用满拒绝，跨日恢复；结算奖励不可重复领', () => {
  const day = new Date(2026, 11, 19, 12).getTime();
  let save = newSave(0);
  for (let i = 0; i < EXPEDITION.dailyEntries; i++) {
    const started = startExpedition(save, i, day)!;
    const ended = stepExpedition(started, { type: 'abandon' })!.save;
    const settled = settleExpedition(ended)!;
    expect(settleExpedition(settled.save)).toBeNull();
    save = settled.save;
  }
  expect(startExpedition(save, 3, day)).toBeNull();
  expect(startExpedition(save, 3, day + 86_400_000)).not.toBeNull();
});

it('节点只能从可达集合选，事件进三选一后属性提升只在局内生效', () => {
  const save = startExpedition(newSave(0), 50, 0)!;
  const run = save.expedition.run!;
  expect(advanceExpedition(run, { type: 'node', id: '6:1' })).toBeNull();
  const event = expeditionChoices(run).find((n) => n.kind === 'event')!;
  const inEvent = advanceExpedition(run, { type: 'node', id: event.id })!.run;
  const drafting = advanceExpedition(inEvent, { type: 'event', index: 0 })!.run;
  expect(new Set(drafting.draft).size).toBe(3);
  const upgraded = advanceExpedition({ ...drafting, draft: ['b1', 'b4', 'b7'] }, { type: 'boost', id: 'b1' })!.run;
  expect(expeditionBattleTeam(upgraded)[0].atk).toBeGreaterThan(run.squad[0].atk);
  expect(run.boosts).toEqual([]);
});

it('战斗不接受客户端胜负，结果及局内血线同种子可复现', () => {
  const run = startExpedition(newSave(0), 17, 0)!.expedition.run!;
  const battle = expeditionChoices(run).find((n) => n.kind === 'battle')!;
  const next = advanceExpedition(run, { type: 'node', id: battle.id })!.run;
  expect(advanceExpedition(next, { type: 'battle' })).toEqual(advanceExpedition(next, { type: 'battle' }));
});

it('v4 迁移保留积分、活动与旧进度，v5 中途存档可回到同一节点', () => {
  const { expedition: _, ...old } = newSave(3);
  old.version = 4; old.arena.points = 777; old.clearedStages = ['1-1', '2-1'];
  const migrated = migrateSave(old);
  expect(migrated).toMatchObject({ version: 24, arena: old.arena, clearedStages: old.clearedStages });
  const next = startExpedition(migrated, 25, 0)!;
  expect(importSaveCode(exportSaveCode(next))).toEqual(next);
});
