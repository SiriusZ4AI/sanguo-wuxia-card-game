import { expect, it } from 'vitest';
import { AFFINITY, AFFINITY_MAX_XP, affinityStatus, giveAffinityGift } from '../src/core/affinity';
import { makeCombatant, playerFormation } from '../src/core/battle';
import { collectionBonus } from '../src/core/collection';
import { applyFormationPreset } from '../src/core/formation-presets';
import { STAGES } from '../src/core/data';
import { challengeDungeon, dungeonState } from '../src/core/dungeons';
import { powerOf, statsAt } from '../src/core/progression';
import { reassignHero } from '../src/core/reassignment';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';

const now = +new Date(2026, 11, 21, 12);
const tomorrow = +new Date(2026, 11, 22, 12);
const before = +new Date(2026, 11, 20, 12);
const item = (heroId = 'zhangfei', giftId = 'travel-tea', expectedUsed = 0, expectedDate = '2026-12-21') =>
  ({ heroId, giftId, expectedUsed, expectedDate });
function ready() {
  const save = migrateSave(newSave(before));
  save.clearedStages = STAGES.filter(s => s.chapter <= 3).map(s => s.id);
  save.dungeons.cleared = { gold: ['scout'], training: ['scout'], artifact: ['scout'], shards: ['scout'] };
  return save;
}
const sweep = (dungeonId: string) => ({ dungeonId, tierId: 'scout', mode: 'sweep' as const });

it('礼物仅在通第三章后首次材料本成功入袋，每天四本共享一个，不吃 VIP 次数', () => {
  const save = ready();
  const locked = { ...save, clearedStages: [] };
  const old = challengeDungeon(locked, sweep('gold'), now);
  expect(old).toMatchObject({ ok: true, won: true, gift: null });
  expect(challengeDungeon({ ...save, stamina: 0, staminaUpdatedAt: now }, sweep('gold'), now)).toEqual({ ok: false, reason: 'stamina' });
  expect(dungeonState(save, now).dungeons[0].giftOffer).toMatchObject({ id: 'travel-tea', amount: 1 });
  const first = challengeDungeon(save, sweep('gold'), now);
  if (!first.ok || !first.won) throw new Error('expected success');
  expect(first.gift).toEqual({ id: 'travel-tea', label: '行旅茶', amount: 1 });
  expect(save.affinity.bag).toEqual({});
  const other = challengeDungeon(first.save, sweep('training'), now);
  if (!other.ok || !other.won) throw new Error('expected success');
  expect(other.gift).toBeNull();
  expect(other.save.affinity.bag).toEqual({ 'travel-tea': 1 });
  const after = challengeDungeon(other.save, sweep('artifact'), tomorrow);
  if (!after.ok || !after.won) throw new Error('expected success');
  expect(after.gift?.id).toBe('old-score');
  expect(after.save.affinity.bag).toEqual({ 'travel-tea': 1, 'old-score': 1 });
  expect(challengeDungeon(after.save, sweep('training'), now)).toMatchObject({ ok: false, reason: 'locked' });
});

it('实战失败、非法买卖和纯预览不产生礼物；同天败后扫荡成功仍可得', () => {
  const save = ready();
  const first = challengeDungeon(save, { dungeonId: 'artifact', tierId: 'veteran', mode: 'fight' }, now);
  if (!first.ok) throw new Error(first.reason);
  expect(first.won).toBe(false);
  expect(first.gift).toBeNull();
  expect(first.save.affinity.bag).toEqual({});
  expect(challengeDungeon(first.save, sweep('training'), now)).toMatchObject({ ok: true, won: true, gift: { id: 'whetstone' } });
});

it('日期和已赠次数防双击；偏好 12、普通 8；剧情是已解锁状态而非红点箱子', () => {
  const save = ready();
  save.affinity.bag = { 'travel-tea': 3, 'old-score': 2 };
  const first = giveAffinityGift(save, item(), now);
  if (!first.ok) throw new Error(first.reason);
  expect(first.xpGained).toBe(12);
  expect(save.heroes.zhangfei.affinityXp).toBeUndefined();
  expect(giveAffinityGift(first.save, item(), now)).toEqual({ ok: false, reason: 'stale' });
  const second = giveAffinityGift(first.save, item('zhangfei', 'old-score', 1), now);
  if (!second.ok) throw new Error(second.reason);
  expect(second.xpGained).toBe(8);
  expect(giveAffinityGift(second.save, item('zhangfei', 'travel-tea', 2), now)).toEqual({ ok: false, reason: 'daily_limit' });
  expect(giveAffinityGift(second.save, item('zhangfei', 'travel-tea', 2), tomorrow)).toEqual({ ok: false, reason: 'stale' });
  const next = giveAffinityGift(second.save, item('zhangfei', 'travel-tea', 0, '2026-12-22'), tomorrow);
  if (!next.ok) throw new Error(next.reason);
  expect(affinityStatus(next.save, 'zhangfei', tomorrow)).toMatchObject({ level: 1, xp: 32,
    next: { remaining: 40 }, used: 1, hasRedDot: false, stories: [
      { id: 'zhangfei:affinity:meet', unlocked: true }, { unlocked: false }, { unlocked: false }] });
  expect(giveAffinityGift(next.save, item(), now)).toEqual({ ok: false, reason: 'clock' });
});

it('无礼物、未拥有、无效礼物、好感满级或未开启时都不消耗；上溢只到上限', () => {
  const save = ready();
  expect(giveAffinityGift({ ...save, clearedStages: [] }, item(), now)).toMatchObject({ reason: 'locked' });
  expect(giveAffinityGift(save, item('lvbu'), now)).toMatchObject({ reason: 'unowned' });
  expect(giveAffinityGift(save, item('zhangfei', 'bogus'), now)).toMatchObject({ reason: 'unknown_gift' });
  expect(giveAffinityGift(save, item(), now)).toMatchObject({ reason: 'no_gift' });
  save.affinity.bag = { 'travel-tea': 2 };
  save.heroes.zhangfei.affinityXp = AFFINITY_MAX_XP - 1;
  const last = giveAffinityGift(save, item(), now);
  if (!last.ok) throw new Error(last.reason);
  expect(last.xpGained).toBe(1);
  expect(last.save.heroes.zhangfei.affinityXp).toBe(AFFINITY_MAX_XP);
  expect(giveAffinityGift(last.save, item('zhangfei', 'travel-tea', 1), now)).toMatchObject({ reason: 'maxed' });
  expect(last.save.affinity.bag['travel-tea']).toBe(1);
});

it('属性仅作用拥有者血防，敌方/无归属客将不带，图鉴不变且实际战力共用', () => {
  const save = ready();
  save.heroes.zhangfei.level = 40;
  const snapshot = playerFormation(save).find(u => u.id === 'zhangfei')!;
  const basePower = powerOf(save.heroes.zhangfei);
  const bonus = collectionBonus(save);
  save.heroes.zhangfei.affinityXp = AFFINITY_MAX_XP;
  const boosted = playerFormation(save).find(u => u.id === 'zhangfei')!;
  expect(boosted).toMatchObject({ atk: snapshot.atk, speed: snapshot.speed, skillMultiplier: snapshot.skillMultiplier });
  expect(boosted.maxHp).toBeGreaterThan(snapshot.maxHp);
  expect(boosted.def).toBeGreaterThan(snapshot.def);
  expect(powerOf(save.heroes.zhangfei)).toBeGreaterThan(basePower);
  expect(collectionBonus(save)).toEqual(bonus);
  expect(makeCombatant('zhangfei', 40, 'enemy', 0, undefined, undefined, undefined, AFFINITY_MAX_XP))
    .toEqual(makeCombatant('zhangfei', 40, 'enemy', 0));
  expect(makeCombatant('zhangfei', 40, 'player', 0).maxHp)
    .toBe(statsAt('zhangfei', 40).hp);
});

it('换将后 XP 仍按原武将（保留双方 XP），预设不持有独立等级', () => {
  const save = ready();
  save.heroes.zhangfei.affinityXp = 120;
  save.heroes.zhaoyun.affinityXp = 24;
  const out = reassignHero(save, 'zhangfei', 'zhaoyun');
  if (!out) throw new Error('expected swap');
  expect(out.preview.retainedAffinityXp).toEqual({ from: 120, to: 24 });
  expect([out.save.heroes.zhangfei.affinityXp, out.save.heroes.zhaoyun.affinityXp]).toEqual([120, 24]);
  expect(out.save.formationPresets).toEqual(save.formationPresets);
  expect(applyFormationPreset(out.save, 0)?.save.heroes.zhangfei.affinityXp).toBe(120);
});

it('v26 不回填，v27 导入导出保留偏好经验和日账，校验越界进度', () => {
  const save = ready();
  save.heroes.zhangfei.affinityXp = 144;
  save.affinity = { date: '2026-12-21', earned: true, used: 1, bag: { 'travel-tea': 2 } };
  const restored = importSaveCode(exportSaveCode(save));
  expect(restored.affinity).toEqual(save.affinity);
  expect(affinityStatus(restored, 'zhangfei', now).xp).toBe(144);
  const old = migrateSave({ ...save, version: 26 });
  expect(old.affinity).toEqual({ date: '', earned: false, used: 0, bag: {} });
  expect(old.heroes.zhangfei.affinityXp).toBeUndefined();
  expect(old).toMatchObject({ version: 28, spending: save.spending, dungeons: save.dungeons });
  expect(() => migrateSave({ ...save, affinity: { ...save.affinity, used: 3 } })).toThrow('好感存档');
  save.heroes.zhangfei.affinityXp = AFFINITY.levels.at(-1)!.xp + 1;
  expect(() => migrateSave(save)).toThrow('好感无效');
});
