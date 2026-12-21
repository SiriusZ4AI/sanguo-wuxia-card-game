import { expect, it } from 'vitest';
import { BATTLE_PASS } from '../src/core/battle-pass-progress';
import { unlockPaidBattlePass } from '../src/core/battle-pass';
import { DAILY, GACHA, STAGES } from '../src/core/data';
import { EXCHANGE, exchangeCurrency } from '../src/core/exchange';
import { pull, recruit } from '../src/core/gacha';
import { buyMysteryShop, mysteryShopStatus } from '../src/core/mystery-shop';
import { mulberry32 } from '../src/core/rng';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { buyEquipBox, buyOffer, shopState, topUp } from '../src/core/shop';
import { claimSpending, SPENDING, spendingStatus } from '../src/core/spending';
import { buyStamina } from '../src/core/stamina';

const now = +new Date(2026, 11, 21, 12);

it('招募券优先且不计；十连券不足照原价记全额，单抽记实付', () => {
  const save = newSave(now);
  save.tickets = 2;
  expect(recruit(save, 1, mulberry32(4), now)).toMatchObject({ ok: true, ingotsPaid: 0, ticketsPaid: 1 });
  expect(save.spending.total).toBe(0);
  expect(recruit(save, 10, mulberry32(4), now)).toMatchObject({ ok: true, ingotsPaid: GACHA.tenCost, ticketsPaid: 0 });
  expect(save.tickets).toBe(1);
  save.tickets = 0;
  expect(recruit(save, 1, mulberry32(4), now)).toMatchObject({ ok: true, ingotsPaid: GACHA.singleCost, ticketsPaid: 0 });
  expect(save.spending.total).toBe(3000);
  expect(save.gacha.totalPulls).toBe(12);
});

it('失败招募和免费抽不计；随机异常不留下半次扣款、保底、武将或账本', () => {
  const save = newSave(now);
  save.ingots = 0;
  const before = structuredClone(save);
  expect(recruit(save, 10, mulberry32(4), now)).toEqual({ ok: false, reason: 'balance' });
  expect(recruit(save, 2, mulberry32(4), now)).toEqual({ ok: false, reason: 'invalid_count' });
  expect(save).toEqual(before);
  pull(save, 1, mulberry32(4), now);
  expect(save.spending.total).toBe(0);
  save.ingots = 3000;
  const financed = structuredClone(save);
  let i = 0;
  expect(() => recruit(save, 10, () => { if (++i > 3) throw new Error('test RNG'); return 0.9; }, now)).toThrow('test RNG');
  expect(save).toEqual(financed);
});

it('体力与元宝装备匣计入，余额不足或储备过高不扣不记', () => {
  const save = newSave(now);
  const wallet = save.ingots;
  expect(buyStamina(save, now)).toBeNull();
  expect(buyEquipBox(save, 'purple', mulberry32(6))).toHaveProperty('item');
  const paid = DAILY.stamina.buyWithIngots.cost + 600;
  expect(save.spending.total).toBe(paid);
  expect(save.ingots).toBe(wallet - paid);
  save.staminaReserve = 360;
  expect(buyStamina(save, now)).not.toBeNull();
  expect(buyEquipBox(save, 'red', mulberry32(6))).toHaveProperty('error');
  expect(save.spending.total).toBe(paid);
});

it('神秘商店按实际折后元宝记一次；铜钱、错商品、重复购买都不计', () => {
  const save = newSave(now - 1000);
  save.clearedStages = STAGES.filter(r => r.chapter === 1).map(r => r.id);
  const shelf = mysteryShopStatus(save, now);
  const coin = shelf.slots.find(x => x.currency === 'coins')!;
  const yuanbao = shelf.slots.find(x => x.currency === 'ingots')!;
  expect(buyMysteryShop(save, shelf.date, coin.slotId, coin.id, now)).not.toBeNull();
  expect(save.spending.total).toBe(0);
  expect(buyMysteryShop(save, shelf.date, yuanbao.slotId, 'invalid', now)).toBeNull();
  const before = save.ingots;
  expect(buyMysteryShop(save, shelf.date, yuanbao.slotId, yuanbao.id, now)).toMatchObject({ price: yuanbao.price });
  expect(save.spending.total).toBe(yuanbao.price);
  expect(save.ingots).toBe(before - yuanbao.price);
  expect(buyMysteryShop(save, shelf.date, yuanbao.slotId, yuanbao.id, now)).toBeNull();
  expect(save.spending.total).toBe(yuanbao.price);
});

it('模拟充值、VIP/礼包月卡、付费战令和双向兑换沿用原口径，不计元宝累消', () => {
  const save = newSave(now);
  expect(topUp(save, 30)).toMatchObject({ yuan: 30 });
  expect(buyOffer(save, 'monthly_card', now)).toHaveProperty('paid');
  expect(shopState(save).totalSpent).toBeGreaterThan(30);
  expect(unlockPaidBattlePass(save, 0, now)).toMatchObject({ priceFakeYuan: BATTLE_PASS.paidPriceFakeYuan });
  const bought = exchangeCurrency(save, 'buy-choice-shard');
  if (!bought.ok) throw new Error(bought.reason);
  const sold = exchangeCurrency(bought.save, 'sell-choice-shard');
  if (!sold.ok) throw new Error(sold.reason);
  expect(sold.save.ingots).toBeLessThan(save.ingots);
  expect(sold.save.spending.total).toBe(0);
  expect(save.spending.total).toBe(0);
});

it('旧档从零开账；领奖不可重复、无期限、一次返回可持久化的新存档', () => {
  const old = newSave(now);
  old.spending = { total: 9999, claimed: [6000] };
  const save = migrateSave({ ...old, version: 25 });
  expect(save).toMatchObject({ version: 32, spending: { total: 0, claimed: [] }, ingots: old.ingots, arena: old.arena });
  expect(spendingStatus(save)).toMatchObject({ total: 0, next: { amount: 6000, remaining: 6000 }, hasRedDot: false });
  expect(claimSpending(save, 6000)).toEqual({ ok: false, reason: 'not_reached' });
  expect(claimSpending(save, 5000)).toEqual({ ok: false, reason: 'invalid_tier' });
  save.ingots = 6000;
  for (const n of [10, 10, 1, 1]) expect(recruit(save, n, mulberry32(n), now)).toHaveProperty('ok', true);
  expect(spendingStatus(save)).toMatchObject({ total: 6000, next: { amount: 15000, remaining: 9000 }, hasRedDot: true });
  const out = claimSpending(save, 6000);
  if (!out.ok) throw new Error(out.reason);
  const loaded = importSaveCode(exportSaveCode(out.save));
  expect(loaded).toEqual(migrateSave(out.save));
  expect(loaded.spending).toEqual({ total: 6000, claimed: [6000] });
  expect(save.tickets).toBe(0);
  expect(loaded.tickets).toBe(1);
  expect(spendingStatus(loaded)).toMatchObject({ hasRedDot: false, claimableCount: 0 });
  expect(claimSpending(loaded, 6000)).toEqual({ ok: false, reason: 'claimed' });
  expect(claimSpending({ ...save, tickets: Number.MAX_SAFE_INTEGER }, 6000)).toEqual({ ok: false, reason: 'overflow' });
  expect(() => migrateSave({ ...loaded, spending: { total: 6000, claimed: [6000, 6000] } })).toThrow('累消存档');
});

it('每档与累计预算均低于支出；奖励没有元宝，碎片按直购价而非回售价估算', () => {
  const rate = (id: string) => EXCHANGE.routes.find(r => r.id === id)!.cost;
  let total = 0, last = 0;
  for (const { amount, reward } of SPENDING.tiers) {
    expect(Object.keys(reward).sort()).toEqual(['artifactShards', 'shardChoice', 'skillBooks', 'tickets']);
    const value = reward.tickets * GACHA.singleCost + reward.shardChoice * rate('buy-choice-shard')
      + reward.artifactShards * rate('buy-artifact-shard') + reward.skillBooks * GACHA.singleCost;
    expect(value / (amount - last)).toBeLessThanOrEqual(0.10);
    total += value;
    expect(total / amount).toBeLessThanOrEqual(0.10);
    last = amount;
  }
});
