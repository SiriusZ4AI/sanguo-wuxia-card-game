import { expect, it } from 'vitest';
import config from '../config/artifact.json';
import { applyArtifactAndAwakening, artifactBonuses, artifactForgeCost, artifactSkillBonus, artifactUpgradeCost, availableArtifacts, equipArtifact, forgeArtifact, gradeUpArtifact, newArtifactState, restoreArtifactState, starUpArtifact, upgradeArtifact } from '../src/core/artifact';
import { awaken, awakeningBonuses, MAX_AWAKENING, nextAwakeningCost } from '../src/core/awakening';
import { HEROES } from '../src/core/data';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';

it('突破判定碎片、铜钱与上限；成功同时扣两种资源，不修改入参', () => {
  const hero = { id: 'guanyu', level: 12, shards: 100 };
  const cost = nextAwakeningCost(hero)!;
  expect(awaken(hero, cost.coins - 1)).toEqual({ ok: false, reason: 'insufficient_coins' });
  expect(awaken({ ...hero, shards: cost.shards - 1 }, cost.coins)).toEqual({ ok: false, reason: 'insufficient_shards' });
  expect(awaken({ ...hero, awakening: MAX_AWAKENING }, cost.coins)).toEqual({ ok: false, reason: 'max_rank' });
  const action = awaken(hero, cost.coins);
  expect(action).toEqual({ ok: true, hero: { ...hero, awakening: 1, shards: 100 - cost.shards }, coins: 0, spent: cost });
  expect(hero.shards).toBe(100);
  if (action.ok) expect(awakeningBonuses(action.hero).skill).toBeGreaterThan(0);
});

it('每个在池 SSR 有且仅有一件专属；没有对应武将不能启用', () => {
  const ids = config.items.flatMap((item) => item.heroId ? [item.heroId] : []);
  expect(ids.sort()).toEqual(HEROES.filter((h) => h.rarity === 'SSR').map((h) => h.id).sort());
  const { heroes } = newSave(0);
  expect(availableArtifacts(heroes).map((item) => item.id)).not.toContain('sig_guanyu');
  expect(upgradeArtifact(newArtifactState(), heroes, 'sig_guanyu', 10000)).toEqual({ ok: false, reason: 'hero_not_owned' });
  expect(equipArtifact(newArtifactState(), heroes, 'zhangfei', 'sig_guanyu')).toEqual({ ok: false, reason: 'not_owned' });
  expect(forgeArtifact(newArtifactState(), heroes, 'sig_guanyu', { shards: 999, materials: 999, coins: 0 }))
    .toEqual({ ok: false, reason: 'hero_not_owned' });
});

it('神兵花费、满级与独占装备；词条与突破叠加', () => {
  const { heroes } = newSave(0);
  const empty = newArtifactState();
  const id = 'iron_blade';
  // 未锻造不能装备/强化
  expect(equipArtifact(empty, heroes, 'zhangfei', id)).toEqual({ ok: false, reason: 'not_owned' });
  expect(upgradeArtifact(empty, heroes, id, 99999)).toEqual({ ok: false, reason: 'not_owned' });
  const forgeCost = artifactForgeCost(id)!;
  expect(forgeArtifact(empty, heroes, id, { shards: forgeCost.shards - 1, materials: 99, coins: 0 }))
    .toEqual({ ok: false, reason: 'insufficient_shards' });
  const forged = forgeArtifact(empty, heroes, id, { shards: forgeCost.shards, materials: forgeCost.materials, coins: 0 });
  if (!forged.ok) throw new Error('锻造应成功');
  expect(forged.wallet).toEqual({ shards: 0, materials: 0, coins: 0 });
  expect(forgeArtifact(forged.state, heroes, id, { shards: 99, materials: 99, coins: 0 }))
    .toEqual({ ok: false, reason: 'already_owned' });
  const slot = equipArtifact(forged.state, heroes, 'zhangfei', id);
  if (!slot.ok) throw new Error('装备应成功');
  expect(equipArtifact(slot.state, heroes, 'zhaoyun', id)).toEqual({ ok: false, reason: 'already_equipped' });
  const cost = artifactUpgradeCost(slot.state, id)!;
  expect(upgradeArtifact(slot.state, heroes, id, cost - 1)).toEqual({ ok: false, reason: 'insufficient_coins' });
  expect(upgradeArtifact({ ...slot.state, levels: { [id]: config.maxLevel } }, heroes, id, 999999)).toEqual({ ok: false, reason: 'max_level' });
  const action = upgradeArtifact(slot.state, heroes, id, cost);
  if (!action.ok) throw new Error('升级应成功');
  expect(action.coins).toBe(0);
  expect(empty).toEqual(newArtifactState());
  const base = { atk: 100, hp: 100, def: 100, speed: 100 };
  const awake = awakeningBonuses({ ...heroes.zhangfei, awakening: 1 }).stats;
  const weapon = artifactBonuses(action.state, 'zhangfei');
  expect(applyArtifactAndAwakening(base, awake, weapon).atk).toBe(Math.round(100 * (1 + awake.atk + (weapon.atk ?? 0))));
  expect(artifactBonuses(action.state, 'zhaoyun')).toEqual({});
});

it('v2 保留体力、装备、星级、保底等；v3 导出再导入保留新进度', () => {
  const { artifacts: _, ...old } = newSave(20);
  old.version = 2;
  old.stamina = 27;
  old.coins = 4200;
  old.clearedStages = ['1-1'];
  old.gacha.sinceSSR = 18;
  old.heroes.zhangfei = { ...old.heroes.zhangfei, star: 2, shards: 14, equip: { weapon: 3 } as never };
  const v3 = migrateSave(old);
  expect(v3).toMatchObject({ version: 20, stamina: 27, coins: 4200, clearedStages: ['1-1'], gacha: { sinceSSR: 18 }, artifacts: newArtifactState(), heroes: { zhangfei: { star: 2, shards: 14, equip: { weapon: { level: 3, quality: 'blue' } } as never, awakening: 0 } } });
  v3.heroes.zhangfei.awakening = 1;
  v3.artifacts = { owned: { iron_blade: true }, levels: { iron_blade: 2 }, stars: { iron_blade: 1 }, grades: {}, equippedByHero: { zhangfei: 'iron_blade' } };
  expect(importSaveCode(exportSaveCode(v3))).toEqual(v3);
});

it('v3 的已装备神兵损坏时明确报错，不静默清空', () => {
  const broken = newSave(0);
  broken.artifacts.equippedByHero.zhangfei = 'missing';
  expect(() => migrateSave(broken)).toThrow('神兵装备');
});

it('神兵升星解锁技能阶梯、升格放大；旧档折算保留不回收', () => {
  const save = newSave(0);
  save.heroes.guanyu = { id: 'guanyu', level: 10, shards: 0 };
  const wallet = { shards: 999, materials: 999, coins: 999999 };
  const forged = forgeArtifact(newArtifactState(), save.heroes, 'sig_guanyu', wallet);
  if (!forged.ok) throw new Error('锻造应成功');
  let state = equipArtifact(forged.state, save.heroes, 'guanyu', 'sig_guanyu');
  if (!state.ok) throw new Error('装备应成功');
  expect(artifactSkillBonus(state.state, 'guanyu')).toBe(0);
  const starred = starUpArtifact(state.state, save.heroes, 'sig_guanyu', forged.wallet);
  if (!starred.ok) throw new Error('升星应成功');
  expect(artifactSkillBonus(starred.state, 'guanyu')).toBeCloseTo(config.skillLadder[1]);
  const graded = gradeUpArtifact(starred.state, save.heroes, 'sig_guanyu', starred.wallet);
  if (!graded.ok) throw new Error('升格应成功');
  expect(artifactSkillBonus(graded.state, 'guanyu')).toBeCloseTo(config.skillLadder[1] * 1.5);
  expect(artifactBonuses(graded.state, 'guanyu').atk).toBeGreaterThan(artifactBonuses(starred.state, 'guanyu').atk!);
  // 满星/满格判定
  const maxed = { ...graded.state, stars: { sig_guanyu: config.maxStar }, grades: { sig_guanyu: 3 } };
  expect(starUpArtifact(maxed, save.heroes, 'sig_guanyu', wallet)).toEqual({ ok: false, reason: 'max_star' });
  expect(gradeUpArtifact(maxed, save.heroes, 'sig_guanyu', wallet)).toEqual({ ok: false, reason: 'max_grade' });
  // 旧档（无 owned/stars/grades）：强化满级+已装备 -> 已锻造、5星、灵品
  const legacy = restoreArtifactState(
    { levels: { sig_guanyu: config.maxLevel }, equippedByHero: { guanyu: 'sig_guanyu' } } as never, save.heroes);
  expect(legacy.owned.sig_guanyu).toBe(true);
  expect(legacy.stars.sig_guanyu).toBe(config.maxStar);
  expect(legacy.grades.sig_guanyu).toBe(1);
  // v6 存档迁移补偿神兵碎片
  const old = { ...newSave(0), version: 6 } as Record<string, unknown>;
  delete old.artifactShards;
  expect(migrateSave(old).artifactShards).toBe(Object.keys(save.heroes).length * 10 - 10);
});
