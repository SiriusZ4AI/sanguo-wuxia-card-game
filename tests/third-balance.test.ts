import { expect, it } from 'vitest';
import idle from '../config/idle.json';
import tower from '../config/tower.json';
import { HERO_BY_ID, STAGES } from '../src/core/data';

it('12 小时挂机在每个已解锁阶梯相当于 3–5 次普通关扫荡', () => {
  expect(idle.tiers[0].perHour).toEqual({ coins: 0, ingots: 0, shards: 0 });
  for (const tier of idle.tiers.slice(1)) {
    const ref = STAGES.find((stage) => stage.id === tier.referenceStageId)!;
    expect(ref.chapter).toBe(tier.minClearedChapter);
    for (const key of ['coins', 'ingots'] as const) {
      const equivalent = tier.perHour[key] * idle.maxOfflineHours / ref.rewards[key];
      expect(equivalent).toBeGreaterThanOrEqual(idle.targetSweepEquivalent.min);
      expect(equivalent).toBeLessThanOrEqual(idle.targetSweepEquivalent.max);
    }
  }
});

it('试炼塔逐层推进，首通奖有效，每十层有 BOSS', () => {
  expect(tower.floors.map((f) => f.floor)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
  expect(tower.floors.filter((f) => f.boss).map((f) => f.floor)).toEqual([10, 20, 30]);
  for (const f of tower.floors) {
    expect(f.enemies.every((id) => HERO_BY_ID.has(id))).toBe(true);
    expect(new Set(f.enemies).size).toBe(f.enemies.length);
    expect(f.firstClear.coins).toBeGreaterThan(0);
    expect(f.firstClear.ingots).toBeGreaterThan(0);
  }
});

it('三章各两精英关，高于同章末关并提供额外强化铜钱', () => {
  expect(tower.eliteStages.filter(e=>e.chapter<=3)).toHaveLength(6);
  for (const chapter of [1, 2, 3]) {
    const last = STAGES.filter((stage) => stage.chapter === chapter).at(-1)!;
    const elites = tower.eliteStages.filter((stage) => stage.chapter === chapter);
    expect(elites).toHaveLength(2);
    for (const e of elites) {
      expect(e.enemies.every((id) => HERO_BY_ID.has(id))).toBe(true);
      expect(e.enemyLevel).toBeGreaterThan(last.enemyLevel);
      expect(e.rewards.coins).toBeGreaterThan(last.rewards.coins);
    }
  }
});
