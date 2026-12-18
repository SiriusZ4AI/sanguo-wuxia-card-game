import { expect, it } from 'vitest';
import arena from '../config/arena.json';
import event from '../config/event.json';
import { DAILY, HERO_BY_ID } from '../src/core/data';

it('离线竞技场含四档 12 支不同且有效的阵容', () => {
  const ids = new Set<string>();
  expect(arena.tiers[0].minPower).toBe(0);
  expect(arena.tiers).toHaveLength(4);
  for (const tier of arena.tiers) {
    expect(tier.opponents).toHaveLength(3);
    for (const o of tier.opponents) {
      expect(ids.has(o.id)).toBe(false);
      ids.add(o.id);
      expect(new Set(o.formation.map((m) => m.heroId)).size).toBe(o.formation.length);
      for (const m of o.formation) expect(HERO_BY_ID.has(m.heroId)).toBe(true);
    }
  }
  expect(ids.size).toBe(12);
});

it('七日活动只发出可兑换次数内的令牌，并给出日常 1.5 倍预算', () => {
  const e = event.templates[0];
  expect(e.durationDays).toBe(7);
  expect(e.stages).toHaveLength(5);
  expect(e.stages.every((s) => s.enemies.every((id) => HERO_BY_ID.has(id)))).toBe(true);
  const source = [...e.stages.map((s) => s.firstClear), ...e.tasks.map((t) => t.reward)];
  expect(source.reduce((sum, r) => sum + r.tokens, 0)).toBe(e.shop.reduce((sum, p) => sum + p.tokenCost * p.limit, 0));
  for (const key of ['ingots', 'coins'] as const) {
    const sum = (list: { ingots?: number; coins?: number }[]) => list.reduce((total, r) => total + (r[key] ?? 0), 0);
    const daily = 7 * sum(DAILY.dailyTasks.map((t) => t.reward)) + sum(DAILY.signInRewards);
    const total = sum(source) + e.shop.reduce((s, p) => s + p.limit * (p.reward[key] ?? 0), 0);
    expect(total / daily).toBe(1.5);
  }
});
