import { expect, it } from 'vitest';
import { awaken, MAX_AWAKENING, nextAwakeningCost } from '../src/core/awakening';
import { BALANCE, HEROES } from '../src/core/data';
import { shardRecycleStatus } from '../src/core/exchange';
import { statsAt } from '../src/core/progression';
import { exportSaveCode, importSaveCode, newSave } from '../src/core/save';
import { MAX_STAR, nextStarCost } from '../src/core/stars';

it('各档一级不变，之后高稀有成长更快，老档属性不低于旧版', () => {
  const rates = BALANCE.rarityGrowthPerLevel;
  expect(rates.R).toBe(0.11);
  expect(rates.SR).toBeGreaterThan(rates.R);
  expect(rates.SSR).toBeGreaterThan(rates.SR);
  for (const h of HEROES) {
    const base = BALANCE.rarityBase[h.rarity];
    for (const level of [1, 5, 15, BALANCE.maxLevel]) {
      const current = statsAt(h.id, level);
      if (level === 1) {
        expect(current).toEqual({ atk: Math.round(base.atk * h.atkFactor), hp: Math.round(base.hp * h.hpFactor), def: base.def, speed: h.speed });
      }
      const legacy = 1 + 0.11 * (level - 1);
      expect(current.atk).toBeGreaterThanOrEqual(Math.round(base.atk * h.atkFactor * legacy));
      expect(current.hp).toBeGreaterThanOrEqual(Math.round(base.hp * h.hpFactor * legacy));
      expect(current.def).toBeGreaterThanOrEqual(Math.round(base.def * legacy));
      expect(current.speed).toBe(h.speed);
    }
  }
});

it('突破新价准确扣款，差一碎片不扣；升星开销不随突破变化', () => {
  const costs = [{ shards: 8, coins: 2250 }, { shards: 15, coins: 4500 }, { shards: 26, coins: 7500 },
    { shards: 40, coins: 12000 }, { shards: 61, coins: 18750 }];
  let hero = { id: 'zhangfei', level: 15, star: 0, awakening: 0, shards: 150 };
  let coins = 45000;
  for (const cost of costs) {
    expect(nextAwakeningCost(hero)).toEqual(cost);
    expect(nextStarCost(hero)).toBe(10);
    expect(awaken({ ...hero, shards: cost.shards - 1 }, coins)).toEqual({ ok: false, reason: 'insufficient_shards' });
    expect(awaken(hero, cost.coins - 1)).toEqual({ ok: false, reason: 'insufficient_coins' });
    const result = awaken(hero, coins);
    expect(result.ok).toBe(true);
    if (!result.ok) throw Error(result.reason);
    expect(result.spent).toEqual(cost);
    expect(result.hero.shards).toBe(hero.shards - cost.shards);
    coins = result.coins;
    hero = { ...hero, ...result.hero };
  }
  expect([hero.awakening, hero.shards, coins]).toEqual([MAX_AWAKENING, 0, 0]);
});

it('旧 v32 保留突破和碎片，满星回收按未完成阶保留新价，不追扣已完成费用', () => {
  const save = newSave(0);
  save.coins = 17;
  Object.assign(save.heroes.zhangfei, { level: 22, star: MAX_STAR, awakening: 2, shards: 130 });
  const restored = importSaveCode(exportSaveCode(save));
  expect(restored).toMatchObject({ version: 33, coins: 17, heroes: { zhangfei: {
    level: 22, star: MAX_STAR, awakening: 2, shards: 130,
  } } });
  expect(shardRecycleStatus(restored, 'zhangfei')).toMatchObject({ maxStar: true, reserved: 127, available: 3, cost: 5 });
});
