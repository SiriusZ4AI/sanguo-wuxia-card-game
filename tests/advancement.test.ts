import { describe, expect, it } from 'vitest';
import { playerFormation } from '../src/core/battle';
import { BONDS, bondProgress } from '../src/core/bonds';
import { HEROES } from '../src/core/data';
import { statsAt } from '../src/core/progression';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { BASE_STAR, MAX_STAR, nextStarCost, starUp } from '../src/core/stars';

describe('升星', () => {
  const hero = { id: 'zhangfei', level: 7, shards: 0 };
  const cost = nextStarCost(hero)!;
  it('碎片不足时不改原武将', () => {
    const poor = { ...hero, shards: cost - 1 };
    expect(starUp(poor)).toEqual({ ok: false, reason: 'insufficient_shards', required: cost });
    expect(poor.shards).toBe(cost - 1);
  });
  it('准确扣除碎片，攻击和血量随星级变动', () => {
    const input = { ...hero, shards: cost };
    const result = starUp(input);
    expect(result).toEqual({ ok: true, hero: { ...hero, star: BASE_STAR + 1 }, spent: cost });
    expect(input.shards).toBe(cost);
    expect(statsAt(hero.id, hero.level, BASE_STAR + 1).atk).toBeGreaterThan(statsAt(hero.id, hero.level).atk);
  });
  it('满星不再扣碎片', () => {
    expect(starUp({ ...hero, star: MAX_STAR, shards: 999 })).toEqual({ ok: false, reason: 'max_star' });
  });
});

describe('阵容缘分', () => {
  const peach = (ids: (string | null)[]) => bondProgress(ids).find((b) => b.id === 'peach_oath')!;
  it('同组两个不同武将才激活，重复、空位不算', () => {
    expect(peach(['zhangfei', 'zhangfei', null]).active).toBe(false);
    expect(peach(['zhangfei', 'guanyu']).active).toBe(true);
    expect(BONDS.every((b) => HEROES.some((h) => h.tags.includes(b.tag)))).toBe(true);
  });
  it('只给上阵羁绊成员加属性，不影响非成员和原存档', () => {
    const save = newSave(0);
    save.heroes.guanyu = { id: 'guanyu', level: 1, shards: 0, star: BASE_STAR + 1 };
    save.formation = ['zhangfei', 'guanyu', 'xiaoqiao', null, null];
    const before = structuredClone(save);
    const [zhang, guan, qiao] = playerFormation(save);
    expect(zhang.maxHp).toBeGreaterThan(statsAt('zhangfei', 1).hp);
    expect(guan.atk).toBe(statsAt('guanyu', 1, BASE_STAR + 1).atk);
    expect(qiao.maxHp).toBe(statsAt('xiaoqiao', 1, undefined, save.heroes.xiaoqiao.equip).hp); // 非羁绊成员只吃自身装备
    expect(save).toEqual(before);
  });
});

describe('存档迁移', () => {
  it('v1 补初始星，保留旧资源、布阵、碎片、通关与保底；v2 导出导入保留升星', () => {
    const old = newSave(23);
    old.version = 1;
    old.coins = 42;
    old.gacha.sinceSSR = 19;
    old.clearedStages = ['1-1'];
    old.heroes.zhangfei = { id: 'zhangfei', level: 9, shards: 35 };
    const updated = migrateSave(old);
    expect(updated.version).toBe(13);
    expect(updated).toMatchObject({ coins: 42, clearedStages: ['1-1'], formation: old.formation, gacha: { sinceSSR: 19 }, heroes: { zhangfei: { level: 9, shards: 35, star: BASE_STAR } } });
    expect(old.heroes.zhangfei.star).toBeUndefined();
    updated.heroes.zhangfei.star = BASE_STAR + 1;
    expect(importSaveCode(exportSaveCode(updated))).toEqual(updated);
  });
});
