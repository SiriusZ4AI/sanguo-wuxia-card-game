import { expect, test } from 'vitest';
import { addToBag, dismantle, dismantleLow, equipBest, equipBonuses, equipFromBag, findGear, pieceBonus, setGearLock, unequip, type QualityId } from '../src/core/equipment';
import { REFINEMENT, refinementStatus, settleRefinement, startRefinement } from '../src/core/refinement';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';

const worn = { heroId: 'zhaoyun', slot: 'weapon' };
function setup() {
  const save = newSave(0);
  save.clearedStages = [REFINEMENT.unlockStage];
  save.coins = 100000;
  save.expedition.materials = 1000;
  return save;
}
test('晚期开放、锁定和余额检查先于抽签，不扣费', () => {
  const save = setup();
  const rng = () => { throw Error('invalid request consumed RNG'); };
  expect(startRefinement(save, {uid:'none'}, rng)).toMatchObject({reason:'no_piece'});
  save.clearedStages = [];
  expect(startRefinement(save, worn, rng)).toMatchObject({reason:'not_unlocked'});
  save.clearedStages = [REFINEMENT.unlockStage];
  save.expedition.materials = 0;
  expect(startRefinement(save, worn, rng)).toMatchObject({reason:'insufficient_materials'});
  save.expedition.materials = REFINEMENT.cost.artifactMaterials;
  save.coins = 1;
  expect(startRefinement(save, worn, rng)).toMatchObject({reason:'insufficient_coins'});
  expect(setGearLock(save,worn,true)).toBe(true);
  expect(startRefinement(save,worn,rng)).toMatchObject({reason:'locked'});
  expect(save.coins).toBe(1);
  expect(save.expedition.materials).toBe(REFINEMENT.cost.artifactMaterials);
});
test('五档只改合法副属性；比较状态不生效，装备主属性与套装保持', () => {
  for (const [quality, cap] of Object.entries(REFINEMENT.capsBp)) {
    const save = setup();
    const gear = findGear(save,worn)!.piece;
    gear.quality = quality as QualityId;
    gear.level = 2;
    const equipped = save.heroes.zhaoyun.equip!;
    const before = equipBonuses(equipped);
    const main = pieceBonus(worn.slot,gear);
    const base = { ...gear };
    const result = startRefinement(save,worn,() => 0.999);
    expect(result.ok).toBe(true);
    const p = refinementStatus(save,worn).pending!;
    expect(p.affix).toEqual({ stat:'speed', bp:cap });
    expect(equipBonuses(equipped)).toEqual(before);
    expect(settleRefinement(save,worn,p.id,'adopt').ok).toBe(true);
    expect(gear).toMatchObject(base);
    expect(pieceBonus(worn.slot,gear)).toBe(main);
    expect(equipBonuses(equipped)).toEqual({ ...before, speed:(before.speed ?? 0)+cap*0.45/10000 });
  }
});
test('保旧不改现有词条、不退尝试成本，重复、过期 ID 均不扣不结算', () => {
  const save = setup();
  const req = () => refinementStatus(save,worn).pending!.id;
  startRefinement(save,worn,()=>0.999);
  const first = req();
  expect(startRefinement(save,worn,()=>0)).toMatchObject({reason:'pending'});
  expect(setGearLock(save,worn,true)).toBe(false);
  settleRefinement(save,worn,first,'adopt');
  const old = refinementStatus(save,worn).old;
  startRefinement(save,worn,()=>0);
  const current = req();
  expect(settleRefinement(save,worn,first,'adopt')).toMatchObject({reason:'stale'});
  expect(settleRefinement(save,worn,current,'keep').ok).toBe(true);
  expect(settleRefinement(save,worn,current,'adopt')).toMatchObject({reason:'stale'});
  expect(refinementStatus(save,worn).old).toEqual(old);
  expect(save.coins).toBe(100000 - 2 * REFINEMENT.cost.coins);
  expect(save.expedition.materials).toBe(1000 - 2 * REFINEMENT.cost.artifactMaterials);
});
test('第十二次可自选满值；拒绝保底不会清进度，采用后重置', () => {
  const save = setup();
  const next = () => refinementStatus(save,worn);
  for (let i = 1; i < REFINEMENT.pityAt; i++) {
    startRefinement(save,worn,()=>0);
    settleRefinement(save,worn,next().pending!.id,'keep');
  }
  expect(next().untilGuarantee).toBe(1);
  expect(startRefinement(save,worn,()=>0,'atk')).toMatchObject({reason:'choose_stat'});
  for (const choice of ['keep','adopt'] as const) {
    expect(startRefinement(save,worn,()=>{throw Error('pity is not random')},'def').ok).toBe(true);
    expect(next().pending).toMatchObject({guaranteed:true, affix:{stat:'def',bp:next().capBp}});
    settleRefinement(save,worn,next().pending!.id,choice);
  }
  expect(next().untilGuarantee).toBe(REFINEMENT.pityAt);
  expect(next().old?.stat).toBe('def');
});
test('洗练随装备移动，待选不能被分解，洗后分解不多退铜钱或材料', () => {
  const save = setup();
  const source = { ...findGear(save,worn)!.piece, slot:worn.slot, uid:'', quality:'blue' as const };
  const item = addToBag(save,source);
  const other = addToBag(save,source);
  startRefinement(save,{uid:item.uid},()=>0.999);
  const id = refinementStatus(save,{uid:item.uid}).pending!.id;
  expect(dismantle(save,item.uid)).toBe(0);
  expect(dismantle(save,other.uid)).toBe(600);
  expect(dismantleLow(save)).toEqual({count:0,coins:0});
  expect(equipFromBag(save,worn.heroId,item.uid)).toBe(true);
  expect(settleRefinement(save,worn,id,'adopt').ok).toBe(true);
  expect(unequip(save,worn.heroId,worn.slot)).toBe(true);
  expect(equipBest(save,worn.heroId)).toBe(1);
  expect(refinementStatus(save,worn).old).toEqual({stat:'speed',bp:150});
  expect(unequip(save,worn.heroId,worn.slot)).toBe(true);
  const washed = save.equipment.bag.find(x=>x.refinement?.affix)!;
  expect(dismantle(save,washed.uid)).toBe(600);
  expect(save.expedition.materials).toBe(1000 - REFINEMENT.cost.artifactMaterials);
});
test('v21 原装备、空槽和锁位保留，v22 比较中和已洗装备往返无损', () => {
  const old = setup();
  old.version = 21;
  const item = addToBag(old,{ ...findGear(old,worn)!.piece, uid:'', slot:'boots' });
  setGearLock(old,{uid:item.uid},true);
  unequip(old,worn.heroId,'armor');
  const save = migrateSave(old);
  expect(save.version).toBe(27);
  expect(save.heroes).toEqual(old.heroes);
  expect(save.equipment).toEqual(old.equipment);
  startRefinement(save,worn,()=>0.5);
  const first = refinementStatus(save,worn).pending!;
  settleRefinement(save,worn,first.id,'adopt');
  startRefinement(save,worn,()=>0);
  const restored = importSaveCode(exportSaveCode(save));
  expect(restored.heroes).toEqual(save.heroes);
  expect(restored.equipment).toEqual(save.equipment);
  expect(refinementStatus(restored,worn)).toEqual(refinementStatus(save,worn));
  expect(settleRefinement(restored,worn,first.id,'adopt')).toMatchObject({reason:'stale'});
});
