import { describe, expect, it } from 'vitest';
import { GACHA, STAGES } from '../src/core/data';
import { pull } from '../src/core/gacha';
import { enemyFormation, makeCombatant, runBattle } from '../src/core/battle';
import { mulberry32 } from '../src/core/rng';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { levelUpCostTo, powerOf } from '../src/core/progression';

describe('抽卡保底', () => {
  it('50 抽内必出 SSR', () => {
    const save = newSave();
    const results = pull(save, GACHA.ssrPity, mulberry32(42));
    expect(results.some((r) => r.hero.rarity === 'SSR')).toBe(true);
  });
  it('10 抽内必出 SR 以上', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const save = newSave();
      const results = pull(save, GACHA.srPity, mulberry32(seed));
      expect(results.some((r) => r.hero.rarity !== 'R')).toBe(true);
    }
  });
  it('重复武将转碎片', () => {
    const save = newSave();
    pull(save, 200, mulberry32(7));
    const totalShards = Object.values(save.heroes).reduce((s, h) => s + h.shards, 0);
    expect(totalShards).toBeGreaterThan(0);
  });
});

describe('战斗', () => {
  it('同种子结果可复现', () => {
    const mk = () => runBattle(
      [makeCombatant('guanyu', 10, 'player', 0), makeCombatant('zhugeliang', 10, 'player', 2)],
      enemyFormation(['lvbu', 'diaochan'], 10),
      mulberry32(123),
    );
    const a = mk(); const b = mk();
    expect(a.win).toBe(b.win);
    expect(a.events.map((e) => e.text)).toEqual(b.events.map((e) => e.text));
  });
  it('强队碾压弱队', () => {
    const player = ['guanyu', 'zhaoyun', 'zhugeliang', 'zhouyu', 'huatuo']
      .map((id, i) => makeCombatant(id, 30, 'player', i));
    const result = runBattle(player, enemyFormation(STAGES[0].enemies, STAGES[0].enemyLevel), mulberry32(1));
    expect(result.win).toBe(true);
  });
});

describe('存档', () => {
  it('导出/导入往返一致', () => {
    const save = newSave();
    save.ingots = 12345;
    const back = importSaveCode(exportSaveCode(save));
    expect(back.ingots).toBe(12345);
    expect(back.heroes.zhaoyun).toBeTruthy();
  });
  it('坏存档抛错而不是悄悄清档', () => {
    expect(() => migrateSave(null)).toThrow();
    expect(() => migrateSave({ version: 999 })).toThrow();
    expect(() => importSaveCode('nonsense')).toThrow();
  });
});

describe('养成', () => {
  it('升级涨战力、花费递增', () => {
    expect(powerOf({ id: 'guanyu', level: 10, shards: 0 })).toBeGreaterThan(powerOf({ id: 'guanyu', level: 1, shards: 0 }));
    expect(levelUpCostTo(1, 11)).toBeGreaterThan(levelUpCostTo(1, 2));
  });
});

import { buyStamina, claimTask, recordDaily, refreshStamina, signIn, spendStamina } from '../src/core/daily';
import { DAILY } from '../src/core/data';

describe('第二批日常', () => {
  it('体力消耗与恢复', () => {
    const save = newSave(0);
    expect(spendStamina(save, DAILY.stamina.stageCost, 0)).toBe(true);
    expect(save.stamina).toBe(DAILY.stamina.max - DAILY.stamina.stageCost);
    refreshStamina(save, DAILY.stamina.regenMinutesPerPoint * 60_000 * 3);
    expect(save.stamina).toBe(DAILY.stamina.max - DAILY.stamina.stageCost + 3);
  });
  it('签到与每日任务只领一次', () => {
    const save = newSave(0);
    expect(signIn(save, 0)).toBeTruthy();
    expect(signIn(save, 0)).toBeNull();
    recordDaily(save, 'pulls', 1, 0);
    expect(claimTask(save, 'pull1', 0)).toBeTruthy();
    expect(claimTask(save, 'pull1', 0)).toBeNull();
  });
  it('买体力有每日上限', () => {
    const save = newSave(0);
    save.ingots = 100000;
    for (let i = 0; i < DAILY.stamina.buyWithIngots.dailyLimit; i++) expect(buyStamina(save, 0)).toBeNull();
    expect(buyStamina(save, 0)).toBeTruthy();
  });
  it('v1 存档迁移到 v2 不丢进度', () => {
    const v1 = { version: 1, ingots: 777, coins: 888, heroes: { guanyu: { id: 'guanyu', level: 9, shards: 3 } },
      formation: ['guanyu', null, null, null, null], clearedStages: ['1-1'],
      gacha: { sinceSSR: 5, sinceSR: 2, totalPulls: 20 }, createdAt: 0 };
    const migrated = migrateSave(v1);
    expect(migrated.version).toBe(14);
    expect(migrated.ingots).toBe(777);
    expect(migrated.heroes.guanyu.level).toBe(9);
    expect(migrated.stamina).toBe(DAILY.stamina.max);
  });
});

import { enhanceCost } from '../src/core/progression';
import { statsAt } from '../src/core/progression';

describe('装备强化', () => {
  it('装备等级提升对应属性与战力', () => {
    const bare = statsAt('guanyu', 10);
    const piece = { level: 10, quality: 'purple' as const, setId: 'qingfeng', nameIdx: 0 };
    const geared = statsAt('guanyu', 10, { weapon: piece, armor: piece, accessory: piece });
    expect(geared.atk).toBeGreaterThan(bare.atk);
    expect(geared.hp).toBeGreaterThan(bare.hp);
    expect(powerOf({ id: 'guanyu', level: 10, shards: 0, equip: { weapon: { level: 10, quality: 'purple', setId: 'qingfeng', nameIdx: 0 } } }))
      .toBeGreaterThan(powerOf({ id: 'guanyu', level: 10, shards: 0 }));
    expect(enhanceCost(5)).toBeGreaterThan(enhanceCost(0));
  });
});

import { buyOffer, claimGrowthMilestone, claimMonthlyDaily, offerRemaining, vipLevel } from '../src/core/shop';

describe('模拟商城', () => {
  it('首充限购一次并计 VIP', () => {
    const save = newSave(0);
    const before = save.ingots;
    expect(buyOffer(save, 'first_topup', 0)).not.toHaveProperty('error');
    expect(save.ingots).toBeGreaterThan(before);
    expect(offerRemaining(save, 'first_topup', 0)).toBe(0);
    expect(buyOffer(save, 'first_topup', 0)).toHaveProperty('error');
    expect(vipLevel(save).level).toBe(1);
  });
  it('月卡每日只领一次，成长基金需通关章节', () => {
    const save = newSave(0);
    buyOffer(save, 'monthly_card', 0);
    expect(claimMonthlyDaily(save, 0)).toBeTruthy();
    expect(claimMonthlyDaily(save, 0)).toBeNull();
    buyOffer(save, 'growth_fund', 0);
    expect(claimGrowthMilestone(save, 1)).toBeNull();
    save.clearedStages = ['1-8'];
    expect(claimGrowthMilestone(save, 1)).toBeTruthy();
    expect(claimGrowthMilestone(save, 1)).toBeNull();
  });
});
