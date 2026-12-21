import { expect, it } from 'vitest';
import { EQUIPMENT, enhanceAll, enhanceCostFor, enhancePiece, equipBonuses, qualityDef, setStatus, type EquipPiece, type QualityId } from '../src/core/equipment';
import { enhanceCost } from '../src/core/progression';
import { newSave, exportSaveCode, importSaveCode } from '../src/core/save';

const gear = (quality: QualityId, level: number): EquipPiece => ({ quality, level, setId: 'qingfeng', nameIdx: 0 });

it('前五级原价；后段单次不降价、品质费阶不乱、红装末级不到首级 19 倍', () => {
  const totals = [18565, 41483, 87176, 171086, 333949];
  for (const [i, quality] of EQUIPMENT.qualities.entries()) {
    const id = quality.id as QualityId;
    const prices = Array.from({ length: quality.maxLevel }, (_, level) => enhanceCostFor(gear(id, level))!);
    for (let level = 0; level < 5; level++) {
      expect(prices[level]).toBe(Math.round(300 * (level + 1) ** 1.4 * quality.costFactor));
    }
    expect(prices.every((p, level) => level === 0 || p > prices[level - 1])).toBe(true);
    expect(enhanceCostFor(gear(id, quality.maxLevel))).toBeNull();
    expect(prices.reduce((a, b) => a + b, 0)).toBe(totals[i]);
    expect(enhanceCost(7, quality.costFactor)).toBe(prices[7]);
    if (i) expect(prices[7]).toBeGreaterThan(enhanceCost(7, EQUIPMENT.qualities[i - 1].costFactor));
  }
  expect(enhanceCostFor(gear('red', 29))! / enhanceCostFor(gear('red', 0))!).toBeCloseTo(17.85, 2);
});

it('高强化旧档不降级，单次扣新报价；暴击仍只付一次，满级不再扣', () => {
  const original = newSave(0);
  original.heroes.zhangfei.equip!.weapon = gear('red', 28);
  const save = importSaveCode(exportSaveCode(original));
  const weapon = save.heroes.zhangfei.equip!.weapon;
  expect(weapon.level).toBe(28);
  const price = enhanceCostFor(weapon)!;
  save.coins = price - 1;
  expect(enhancePiece(save, 'zhangfei', 'weapon', () => 0)).toMatchObject({ ok: false, reason: 'insufficient_coins' });
  expect(weapon.level).toBe(28);
  save.coins = price;
  expect(enhancePiece(save, 'zhangfei', 'weapon', () => 0)).toMatchObject({ ok: true, cost: price, fromLevel: 28, toLevel: 30, critLevels: 1 });
  expect(save.coins).toBe(0);
  expect(enhancePiece(save, 'zhangfei', 'weapon', () => 0)).toMatchObject({ ok: false, reason: 'max_level' });
});

it('一键强化使用同一报价并保留原槽位与上限规则', () => {
  const save = newSave(0);
  const equip = { weapon: gear('purple', 18), boots: gear('blue', qualityDef('blue').maxLevel) };
  save.heroes.zhangfei.equip = equip;
  const cost = enhanceCost(18, qualityDef('purple').costFactor) + enhanceCost(19, qualityDef('purple').costFactor);
  save.coins = cost;
  expect(enhanceAll(save, 'zhangfei', () => 0.99)).toEqual({ times: 2, levels: 2, crits: 0, cost });
  expect(save.coins).toBe(0);
  expect(equip.weapon.level).toBe(20);
  expect(equip.boots.level).toBe(15);
});

it('套装 2/4 档累计，不把三件当作新档或只取最高档', () => {
  const p = gear('green', 0);
  const two = { weapon: p, armor: p };
  const three = { ...two, accessory: p };
  const four = { ...three, boots: p };
  expect(setStatus(two)[0]).toMatchObject({ active2: true, active4: false });
  expect(setStatus(three)[0]).toMatchObject({ active2: true, active4: false });
  expect(setStatus(four)[0]).toMatchObject({ active2: true, active4: true });
  expect(equipBonuses(two).atk).toBeCloseTo(0.01 + 0.024);
  expect(equipBonuses(three).atk).toBeCloseTo(0.01 + 0.024);
  expect(equipBonuses(four).atk).toBeCloseTo(0.01 + 0.024 + 0.032);
  expect(equipBonuses(four).speed).toBeCloseTo(0.01 * 0.45 + 0.024);
});
