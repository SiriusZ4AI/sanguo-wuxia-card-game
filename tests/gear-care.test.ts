import { expect, it } from 'vitest';
import { addToBag, dismantle, dismantleLow, enhanceAll, enhanceCostFor, equipBest, filterBag, rollPiece, setGearLock } from '../src/core/equipment';
import { awardStageLoot } from '../src/core/loot';
import { actionRng } from '../src/core/rng';
import { migrateSave as migrate, newSave } from '../src/core/save';

it('一键强化优先集中成武器二级，铜钱只扣两次预览价', () => {
  const s = newSave(0), h = Object.values(s.heroes)[0], w = h.equip!.weapon;
  const budget = enhanceCostFor(w)! + enhanceCostFor({ ...w, level: w.level + 1 })!;
  s.coins = budget;
  const summary = enhanceAll(s, h.id, () => .99);
  expect(summary).toMatchObject({ times: 2, cost: budget });
  expect(w.level).toBe(2);
  expect(h.equip!.boots.level).toBe(0);
  expect(s.coins).toBe(0);
});

it('锁装全流程保留，过滤查询不篡改原件，解锁前不可自动换装或拆除', () => {
  const s = newSave(0), h = Object.values(s.heroes)[0];
  const create = (quality: 'green' | 'red') => addToBag(s, rollPiece(() => .1, quality, 'weapon'));
  const locked = create('green'), upgrade = create('red');
  setGearLock(s, { uid: locked.uid }, true);
  setGearLock(s, { heroId: h.id, slot: 'weapon' }, true);
  expect(filterBag(s, { slot: 'weapon', quality: 'green', locked: true }).map((x) => x.uid)).toEqual([locked.uid]);
  expect(dismantleLow(s)).toEqual({ count: 0, coins: 0 });
  expect(dismantle(s, locked.uid)).toBe(0);
  expect(equipBest(s, h.id)).toBe(0);
  const migrated = migrate(JSON.parse(JSON.stringify(s)));
  expect(migrated.heroes[h.id].equip!.weapon.locked).toBe(true);
  expect(filterBag(migrated, { locked: true }).map((x) => x.uid)).toEqual([locked.uid]);
  setGearLock(migrated, { heroId: h.id, slot: 'weapon' }, false);
  expect(equipBest(migrated, h.id)).toBe(1);
  expect(filterBag(migrated).some((x) => x.uid === upgrade.uid)).toBe(false);
  const v12 = { ...newSave(0), version: 12 };
  v12.formationPresets[1] = [h.id, null, null, null, null];
  const old = migrate(v12);
  expect(old.version).toBe(21);
  expect(old.formationPresets).toEqual(v12.formationPresets);
  expect(filterBag(old, { locked: true })).toEqual([]);
});

it('同一主线种子生成相同装备和神兵碎片；不同战斗读数不扰动掉落流', () => {
  const a = newSave(0), b = newSave(0);
  const bRng = actionRng(786, 'battle');
  for (let i = 0; i < 80; i++) bRng();
  for (let i = 0; i < 25; i++) {
    const seed = 786 + i;
    expect(awardStageLoot(a, 6, i === 0, actionRng(seed, 'loot')))
      .toEqual(awardStageLoot(b, 6, i === 0, actionRng(seed, 'loot')));
  }
  expect(a.equipment).toEqual(b.equipment);
  expect(a.artifactShards).toEqual(b.artifactShards);
});
