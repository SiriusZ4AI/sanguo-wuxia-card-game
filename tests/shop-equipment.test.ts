import { describe, expect, it } from 'vitest';
import { migrateSave, newSave, exportSaveCode, importSaveCode } from '../src/core/save';
import { buyEquipBox, buyOffer, claimCumulative, claimVipDaily, cumulativeStatus, shopState, topUp, vipLevel, SHOP } from '../src/core/shop';
import {
  dismantleLow, enhanceAll, enhancePiece, equipBest, equipBonuses, grantEquipment,
  pieceBonus, pieceName, rollDrop, setStatus, starterEquip,
} from '../src/core/equipment';
import { mulberry32 } from '../src/core/rng';
import { statsAt } from '../src/core/progression';
import { playerFormation } from '../src/core/battle';

describe('任意金额充值', () => {
  it('预设档首充双倍、每档各一次，自定义金额按汇率到账', () => {
    const save = newSave(0);
    const before = save.ingots;
    const first = topUp(save, 6);
    expect(first).toMatchObject({ ingots: 120, doubled: true });
    const again = topUp(save, 6);
    expect(again).toMatchObject({ ingots: 60, doubled: false });
    const custom = topUp(save, 100);
    expect(custom).toMatchObject({ ingots: 1000, doubled: false });
    // 自定义金额撞上未用过的预设档位同样双倍
    expect(topUp(save, 68)).toMatchObject({ ingots: 1360, doubled: true });
    expect(save.ingots).toBe(before + 120 + 60 + 1000 + 1360);
    expect(shopState(save).totalSpent).toBe(6 + 6 + 100 + 68);
    expect(topUp(save, 0)).toBeTypeOf('string');
    expect(topUp(save, 6.5)).toBeTypeOf('string');
  });

  it('累充阶梯达档可领、只领一次，称号与头像框入账', () => {
    const save = newSave(0);
    topUp(save, 648);
    const ready = cumulativeStatus(save).filter((t) => t.reached && !t.claimed);
    expect(ready.map((t) => t.amount)).toEqual([68, 128, 328, 648]);
    const claimed = claimCumulative(save, 328, mulberry32(1));
    expect(claimed?.items).toHaveLength(1);
    expect(claimed?.items[0].quality).toBe('purple');
    expect(shopState(save).titles).toContain('初露锋芒');
    expect(claimCumulative(save, 328)).toBeNull();
    claimCumulative(save, 648, mulberry32(2));
    expect(shopState(save).frames).toContain('bronze');
    expect(claimCumulative(save, 6488)).toBeNull();
  });

  it('VIP 扩到 10 级，特权真实生效（折扣/每日体力）', () => {
    const save = newSave(0);
    expect(vipLevel(save).level).toBe(0);
    topUp(save, 12888);
    const vip = vipLevel(save);
    expect(vip.level).toBe(10);
    expect(vip.nextThreshold).toBeNull();
    expect(vip.perks.expeditionExtraEntries).toBeGreaterThan(0);
    expect(vip.perks.sweepBonusPct).toBeGreaterThan(0);
    const staminaBefore = save.stamina;
    expect(claimVipDaily(save, 0)).toBe(vip.perks.dailyExtraStamina);
    expect(save.stamina).toBe(staminaBefore);
    expect(save.staminaReserve).toBe(vip.perks.dailyExtraStamina);
    expect(claimVipDaily(save, 0)).toBeNull();
    const bought = buyOffer(save, 'daily_recruit', 0);
    expect(bought).toMatchObject({ paid: Math.round(12 * (1 - vip.perks.shopDiscountPct)) });
  });

  it('新礼包品类到账：体力/碎片/神兵材料/装备，限购保留', () => {
    const save = newSave(0);
    const stamina = save.stamina;
    buyOffer(save, 'daily_stamina', 0, mulberry32(3));
    expect(save.stamina).toBe(stamina);
    expect(save.staminaReserve).toBe(120);
    buyOffer(save, 'daily_shards', 0, mulberry32(3));
    expect(save.shardChoice).toBe(8);
    buyOffer(save, 'daily_artifact', 0, mulberry32(3));
    expect(save.expedition.materials).toBe(6);
    const equip = buyOffer(save, 'daily_equip', 0, mulberry32(3));
    expect('items' in equip && equip.items[0].quality).toBe('purple');
    expect(save.equipment.bag).toHaveLength(1);
    expect(buyOffer(save, 'daily_equip', 0)).toHaveProperty('error');
  });

  it('元宝装备匣扣元宝发装备', () => {
    const save = newSave(0);
    save.ingots = 10000;
    const result = buyEquipBox(save, 'orange', mulberry32(4));
    expect('item' in result && result.item.quality).toBe('orange');
    expect(save.ingots).toBe(10000 - SHOP.equipBoxes.find((b) => b.quality === 'orange')!.priceIngots);
    save.ingots = 0;
    expect(buyEquipBox(save, 'red')).toHaveProperty('error');
  });
});

describe('装备系统', () => {
  it('起始绿装四件套：有名字、套装激活、属性生效', () => {
    const equip = starterEquip('zhaoyun');
    expect(Object.keys(equip)).toHaveLength(4);
    expect(pieceName('weapon', equip.weapon).length).toBeGreaterThan(1);
    const sets = setStatus(equip);
    expect(sets).toHaveLength(1);
    expect(sets[0]).toMatchObject({ count: 4, active2: true, active4: true });
    const bonuses = equipBonuses(equip);
    expect(bonuses.atk).toBeGreaterThan(0);
    expect(bonuses.speed).toBeGreaterThan(0);
    const bare = statsAt('zhaoyun', 10);
    const geared = statsAt('zhaoyun', 10, undefined, equip);
    expect(geared.atk).toBeGreaterThan(bare.atk);
    expect(geared.speed).toBeGreaterThan(bare.speed);
  });

  it('品质决定基础加成与强化上限，红装名字带神字', () => {
    const green = { level: 0, quality: 'green' as const, setId: 'qingfeng', nameIdx: 0 };
    const red = { level: 0, quality: 'red' as const, setId: 'qingfeng', nameIdx: 0 };
    expect(pieceBonus('weapon', red)).toBeGreaterThan(pieceBonus('weapon', green));
    expect(pieceName('weapon', red)).toContain('神');
    const save = newSave(0);
    save.coins = 10_000_000;
    save.heroes.zhaoyun.equip = { weapon: { ...green, level: 10 } };
    expect(enhancePiece(save, 'zhaoyun', 'weapon', mulberry32(1)).reason).toBe('max_level');
  });

  it('强化暴击跳级（rng 命中大暴击时一次升 3 级）', () => {
    const save = newSave(0);
    save.coins = 100000;
    save.heroes.zhaoyun.equip = { weapon: { level: 0, quality: 'purple', setId: 'qingfeng', nameIdx: 0 } };
    const crit = enhancePiece(save, 'zhaoyun', 'weapon', () => 0);
    expect(crit).toMatchObject({ ok: true, fromLevel: 0, toLevel: 3, critLevels: 2 });
    const normal = enhancePiece(save, 'zhaoyun', 'weapon', () => 0.99);
    expect(normal).toMatchObject({ ok: true, toLevel: 4, critLevels: 0 });
  });

  it('掉落进背包、一键穿戴最强、一键强化、分解绿蓝', () => {
    const save = newSave(0);
    save.coins = 1_000_000;
    const rng = mulberry32(42);
    let drops = 0;
    for (let i = 0; i < 50; i++) if (rollDrop(save, rng, 'elite', 3)) drops++;
    expect(drops).toBe(50); // 精英关必掉
    grantEquipment(save, rng, 'red', 4);
    const before = statsAt('zhaoyun', save.heroes.zhaoyun.level, undefined, save.heroes.zhaoyun.equip);
    const changed = equipBest(save, 'zhaoyun');
    expect(changed).toBeGreaterThan(0);
    const after = statsAt('zhaoyun', save.heroes.zhaoyun.level, undefined, save.heroes.zhaoyun.equip);
    expect(after.atk + after.hp).toBeGreaterThan(before.atk + before.hp);
    const summary = enhanceAll(save, 'zhaoyun', mulberry32(7));
    expect(summary.times).toBeGreaterThan(0);
    expect(summary.levels).toBeGreaterThanOrEqual(summary.times);
    const dismantled = dismantleLow(save);
    expect(dismantled.count).toBeGreaterThan(0);
    expect(save.equipment.bag.every((i) => i.quality !== 'green' && i.quality !== 'blue')).toBe(true);
  });

  it('套装加成进战斗阵容', () => {
    const save = newSave(0);
    const team = playerFormation(save);
    const zhaoyun = team.find((c) => c.id === 'zhaoyun')!;
    const bare = statsAt('zhaoyun', 1);
    expect(zhaoyun.atk).toBeGreaterThan(bare.atk);
  });
});

describe('v5 -> v6 存档迁移', () => {
  it('旧强化等级映射品质保留等级，累计充值保留可回溯领累充', () => {
    const old = newSave(0) as unknown as Record<string, unknown>;
    old.version = 5;
    old.heroes = {
      zhaoyun: { id: 'zhaoyun', level: 20, shards: 5, star: 2, awakening: 1, equip: { weapon: 13, armor: 8, accessory: 4 } },
      zhangfei: { id: 'zhangfei', level: 18, shards: 0, star: 1, awakening: 0 },
    };
    old.shop = { totalSpent: 500, purchases: { 'first_topup@save': 1 }, monthlyCardUntil: 0, monthlyCardLastClaim: '', growthFundClaimed: [1] };
    delete old.tickets; delete old.shardChoice; delete old.equipment;
    const migrated = migrateSave(old);
    expect(migrated.version).toBe(23);
    expect(migrated.heroes.zhaoyun.equip?.weapon).toMatchObject({ level: 13, quality: 'red' });
    expect(migrated.heroes.zhaoyun.equip?.armor).toMatchObject({ level: 8, quality: 'orange' });
    expect(migrated.heroes.zhaoyun.equip?.accessory).toMatchObject({ level: 4, quality: 'purple' });
    expect(migrated.heroes.zhaoyun.equip?.boots).toMatchObject({ level: 0, quality: 'green' });
    // 没强化过的武将补绿装四件套
    expect(Object.keys(migrated.heroes.zhangfei.equip ?? {})).toHaveLength(4);
    expect(migrated.shop?.totalSpent).toBe(500);
    // 旧首充买过 -> ¥6 档双倍视为已用，其余档位双倍还在
    expect(topUp(migrated, 6)).toMatchObject({ doubled: false });
    expect(topUp(migrated, 30)).toMatchObject({ doubled: true });
    // 累计 500+ 可回溯领取已达档
    expect(cumulativeStatus(migrated).some((t) => t.reached && !t.claimed)).toBe(true);
    expect(migrated.tickets).toBe(0);
    expect(migrated.equipment.bag).toEqual([]);
    // 导出导入往返不丢
    expect(importSaveCode(exportSaveCode(migrated))).toEqual(migrated);
  });
});
