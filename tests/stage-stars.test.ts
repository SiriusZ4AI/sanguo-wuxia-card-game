import { describe, expect, it } from 'vitest';
import { makeCombatant, type BattleResult } from '../src/core/battle';
import { STAGES } from '../src/core/data';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { chapterStarProgress, claimChapterStarChest, getStageStars, recordStageStars, stageStarGoal, stageStarReview, stageStarRoundLimit, stageSweepReward } from '../src/core/stage-stars';

function battle(rounds: number, casualty = false, win = true): BattleResult {
  const playerTeam = [makeCombatant('zhangfei', 1, 'player', 0), makeCombatant('zhaoyun', 1, 'player', 1)];
  if (casualty) playerTeam[0].hp = 0;
  return { win, rounds, playerTeam, events: [], enemyTeam: [] };
}

describe('主线关卡评价', () => {
  it('快打和保全是独立条件，每次按实战结算，不记败仗、未通关或非主线', () => {
    const save = newSave();
    const limit = stageStarRoundLimit('1-1')!;
    expect(stageStarRoundLimit('6-1')).toBeGreaterThan(limit);
    expect(recordStageStars(save, '1-1', battle(1)).earned).toBe(0);
    save.clearedStages.push('1-1', 'elite-1');
    expect(recordStageStars(save, 'elite-1', battle(1)).earned).toBe(0);
    expect(recordStageStars(save, '1-1', battle(1, false, false)).earned).toBe(0);
    expect(recordStageStars(save, '1-1', battle(limit + 1, true)).earned).toBe(1);
    expect(recordStageStars(save, '1-1', battle(limit, true)).earned).toBe(2);
    expect(recordStageStars(save, '1-1', battle(limit + 1)).earned).toBe(2);
    expect(getStageStars(save, '1-1')).toBe(2);
    expect(recordStageStars(save, '1-1', battle(limit)).earned).toBe(3);
    expect(recordStageStars(save, '1-1', battle(limit + 1, true))).toEqual({ earned: 1, previous: 3, best: 3 });
    expect(getStageStars(save, '1-1')).toBe(3);
  });

  it('v13 仅对已过主线补一星，锁装、已命名预设以及原货币保持', () => {
    const old = newSave();
    const codePayload = { ...old, version: 13, stageStars: undefined };
    codePayload.clearedStages.push('1-1', '1-2', '1-2', '1-3x');
    codePayload.formationPresetNames = ['推图', '竞技', '讨伐'];
    const weapon = codePayload.heroes.zhangfei.equip?.weapon;
    expect(weapon).toBeDefined();
    weapon!.locked = true;
    const restored = migrateSave(codePayload);
    expect(restored.version).toBe(32);
    expect(restored.clearedStages).toEqual(codePayload.clearedStages);
    expect(restored.stageStars).toEqual({ best: { '1-1': 1, '1-2': 1 }, claimedChests: [] });
    expect(chapterStarProgress(restored, 1).stars).toBe(2);
    expect(restored.formationPresetNames).toEqual(codePayload.formationPresetNames);
    expect(restored.heroes.zhangfei.equip?.weapon.locked).toBe(true);
    expect(restored.ingots).toBe(old.ingots);
  });
});

describe('章节宝箱', () => {
  it('按档位和章节独立领取，重复点击与重新导入都不重复发奖', () => {
    const save = newSave();
    const stages = STAGES.filter((stage) => stage.chapter === 1);
    expect(chapterStarProgress(save, 999)).toEqual({ stars: 0, maxStars: 0, chests: [] });
    expect(claimChapterStarChest(save, 1, 'bronze')).toBeNull();
    save.clearedStages.push(...stages.map((stage) => stage.id));
    expect(chapterStarProgress(save, 1)).toMatchObject({ stars: 8, maxStars: 24 });
    expect(claimChapterStarChest(save, 2, 'bronze')).toBeNull();
    for (const stage of stages) recordStageStars(save, stage.id, battle(1, true));
    expect(chapterStarProgress(save, 1).stars).toBe(16);
    expect(claimChapterStarChest(save, 1, 'bronze')).not.toBeNull();
    expect(claimChapterStarChest(save, 1, 'silver')).not.toBeNull();
    expect(claimChapterStarChest(save, 1, 'gold')).toBeNull();
    expect(claimChapterStarChest(save, 1, 'nonexistent')).toBeNull();
    for (const stage of stages) recordStageStars(save, stage.id, battle(1));
    expect(chapterStarProgress(save, 1).stars).toBe(24);
    const tickets = save.tickets;
    expect(claimChapterStarChest(save, 1, 'gold')).not.toBeNull();
    expect(save.tickets).toBe(tickets + 1);
    expect(claimChapterStarChest(save, 1, 'gold')).toBeNull();
    const reloaded = importSaveCode(exportSaveCode(save));
    expect(reloaded.stageStars).toEqual(save.stageStars);
    expect(chapterStarProgress(reloaded, 1).chests.every((row) => row.claimed)).toBe(true);
    expect(claimChapterStarChest(reloaded, 1, 'gold')).toBeNull();
    expect(reloaded.tickets).toBe(tickets + 1);
  });
});

it('四至六章同序首通铜钱逐关不低于第三章，末关原奖励不减', () => {
  const third = STAGES.filter(s => s.chapter === 3);
  expect(third.map(s => s.firstClear.coins)).toEqual([10000,10500,11000,11500,12000,12500,13000,13500]);
  for (const [chapter, boss] of [[4, 14000], [5, 15200], [6, 16400]]) {
    const rows = STAGES.filter(s => s.chapter === chapter);
    expect(rows).toHaveLength(third.length);
    for (const [i, stage] of rows.entries()) expect(stage.firstClear.coins).toBeGreaterThanOrEqual(third[i].firstClear.coins);
    expect(rows.at(-1)?.firstClear.coins).toBe(boss);
  }
});

it('耐久关可慢打，快攻关仍看回合；总血量边界不四舍五入，旧三星不回退', () => {
  const save = newSave();
  save.clearedStages.push('4-1', '4-2');
  expect(stageStarGoal('4-1')).toMatchObject({ kind: 'rounds', target: 13 });
  expect(stageStarGoal('4-2')).toMatchObject({ kind: 'health', target: 70 });
  const strong = battle(20);
  strong.playerTeam.forEach(u => { u.maxHp = 1000; u.hp = 700; });
  expect(stageStarReview('4-1', strong).earned).toBe(2);
  expect(recordStageStars(save, '4-2', strong)).toMatchObject({ earned: 3, best: 3 });
  strong.playerTeam[0].hp--;
  expect(stageStarReview('4-2', strong)).toMatchObject({ earned: 2, missing: ['全队剩余血量 69%（需 ≥70%）'] });
  expect(recordStageStars(save, '4-2', strong)).toEqual({ earned: 2, previous: 3, best: 3 });
  expect(getStageStars(importSaveCode(exportSaveCode(save)), '4-2')).toBe(3);
});

it('已通一/二星都能扫荡，三星仅加基础铜钱，VIP 独立且报价不改档', () => {
  const save = newSave();
  const stage = STAGES.find(s => s.id === '4-2')!;
  expect(stageSweepReward(save, stage.id)).toBeNull();
  save.clearedStages.push(stage.id);
  const base = stageSweepReward(save, stage.id);
  expect(base).toEqual({ ...stage.rewards, threeStarCopperPct: 0, starCopper: 0 });
  save.stageStars.best[stage.id] = 2;
  expect(stageSweepReward(save, stage.id)).toEqual(base);
  save.stageStars.best[stage.id] = 3;
  const before = structuredClone(save);
  const starCopper = Math.round(stage.rewards.coins * 0.05);
  expect(stageSweepReward(save, stage.id, 0.15)).toEqual({
    coins: Math.round(stage.rewards.coins * 1.15) + starCopper,
    ingots: Math.round(stage.rewards.ingots * 1.15),
    threeStarCopperPct: 5, starCopper,
  });
  expect(save).toEqual(before);
  expect(stageSweepReward(save, 'not-a-stage')).toBeNull();
});
