import { expect, it } from 'vitest';
import { HEROES } from '../src/core/data';
import { claimFreeRecruit, FREE_RECRUIT, freeRecruitStatus } from '../src/core/free-recruit';
import { mainPityStatus, recruit } from '../src/core/gacha';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';

const day = (n: number, hour = 12) => +new Date(2026, 11, n, hour);
const starter = () => {
  const s = newSave(day(21));
  s.clearedStages.push(FREE_RECRUIT.unlockStage);
  return s;
};
function rolls(rarity: number, unit: number) {
  const values = [rarity, unit];
  return () => values.shift() ?? 0.99;
}

it('首章后才能领；本地午夜刷新一次，不累积，时间回拨与导入都不能重领', () => {
  const save = newSave(day(21));
  expect(freeRecruitStatus(save, day(21)).reason).toBe('locked');
  expect(claimFreeRecruit(save, () => { throw Error('锁定时不抽'); }, day(21))).toEqual({ ok: false, reason: 'locked' });
  save.clearedStages.push(FREE_RECRUIT.unlockStage);
  expect(claimFreeRecruit(save, rolls(0.5, 0), day(21, 23)).ok).toBe(true);
  const restored = importSaveCode(exportSaveCode(save));
  expect(restored.freeRecruitDate).toBe('2026-12-21');
  expect(freeRecruitStatus(restored, day(21, 23)).reason).toBe('claimed');
  expect(freeRecruitStatus(restored, day(20)).reason).toBe('clock');
  expect(freeRecruitStatus(restored, day(23, 0)).available).toBe(true);
  expect(claimFreeRecruit(restored, rolls(0, 0), day(23, 0)).ok).toBe(true);
  expect(freeRecruitStatus(restored, day(23, 1)).reason).toBe('claimed');
  expect(freeRecruitStatus(restored, NaN).reason).toBe('invalid_date');
});

it('固定配置只出 R/SR 与本将碎片，免费结果不触动主池/日常/钱包', () => {
  const save = starter();
  save.gacha = { totalPulls: 90, sinceSSR: 49, sinceSR: 9 };
  const { heroes: _, freeRecruitDate: __, ...other } = structuredClone(save);
  const versions = [rolls(0, 0), rolls(0.85, 0), rolls(0.99, 0)];
  const results = versions.map((rng, i) => claimFreeRecruit(save, rng, day(21+i)));
  const draws = results.map(r => {
    if (!r.ok) throw Error(r.reason);
    expect(['R', 'SR']).toContain(r.result.hero.rarity);
    return r.result;
  });
  expect(draws[0]).toMatchObject({ kind: 'shards', isNew: false, shardsGained: 1 });
  expect(draws[1]).toMatchObject({ kind: 'hero', hero: { rarity: 'R' } });
  expect(draws[2]).toMatchObject({ kind: 'hero', hero: { rarity: 'SR' } });
  const { heroes: ___, freeRecruitDate: ____, ...after } = save;
  expect(after).toEqual(other);
  expect(mainPityStatus(save)).toEqual({ ssr: { limit: 50, remaining: 1 }, srOrHigher: { limit: 10, remaining: 1 } });
  const paid = recruit(save, 1, () => 0, day(23));
  expect(paid.ok).toBe(true);
  if (paid.ok) expect(paid.pulls[0]).toMatchObject({ hero: { rarity: 'SSR' }, viaPity: true });
  expect(mainPityStatus(save)).toEqual({ ssr: { limit: 50, remaining: 50 }, srOrHigher: { limit: 10, remaining: 10 } });
});

it('重复免费卡只给低档碎片；无低阶武将时，碎片档给一张 R 启动收藏', () => {
  const save = starter();
  save.heroes = Object.fromEntries(HEROES.filter(h => h.rarity !== 'SSR').map(h => [h.id, { id: h.id, level: 1, shards: 0 }]));
  expect(claimFreeRecruit(save, rolls(0.9, 0), day(21))).toMatchObject({ ok: true, result: { isNew: false, shardsGained: 1 } });
  expect(claimFreeRecruit(save, rolls(0.999, 0), day(22))).toMatchObject({ ok: true, result: { isNew: false, shardsGained: 2 } });
  const ssr = HEROES.find(h => h.rarity === 'SSR')!;
  save.heroes = { [ssr.id]: { id: ssr.id, level: 1, shards: 0 } };
  expect(claimFreeRecruit(save, rolls(0, 0), day(23))).toMatchObject({ ok: true, result: { kind: 'hero', hero: { rarity: 'R' }, isNew: true } });
});

it('旧档默认未领取、保底不重置；损坏日期不静默发额外次数', () => {
  const save = starter();
  const before = { ...save, freeRecruitDate: undefined, gacha: { sinceSSR: 17, sinceSR: 6, totalPulls: 33 } };
  const restored = migrateSave(before);
  expect(restored.freeRecruitDate).toBe('');
  expect(mainPityStatus(restored)).toMatchObject({ ssr: { remaining: 33 }, srOrHigher: { remaining: 4 } });
  expect(() => migrateSave({ ...save, freeRecruitDate: '2026-02-31' })).toThrow('免费招募日期无效');
});
