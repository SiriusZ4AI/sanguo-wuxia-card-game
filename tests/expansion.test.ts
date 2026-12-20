import { expect, it } from 'vitest';
import { HEROES, HERO_BY_ID, STAGES } from '../src/core/data';
import { BONDS, bondProgress } from '../src/core/bonds';
import { migrateSave, newSave } from '../src/core/save';

it('主线六章各八关且保留原关 ID；新关卡只引用有效且不重复的武将', () => {
  expect(new Set(STAGES.map((s) => s.id)).size).toBe(48);
  for (let chapter = 1; chapter <= 6; chapter++) {
    const stages = STAGES.filter((s) => s.chapter === chapter);
    expect(stages.map((s) => s.id)).toEqual(Array.from({ length: 8 }, (_, i) => `${chapter}-${i + 1}`));
    if (chapter < 4) continue;
    expect(stages[0].enemyLevel).toBeGreaterThanOrEqual(STAGES.find((s) => s.id === `${chapter - 1}-8`)!.enemyLevel);
    for (const stage of stages) {
      expect(stage.enemies.every((id) => HERO_BY_ID.has(id))).toBe(true);
      expect(new Set(stage.enemies).size).toBe(stage.enemies.length);
    }
  }
});

it('八名新增可抽卡，两名 SSR；已设定的新增缘分均可点亮', () => {
  const ids = ['xuhuang', 'yujin', 'liubei', 'lumeng', 'zhangjue', 'huaxiong', 'xiaozhaoye', 'ningchuan'];
  expect(HEROES).toHaveLength(36);
  expect(ids.filter((id) => HERO_BY_ID.get(id)?.rarity === 'SSR').sort()).toEqual(['liubei', 'xiaozhaoye']);
  for (const id of ['five_generals', 'river_commanders', 'listening_rain']) {
    const bond = BONDS.find((b) => b.id === id)!;
    const team = HEROES.filter((h) => h.tags.includes(bond.tag)).slice(0, bond.minMembers).map((h) => h.id);
    expect(bondProgress(team).find((b) => b.id === id)?.active).toBe(true);
  }
});

it('扩充可读旧 v4 存档、不自动塞入新武将、不丢进度', () => {
  const old = newSave(0);
  old.clearedStages = ['1-1', '1-2', '3-8'];
  old.coins = 5432;
  const restored = migrateSave(JSON.parse(JSON.stringify({ ...old, version: 4, stageStars: undefined })));
  // 迁移补齐商城状态和已通关主线的一星基线，其余进度原样保留
  expect(restored.shop).toBeTruthy();
  expect(restored.stageStars.best).toEqual({ '1-1': 1, '1-2': 1, '3-8': 1 });
  expect({ ...restored, shop: undefined, stageStars: undefined }).toEqual({ ...old, shop: undefined, stageStars: undefined });
  expect(restored.heroes).not.toHaveProperty('liubei');
});
