import { expect, it } from 'vitest';
import { achievementProgress } from '../src/core/achievements';
import { makeCombatant } from '../src/core/battle';
import { BALANCE, HEROES, STAGES } from '../src/core/data';
import { trainDungeonHero } from '../src/core/dungeons';
import { heroLevelCap, heroLevelUnlock, levelGrowthSteps } from '../src/core/hero-level';
import { heroLevelQuote, heroLevelStatus, levelUpCost, levelUpCostTo, raiseHeroLevels, statsAt } from '../src/core/progression';
import { reassignHero } from '../src/core/reassignment';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';

const clear = (chapter: number) => STAGES.filter(s => s.chapter <= chapter).map(s => s.id);

it('requires complete consecutive chapters for 40/50 and exposes the next gate', () => {
  const save = newSave(0);
  expect(heroLevelUnlock(save)).toMatchObject({ cap: 30, maximum: 50, next: { cap: 40, chapter: 6 } });
  save.clearedStages = ['5-8', '6-8'];
  expect(heroLevelCap(save)).toBe(30);
  save.clearedStages = clear(5);
  expect(heroLevelCap(save)).toBe(30);
  save.clearedStages = clear(6);
  expect(heroLevelUnlock(save)).toMatchObject({ cap: 40, next: { cap: 50, chapter: 6, heroLevel: 40, awakening: 2 } });
  save.heroes.zhangfei.level = 40;
  save.heroes.zhaoyun.awakening = 2;
  expect(heroLevelCap(save)).toBe(40); // must be the same hero
  save.heroes.zhangfei.awakening = 2;
  expect(heroLevelUnlock(save)).toEqual({ cap: 50, maximum: 50, next: null });
});

it('keeps all Lv.1–30 stats and costs, then reduces growth on both sides', () => {
  const rawCost = (lv: number) => BALANCE.levelUpCostBase * lv ** BALANCE.levelUpCostExponent;
  for (let lv = 1; lv <= 30; lv++) {
    if (lv < 30) expect(levelUpCost(lv)).toBe(Math.round(rawCost(lv)));
    for (const h of HEROES) {
      const base = BALANCE.rarityBase[h.rarity], grow = 1 + BALANCE.rarityGrowthPerLevel[h.rarity] * (lv - 1);
      expect(statsAt(h.id, lv)).toEqual({ atk: Math.round(base.atk * h.atkFactor * grow),
        hp: Math.round(base.hp * h.hpFactor * grow), def: Math.round(base.def * grow), speed: h.speed });
    }
  }
  expect(levelGrowthSteps(30)).toBe(29);
  expect(levelGrowthSteps(31)).toBe(29.25);
  expect(levelGrowthSteps(40)).toBe(31.5);
  expect(levelGrowthSteps(40.5)).toBe(31.5625);
  expect(levelGrowthSteps(50)).toBe(32.75);
  expect(levelUpCost(30)).toBe(Math.round(rawCost(30) * 2));
  expect(levelUpCost(40)).toBe(Math.round(rawCost(40) * 3));
  const p = makeCombatant('zhangfei', 45, 'player', 0), e = makeCombatant('zhangfei', 45, 'enemy', 0);
  expect({ atk: p.atk, def: p.def, hp: p.hp }).toEqual({ atk: e.atk, def: e.def, hp: e.hp });
});

it('quotes/purchases only the permitted levels, deduplicates team IDs and never lowers an existing hero', () => {
  const save = newSave(0);
  save.heroes.zhangfei.level = 30;
  save.heroes.zhaoyun.level = 28;
  save.coins = 1_000_000;
  expect(heroLevelStatus(save, 'zhangfei')).toMatchObject({ level: 30, cap: 30, nextLevel: null, cost: null });
  expect(raiseHeroLevels(save, ['zhangfei'], 31, 0)).toBeNull();
  save.clearedStages = clear(6);
  expect(heroLevelStatus(save, 'zhangfei')).toMatchObject({ cap: 40, nextLevel: 31, cost: levelUpCost(30) });
  expect(heroLevelQuote(save, ['zhangfei'], 41)).toBeNull();
  expect(heroLevelQuote(save, ['zhangfei'], 31.5)).toBeNull();
  const quote = heroLevelQuote(save, ['zhangfei', 'zhangfei', 'zhaoyun'], 33)!;
  expect(quote.cost).toBe(levelUpCostTo(30, 33) + levelUpCostTo(28, 33));
  const result = raiseHeroLevels(save, ['zhangfei','zhangfei','zhaoyun'], 33, 0)!;
  expect(result.save.coins).toBe(save.coins - quote.cost);
  expect(result.save.heroes.zhangfei.level).toBe(33);
  expect(result.save.daily.levelups).toBe(8);
  expect(save.heroes.zhangfei.level).toBe(30);
  expect(raiseHeroLevels(result.save, ['zhangfei'], 30, 0)).toBeNull();
  expect(raiseHeroLevels({ ...save, coins: quote.cost - 1 }, ['zhangfei','zhaoyun'], 33, 0)).toBeNull();
});

it('training manuals and lossless reassignment obey the same cap; Lv.30 achievement remains earned', () => {
  const save = newSave(0);
  save.coins = 1_000_000;
  save.dungeons.trainingCredits = 10;
  save.heroes.zhangfei.level = 30;
  expect(trainDungeonHero(save, 'zhangfei', 1, 0)).toBeNull();
  save.clearedStages = clear(6);
  const upgraded = trainDungeonHero(save, 'zhangfei', 1, 0)!;
  expect(upgraded.heroes.zhangfei.level).toBe(31);
  expect(upgraded.coins).toBe(save.coins - levelUpCost(30) + 1);
  expect(achievementProgress(upgraded).find(x => x.id === 'maxHeroes-1')?.claimable).toBe(true);
  upgraded.heroes.zhangfei.level = 40;
  expect(trainDungeonHero(upgraded, 'zhangfei', 1, 0)).toBeNull();
  const swapped = reassignHero(upgraded, 'zhangfei', 'zhaoyun')!;
  expect(swapped.save.heroes.zhaoyun.level).toBe(40);
  expect(swapped.save.coins).toBe(upgraded.coins);
});

it('v32 keeps levels, coins and existing achievements; v33 round-trips legitimate Lv.50 without clamping', () => {
  const old = newSave(0);
  old.version = 32;
  old.heroes.zhangfei.level = 30;
  old.coins = 123;
  old.achievements.claimed = ['maxHeroes-1'];
  const next = migrateSave(old);
  expect(next).toMatchObject({ version: 33, coins: 123, heroes: { zhangfei: { level: 30 } }, achievements: { claimed: ['maxHeroes-1'] } });
  next.clearedStages = clear(6);
  next.heroes.zhangfei.level = 50;
  next.heroes.zhangfei.awakening = 2;
  expect(importSaveCode(exportSaveCode(next)).heroes.zhangfei.level).toBe(50);
  expect(heroLevelStatus(next, 'zhangfei')?.nextLevel).toBeNull();
  expect(() => migrateSave({ ...next, clearedStages: [] })).toThrow(/等级无效或未解锁/);
  expect(() => migrateSave({ ...next, version: 34 })).toThrow(/高于游戏版本/);
});

it('keeps the existing final two stage growth calibrations exact on the new common curve', () => {
  for (const [id, old] of [['6-6', 30.05], ['6-8', 30.55]] as const) {
    const stage = STAGES.find(s => s.id === id)!;
    expect(levelGrowthSteps(stage.enemyGrowthLevel!)).toBeCloseTo(old - 1, 10);
    for (const h of HEROES) {
      const base = BALANCE.rarityBase[h.rarity], grow = 1 + BALANCE.rarityGrowthPerLevel[h.rarity] * (old - 1);
      const stats = statsAt(h.id, stage.enemyGrowthLevel!);
      expect(stats).toEqual({ atk: Math.round(base.atk * h.atkFactor * grow), hp: Math.round(base.hp * h.hpFactor * grow),
        def: Math.round(base.def * grow), speed: h.speed });
    }
  }
});

it('unlock 50 via the same Lv.40/B2 package, then swapping it keeps the account gate', () => {
  const save = newSave(0);
  save.clearedStages = clear(6);
  save.heroes.zhangfei.level = 39;
  save.heroes.zhangfei.awakening = 2;
  save.coins = levelUpCost(39) + levelUpCost(40);
  const first = raiseHeroLevels(save, ['zhangfei'], 40, 0)!;
  expect(first.quote.cap).toBe(40);
  expect(heroLevelCap(first.save)).toBe(50);
  const higher = raiseHeroLevels(first.save, ['zhangfei'], 41, 0)!;
  const swapped = reassignHero(higher.save, 'zhangfei', 'zhaoyun')!;
  expect(heroLevelCap(swapped.save)).toBe(50);
  expect(swapped.save.heroes.zhaoyun.level).toBe(41);
  expect(swapped.save.heroes.zhaoyun.awakening).toBe(2);
});
