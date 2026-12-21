import { expect, test } from 'vitest';
import { addToBag, dismantle, equipBonuses, equipFromBag, findGear, pieceBonus, setGearLock, unequip, type BagItem } from '../src/core/equipment';
import { ascendGear, GEAR_ASCENSION, gearAscensionStatus } from '../src/core/gear-ascension';
import { startRefinement } from '../src/core/refinement';
import { migrateSave, newSave } from '../src/core/save';

const worn = { heroId: 'zhaoyun', slot: 'weapon' };
function setup() {
  const save = newSave(0);
  save.clearedStages = ['4-8', GEAR_ASCENSION.unlockStage];
  const gear = findGear(save, worn)!.piece;
  gear.quality = 'orange'; gear.level = 8;
  const add = (patch: Partial<BagItem> = {}) => addToBag(save, {
    uid: '', slot: 'armor', quality: 'orange', setId: gear.setId, level: 0, nameIdx: 0, ...patch,
  });
  return { save, gear, add };
}
test('锁装、洗练待定、未解锁和非橙红目标都拦截', () => {
  const { save, gear, add } = setup();
  add(); save.clearedStages.pop();
  expect(gearAscensionStatus(save,worn).reason).toBe('locked_stage');
  save.clearedStages.push(GEAR_ASCENSION.unlockStage);
  gear.quality = 'purple';
  expect(gearAscensionStatus(save,worn).reason).toBe('quality');
  gear.quality = 'orange'; setGearLock(save,worn,true);
  expect(gearAscensionStatus(save,worn).reason).toBe('locked');
  setGearLock(save,worn,false); save.coins = 100000; save.expedition.materials = 40;
  expect(startRefinement(save,worn,()=>0.5).ok).toBe(true);
  expect(gearAscensionStatus(save,worn).reason).toBe('pending');
  expect(gearAscensionStatus(save,{uid:'none'}).reason).toBe('no_piece');
});
test('限定同品质未投资的背包装，排除目标、红装、锁、强化、洗练、升阶和穿戴件', () => {
  const {save,add} = setup();
  const target = add(), ok = add({slot:'boots'});
  add({quality:'red'}); add({locked:true}); add({level:1});
  add({refinement:{rollsTowardGuarantee:0,affix:{stat:'atk',bp:80}}}); add({ascensionTier:1});
  const equipped = add(); equipFromBag(save,worn.heroId,equipped.uid);
  const quote = gearAscensionStatus(save,target);
  expect(quote.eligibleUids).toEqual([ok.uid]);
  for (const uid of [equipped.uid,target.uid,'missing']) {
    expect(ascendGear(save,target,quote.quote!,[uid])).toMatchObject({ok:false,reason:'invalid_materials'});
  }
  expect(ascendGear(save,target,quote.quote!,[ok.uid]).ok).toBe(true);
});
test('两档只增加主属性一处，升阶原子结算、旧报价和重复材料不可重放', () => {
  const {save,gear,add} = setup();
  gear.refinement = { rollsTowardGuarantee:3, affix:{stat:'hp',bp:80} };
  const a=add(),b=add(),c=add();
  const before=structuredClone(save), old = equipBonuses(save.heroes.zhaoyun.equip);
  const quote = gearAscensionStatus(save,worn);
  const r=ascendGear(save,worn,quote.quote!,[a.uid]); expect(r.ok).toBe(true);
  if (!r.ok) throw Error(r.reason);
  expect(save).toEqual(before);
  expect(ascendGear(r.save,worn,quote.quote!,[b.uid,c.uid])).toMatchObject({ok:false,reason:'stale'});
  expect(ascendGear(r.save,worn,r.status.quote!,[b.uid,b.uid])).toMatchObject({ok:false,reason:'invalid_materials'});
  const r2=ascendGear(r.save,worn,r.status.quote!,[b.uid,c.uid]); if (!r2.ok) throw Error(r2.reason);
  const after= equipBonuses(r2.save.heroes.zhaoyun.equip);
  expect(after.atk! - old.atk!).toBeCloseTo(0.016);
  expect(after.hp).toBe(old.hp); expect(after.def).toBe(old.def);
  expect(r2.status.reason).toBe('max_tier'); expect(r2.save.equipment.bag).toHaveLength(0);
  expect(findGear(r2.save,worn)!.piece).toEqual({...gear,ascensionTier:2});
  expect(r2.save.coins).toBe(save.coins);
});
test('红靴按槽位系数，穿脱和分解不提高返价', () => {
  const {save,add} = setup();
  const boots=add({quality:'red',slot:'boots'}), mat=add({quality:'red'}), spare=add({quality:'red',slot:'boots'});
  const quote=gearAscensionStatus(save,{uid:boots.uid});
  const r=ascendGear(save,{uid:boots.uid},quote.quote!,[mat.uid]); if (!r.ok) throw Error(r.reason);
  expect(r.status.currentBonus-pieceBonus('boots',boots)).toBeCloseTo(0.0045);
  expect(equipFromBag(r.save,worn.heroId,boots.uid)).toBe(true);
  expect(unequip(r.save,worn.heroId,'boots')).toBe(true);
  const upgraded = r.save.equipment.bag.find(i=>i.ascensionTier===1)!;
  expect(dismantle(r.save,upgraded.uid)).toBe(dismantle(r.save,spare.uid));
});
test('v27 无损迁移；v28 保留合法档、待选和锁，拒绝非法档', () => {
  const {save,gear,add} = setup();
  gear.locked=true; gear.ascensionTier=2;
  const a=add({ascensionTier:1,locked:true});
  const b=add({quality:'red',ascensionTier:3});
  const c=add({quality:'purple',ascensionTier:1});
  const v28=migrateSave(save), v27=migrateSave({...save,version:27});
  expect(v27.version).toBe(31);
  expect(findGear(v27,worn)!.piece).toMatchObject({level:8, quality:'orange', locked:true});
  expect(findGear(v27,worn)!.piece.ascensionTier).toBeUndefined();
  expect(findGear(v28,worn)!.piece.ascensionTier).toBe(2);
  expect(findGear(v28,a)!.piece.ascensionTier).toBe(1);
  expect(findGear(v28,b)!.piece.ascensionTier).toBeUndefined();
  expect(findGear(v28,c)!.piece.ascensionTier).toBeUndefined();
  expect(v28.equipment.nextUid).toBe(save.equipment.nextUid);
});
