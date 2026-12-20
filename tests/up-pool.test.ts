import { expect, it } from 'vitest';
import { pull } from '../src/core/gacha';
import { gachaHistory } from '../src/core/gacha-history';
import { mulberry32 } from '../src/core/rng';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { currentUpPool, DAY_MS, UP_POOL, WEEK_MS } from '../src/core/up-pool';

const monday = Date.parse(UP_POOL.anchorMonday);
const ids = (at: number) => currentUpPool(at).featured.map((hero) => hero.id);

it('周一日本/韩国时间零点换池，不依赖存档或设备当地日期，周期覆盖现有 12 名 SSR', () => {
  expect(ids(monday)).toEqual(UP_POOL.rotation[0]);
  expect(ids(monday - 1)).toEqual(UP_POOL.rotation.at(-1));
  expect(ids(monday + WEEK_MS - 1)).toEqual(ids(monday));
  expect(currentUpPool(monday + DAY_MS * 6).daysRemaining).toBe(1);
  expect(currentUpPool(monday + WEEK_MS).daysRemaining).toBe(7);
  expect(currentUpPool(monday).endsAt).toBe(monday + WEEK_MS);
  expect(ids(monday + WEEK_MS)).not.toEqual(ids(monday));
  expect(ids(monday + WEEK_MS * UP_POOL.rotation.length)).toEqual(ids(monday));
  expect(new Set(UP_POOL.rotation.flat()).size).toBe(12);
});

it('固定种子 SSR 样本按配置命中 UP，两人均分，明示的是条件概率', () => {
  const save = newSave(monday);
  const rng = mulberry32(9049);
  const up = currentUpPool(monday);
  const counts = new Map<string, number>();
  let hits = 0;
  const featuredIds = ids(monday);
  for (let i = 0; i < 10_000; i++) {
    save.gacha.sinceSSR = 49;
    const [entry] = pull(save, 1, rng, monday);
    expect(entry.hero.rarity).toBe('SSR');
    expect(entry.isUpHit).toBe(featuredIds.includes(entry.hero.id));
    if (entry.isUpHit) hits++;
    counts.set(entry.hero.id, (counts.get(entry.hero.id) ?? 0) + 1);
  }
  expect(hits / 10_000).toBeGreaterThan(UP_POOL.featuredSsrShare - 0.02);
  expect(hits / 10_000).toBeLessThan(UP_POOL.featuredSsrShare + 0.02);
  for (const hero of up.featured) {
    const difference = (counts.get(hero.id) ?? 0) / 10_000 - UP_POOL.featuredSsrShare / 2;
    expect(Math.abs(difference)).toBeLessThan(0.01);
  }
  expect(up.featuredSsrShare).toBe(UP_POOL.featuredSsrShare);
  expect(up.perFeaturedGivenSsr).toBe(UP_POOL.featuredSsrShare / 2);
  expect(up.baseSsrRate).toBe(0.03);
  expect(up.baseFeaturedRate).toBe(0.03 * UP_POOL.featuredSsrShare);
});

it('跨周保留 SSR 和 SR 保底，非 UP SSR 不是下一抽 UP 保证', () => {
  const save = newSave(monday);
  save.gacha.sinceSSR = 48;
  save.gacha.sinceSR = 8;
  expect(pull(save, 1, () => 0.99, monday - 1)[0].hero.rarity).toBe('R');
  expect(save.gacha.sinceSSR).toBe(49);
  const [cross] = pull(save, 1, () => 0.99, monday);
  expect(cross).toMatchObject({ hero: { rarity: 'SSR' }, viaPity: true, isUpHit: false });
  expect(save.gacha).toEqual({ sinceSSR: 0, sinceSR: 0, totalPulls: 2 });
  save.gacha.sinceSR = 8;
  pull(save, 1, () => 0.99, monday + WEEK_MS - 1);
  expect(pull(save, 1, () => 0.99, monday + WEEK_MS)[0]).toMatchObject({ hero: { rarity: 'SR' }, viaPity: true });
});

it('v14 不补造记录，保留原保底、章节星级；多抽后裁成 100 条且存读档不重算旧 UP', () => {
  const old = newSave(monday - 1);
  old.gacha = { sinceSSR: 28, sinceSR: 7, totalPulls: 130 };
  old.clearedStages = ['1-1'];
  old.stageStars = { best: { '1-1': 3 }, claimedChests: [] };
  const save = migrateSave({ ...old, version: 14, gachaHistory: undefined });
  expect(save.version).toBe(25);
  expect(save.gacha).toEqual(old.gacha);
  expect(save.stageStars).toEqual(old.stageStars);
  expect(gachaHistory(save)).toEqual([]);
  pull(save, 10, mulberry32(16), monday - 1);
  pull(save, 95, mulberry32(17), monday);
  save.gacha.sinceSSR = 49;
  const [featured] = pull(save, 1, () => 10.25 / 12, monday - 1);
  const history = gachaHistory(save);
  expect(history).toHaveLength(UP_POOL.historyLimit);
  expect(history[0]).toEqual({ at: monday - 1, heroId: featured.hero.id, rarity: 'SSR', isUpHit: true });
  expect(ids(monday)).not.toContain(featured.hero.id);
  expect(history.filter((row) => row.at === monday - 1)).toHaveLength(5);
  expect(gachaHistory(importSaveCode(exportSaveCode(save)))).toEqual(history);
  history[0].isUpHit = false;
  expect(gachaHistory(save)[0].isUpHit).toBe(true);
});

it('同种子在不同周的稀有度和保底轨迹完全相同', () => {
  const a = newSave(monday);
  const b = newSave(monday);
  const first = pull(a, 500, mulberry32(90), monday);
  const next = pull(b, 500, mulberry32(90), monday + WEEK_MS);
  expect(first.map(({ hero, viaPity }) => [hero.rarity, viaPity]))
    .toEqual(next.map(({ hero, viaPity }) => [hero.rarity, viaPity]));
  expect(a.gacha).toEqual(b.gacha);
  a.gacha.sinceSSR = b.gacha.sinceSSR = 49;
  const redirectedRoll = () => 1.01 / 12;
  expect(pull(a, 1, redirectedRoll, monday)[0]).toMatchObject({ hero: { id: 'guanyu' }, isUpHit: true });
  expect(pull(b, 1, redirectedRoll, monday + WEEK_MS)[0]).toMatchObject({ hero: { id: 'caocao' }, isUpHit: true });
});
