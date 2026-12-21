import { expect, it } from 'vitest';
import { STAGES } from '../src/core/data';
import { buyMysteryShop, mysteryShopPriceFloor, mysteryShopStatus, visitMysteryShop } from '../src/core/mystery-shop';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';

const day = (d: number, h = 12) => +new Date(2026, 11, d, h);
const now = day(20);

function ready() {
  const save = newSave(day(19));
  for (const stage of STAGES.filter((row) => row.chapter === 1)) {
    save.clearedStages.push(stage.id);
    save.stageStars.best[stage.id] = 1;
  }
  save.coins = 100_000;
  save.ingots = 10_000;
  return save;
}

it('通完第一章才开店；同档当日同款同折扣，三格不重复、双币种必有', () => {
  const fresh = newSave(day(19));
  expect(mysteryShopStatus(fresh, now)).toMatchObject({ unlocked: false, slots: [], refreshRemaining: 0, hasRedDot: false });
  expect(visitMysteryShop(fresh, now)).toBe(false);
  const save = ready();
  const status = mysteryShopStatus(save, now);
  expect(status.unlocked).toBe(true);
  expect(save.mysteryShop).toBeNull();
  expect(visitMysteryShop(save, now)).toBe(true);
  expect(visitMysteryShop(save, now + 1000)).toBe(false);
  expect(mysteryShopStatus(save, now + 1000)).toEqual(status);
  expect(mysteryShopStatus(importSaveCode(exportSaveCode(save)), now)).toEqual(status);
  expect(new Set(status.slots.map((slot) => slot.id)).size).toBe(3);
  expect(new Set(status.slots.map((slot) => slot.currency))).toEqual(new Set(['coins', 'ingots']));
});

it('全年样本所有货品保守定价、没有重复格，可轮到不同日货架', () => {
  const save = ready();
  const expectedFloors: Record<string, number> = {
    'help-manuals': 3000, 'forge-material': 3600, 'recruit-ticket': 270, 'choice-shard': 240, 'artifact-shard': 180, 'stamina-pack': 10,
  };
  const seen = new Set<string>(), combinations = new Set<string>();
  for (let i = 0; i < 365; i++) {
    const shelf = mysteryShopStatus(save, day(20 + i));
    combinations.add(shelf.slots.map((slot) => slot.id).join(','));
    expect(new Set(shelf.slots.map((slot) => slot.id)).size).toBe(3);
    for (const slot of shelf.slots) {
      seen.add(slot.id);
      expect(mysteryShopPriceFloor(slot)).toBe(expectedFloors[slot.id]);
      expect(slot.price).toBeGreaterThanOrEqual(expectedFloors[slot.id]);
      expect(slot.price).toBeLessThanOrEqual(slot.listPrice);
      expect(slot.discountPct).toBeLessThanOrEqual(25);
    }
  }
  expect(seen.size).toBe(Object.keys(expectedFloors).length);
  expect(combinations.size).toBeGreaterThan(5);
});

it('原子扣对应币、发对应材料、同格防重复且失败不动存档', () => {
  const save = ready();
  const shelf = mysteryShopStatus(save, now);
  const slot = shelf.slots[0];
  expect(slot.currency).toBe('coins');
  const fake = { ...save, coins: slot.price - 1 };
  const copy = structuredClone(fake);
  expect(buyMysteryShop(fake, shelf.date, slot.slotId, slot.id, now)).toBeNull();
  expect(fake).toEqual(copy);
  const preQty = slot.item === 'artifactMaterials' ? save.expedition.materials : save.skillBooks;
  const before = save.coins;
  expect(buyMysteryShop(save, shelf.date, slot.slotId, 'fake-offer', now)).toBeNull();
  expect(buyMysteryShop(save, shelf.date, slot.slotId, slot.id, now)).toMatchObject({ currency: 'coins', price: slot.price, reward: slot.reward });
  expect(save.coins).toBe(before - slot.price);
  expect(slot.item === 'artifactMaterials' ? save.expedition.materials : save.skillBooks).toBe(preQty + slot.amount);
  expect(buyMysteryShop(save, shelf.date, slot.slotId, slot.id, now)).toBeNull();
  const restored = importSaveCode(exportSaveCode(save));
  expect(mysteryShopStatus(restored, now).slots[0]).toMatchObject({ bought: true, canBuy: false });
  expect(buyMysteryShop(restored, shelf.date, slot.slotId, slot.id, now)).toBeNull();
});

it('本地午夜换架，隔日旧按钮失效，观察新日后回拨不恢复旧货架', () => {
  const save = ready();
  const old = mysteryShopStatus(save, now);
  const slot = old.slots[1];
  expect(old.nextRefreshAt).toBe(day(21, 0));
  expect(buyMysteryShop(save, old.date, slot.slotId, slot.id, now)).not.toBeNull();
  const midnight = old.nextRefreshAt;
  expect(buyMysteryShop(save, old.date, slot.slotId, slot.id, midnight)).toBeNull();
  expect(visitMysteryShop(save, midnight)).toBe(true);
  expect(mysteryShopStatus(save, midnight).slots.every((item) => !item.bought)).toBe(true);
  expect(mysteryShopStatus(save, now)).toMatchObject({ clockBlocked: true, slots: [] });
  expect(buyMysteryShop(save, old.date, slot.slotId, slot.id, now)).toBeNull();
  expect(visitMysteryShop(save, now)).toBe(false);
});

it('v17 旧档不造商店购买记录，保留战令、预设和原钱包', () => {
  const old = ready();
  old.formationPresetNames = ['推图', '竞技', '讨伐'];
  old.battlePass = { season: 0, xp: 91, lastDate: '2026-12-21', lastPoints: 31, paidUnlocked: true, claimedFree: [1], claimedPaid: [] };
  const migrated = migrateSave({ ...old, version: 17, mysteryShop: undefined });
  expect(migrated.version).toBe(31);
  expect(migrated.mysteryShop).toBeNull();
  expect(migrated.battlePass).toEqual(old.battlePass);
  expect(migrated.formationPresetNames).toEqual(old.formationPresetNames);
  expect([migrated.ingots, migrated.coins]).toEqual([old.ingots, old.coins]);
});
