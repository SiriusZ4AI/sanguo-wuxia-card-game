import { expect, it } from 'vitest';
import { applyReward } from '../src/core/daily';
import { exchangeCurrency, recycleFullStarShards, shardRecycleStatus } from '../src/core/exchange';
import { buyMysteryShop, mysteryShopStatus } from '../src/core/mystery-shop';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { buyOffer, claimVipDaily, topUp } from '../src/core/shop';
import { buyStamina, grantStamina, refreshStamina, spendStamina, staminaPurchaseStatus, staminaStatus } from '../src/core/stamina';

const time = +new Date(2026, 11, 20, 12);
const minute = 60_000;
const day = 24 * 60 * minute;

it('自然恢复只到 120，不产储备；奖励补齐后进入储备；先扣活力，不够才扣储备', () => {
  const save = newSave(time);
  expect(spendStamina(save, 15, time)).toBe(true);
  expect(grantStamina(save, 20, time + 10 * minute)).toEqual({ activeAdded: 13, reserveAdded: 7 });
  expect(staminaStatus(save, time + day)).toMatchObject({ active: 120, reserve: 7, total: 127, nextRegenAt: null });
  expect(spendStamina(save, 122, time + day)).toBe(true);
  expect(staminaStatus(save, time + day)).toMatchObject({ active: 0, reserve: 5, total: 5 });
  const before = structuredClone(save);
  expect(spendStamina(save, 6, time + day)).toBe(false);
  expect(save).toEqual(before);
  expect(refreshStamina(save, time + 2 * day)).toBe(120);
  expect(save.staminaReserve).toBe(5);
});

it('钟回拨不提前恢复，成功购买按原限次，储备满时未扣款、未记次数', () => {
  const save = newSave(time);
  save.ingots = 999;
  expect(buyStamina(save, time, 8)).toBeNull();
  expect(save.staminaReserve).toBe(60);
  expect(buyStamina(save, time - day, 8)).not.toBeNull();
  applyReward(save, { stamina: 300 }, time);
  expect(staminaPurchaseStatus(save, time, 8)).toMatchObject({ reason: 'reserve_limit', used: 1 });
  const before = structuredClone(save);
  expect(buyStamina(save, time, 8)).not.toBeNull();
  expect(save).toEqual(before);
  expect(spendStamina(save, 60, time)).toBe(true);
  expect(buyStamina(save, time, 8)).toBeNull();
  expect(save.staminaReserve).toBe(360);
  expect(spendStamina(save, 6, time - minute)).toBe(true);
  expect(refreshStamina(save, time + 4 * minute)).toBe(114);
});

it('VIP 和每日体力包到账，即使储备超过购买线也不截断；导入和回拨不会重领 VIP', () => {
  const save = newSave(time);
  grantStamina(save, 360, time);
  topUp(save, 12888);
  expect(claimVipDaily(save, time)).toBe(200);
  expect(buyOffer(save, 'daily_stamina', time)).toHaveProperty('paid');
  const restored = importSaveCode(exportSaveCode(save));
  expect(restored.staminaReserve).toBe(680);
  expect(claimVipDaily(restored, time)).toBeNull();
  expect(claimVipDaily(restored, time - day)).toBeNull();
  expect(claimVipDaily(restored, time + day)).toBe(200);
});

it('神秘商店按同一购买线，拒绝不扣钱不记限购，留够空间后只能买一次', () => {
  const save = newSave(time);
  save.ingots = 5000;
  save.coins = 50000;
  save.clearedStages = Array.from({ length: 8 }, (_, i) => `1-${i + 1}`);
  const when = Array.from({ length: 20 }, (_, i) => time + i * day)
    .find(t => mysteryShopStatus(save, t).slots.some(slot => slot.item === 'stamina'))!;
  expect(when).toBeDefined();
  grantStamina(save, 360, when);
  const rack = mysteryShopStatus(save, when);
  const slot = rack.slots.find(s => s.item === 'stamina')!;
  expect(slot).toMatchObject({ affordable: true, canBuy: false, reserveBlocked: true });
  const original = structuredClone(save);
  expect(buyMysteryShop(save, rack.date, slot.slotId, slot.id, when)).toBeNull();
  expect(save).toEqual(original);
  expect(spendStamina(save, 12, when)).toBe(true);
  expect(buyMysteryShop(save, rack.date, slot.slotId, slot.id, when)).toMatchObject({ stamina: { activeAdded: 12, reserveAdded: 0 } });
  const restored = importSaveCode(exportSaveCode(save));
  expect(buyMysteryShop(restored, rack.date, slot.slotId, slot.id, when)).toBeNull();
  expect(restored.ingots).toBe(original.ingots - slot.price);
});

it('v18 超 120 的旧体力原样进储备，迁移、反复导出导入不截断也不重复记账', () => {
  const older = newSave(time);
  const migrated = migrateSave({ ...older, version: 18, stamina: 650, staminaReserve: undefined });
  expect(migrated).toMatchObject({ version: 30, stamina: 120, staminaReserve: 530, staminaUpdatedAt: time });
  const restored = importSaveCode(exportSaveCode(importSaveCode(exportSaveCode(migrated))));
  expect(staminaStatus(restored, time + day)).toMatchObject({ total: 650, reserve: 530 });
});

it('满星只回收扣除全阶突破预留后的余量；原路与新入口共用账本，旧确认在导入后不能重放', () => {
  const save = newSave(time);
  const hero = save.heroes.zhaoyun;
  hero.star = 4;
  hero.shards = 1000;
  expect(shardRecycleStatus(save, hero.id).canRecycle).toBe(false);
  hero.star = 5;
  const status = shardRecycleStatus(save, hero.id);
  expect(status.reserved).toBeGreaterThan(0);
  expect(status.available).toBe(1000 - status.reserved);
  const first = recycleFullStarShards(save, hero.id, 2, status.available);
  expect(first).toMatchObject({ ok: true, spent: 10, received: 2 });
  if (!first.ok) throw Error('回收失败');
  const imported = importSaveCode(exportSaveCode(first.save));
  expect(recycleFullStarShards(imported, hero.id, 2, status.available)).toEqual({ ok: false, reason: 'stale' });
  expect(exchangeCurrency(imported, 'recycle-hero-shard', 1, hero.id)).toMatchObject({ ok: true, received: 1 });
  imported.heroes[hero.id].shards = status.reserved + 4;
  expect(exchangeCurrency(imported, 'recycle-hero-shard', 1, hero.id)).toMatchObject({ ok: false, reason: 'insufficient_balance' });
});
