import { test, expect } from 'vitest';
import { COIN_COLLECTION,COIN_COLLECTION_AGE_MS,COIN_COLLECTION_RESERVE,coinCollectionStatus,buyCoinCollection } from '../src/core/coin-collection';
import { newSave, exportSaveCode,importSaveCode,migrateSave } from '../src/core/save';
import { identityStatus,setIdentity } from '../src/core/identity';
import { STAGES } from '../src/core/data';
import { powerOf, levelUpCost } from '../src/core/progression';
import { collectionBonus } from '../src/core/collection';
import { newShopState, vipLevel } from '../src/core/shop';
import { coinOutletSnapshot } from '../tools/coin-outlet-audit';

const now=COIN_COLLECTION_AGE_MS;
const first=COIN_COLLECTION[0], second=COIN_COLLECTION[1];
function setup(coins=COIN_COLLECTION_RESERVE+first.price) {
  const s=newSave(0);
  s.clearedStages=STAGES.filter(x=>x.chapter<=4).map(x=>x.id);
  for(const h of Object.values(s.heroes)) h.level=30;
  s.coins=coins;
  return s;
}
function freeze<T>(o:T):T {if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
test('足额也不能在前14整天或只通关4-8时消费；旧档不追扣不赠送',()=>{
  const s=setup();
  expect(coinCollectionStatus(s,now-1)).toMatchObject({chapterCleared:true,oldEnough:false,unlocked:false,ownedCount:0});
  expect(buyCoinCollection(s,first.id,now-1)).toEqual({ok:false,reason:'not_unlocked'});
  expect(coinCollectionStatus(s,now).unlocked).toBe(true);
  s.clearedStages=['4-8'];
  expect(buyCoinCollection(s,first.id,now)).toEqual({ok:false,reason:'not_unlocked'});
  s.createdAt=now+1;
  expect(coinCollectionStatus(s,now).oldEnough).toBe(false);
  const restored=migrateSave(setup());
  expect(restored.coins).toBe(COIN_COLLECTION_RESERVE+first.price);
  expect(coinCollectionStatus(restored,now).ownedCount).toBe(0);
});
test('原价、保留线刚好/差一、无效余额与未知物品，报价无写档',()=>{
  const s=setup(first.price-1);
  expect(buyCoinCollection(s,first.id,now)).toEqual({ok:false,reason:'insufficient_coins'});
  s.coins=COIN_COLLECTION_RESERVE+first.price-1;
  const snapshot=structuredClone(s);
  expect(coinCollectionStatus(freeze(structuredClone(s)),now).items[0]).toMatchObject({remaining:1,canBuy:false,blocked:'reserve',reserveShortfall:1});
  expect(s).toEqual(snapshot);
  expect(buyCoinCollection(s,first.id,now)).toEqual({ok:false,reason:'reserve'});
  expect(buyCoinCollection(s,'legacy-gold',now)).toEqual({ok:false,reason:'unknown_item'});
  s.coins=Infinity;
  expect(buyCoinCollection(s,first.id,now)).toEqual({ok:false,reason:'invalid_balance'});
  s.coins=COIN_COLLECTION_RESERVE+first.price;
  const out=buyCoinCollection(freeze(structuredClone(s)),first.id,now);
  expect(out.ok).toBe(true);
  if(!out.ok) throw new Error(out.reason);
  expect(out.save.coins).toBe(COIN_COLLECTION_RESERVE);
  expect(out.save.shop?.titles).toEqual([first.id]);
  expect(out.save.identity).toEqual(s.identity);
  expect(out.save).toEqual({...s,coins:COIN_COLLECTION_RESERVE,shop:{...newShopState(),titles:[first.id]}});
});
test('各件终身一份，无日刷新、无前序必购、同日可买多件，总量6件',()=>{
  const total=COIN_COLLECTION.reduce((sum,d)=>sum+d.price,0);
  let s=setup(COIN_COLLECTION_RESERVE+total);
  expect(total).toBe(2280000);
  for(const p of [...COIN_COLLECTION].reverse()) {
    const out=buyCoinCollection(s,p.id,now);
    if(!out.ok) throw new Error(out.reason);
    s=out.save;
    expect(buyCoinCollection(s,p.id,now+365*86400000)).toEqual({ok:false,reason:'already_owned'});
  }
  expect(coinCollectionStatus(s,now)).toMatchObject({ownedCount:6,total:6,coins:COIN_COLLECTION_RESERVE});
  expect(coinCollectionStatus(s,now).items.every(x=>x.remaining===0&&!x.canBuy)).toBe(true);
  expect(s.shop?.titles).toHaveLength(3);expect(s.shop?.frames).toHaveLength(3);
});
test('购买、佩戴、导出导入独立；不增加战力、VIP、旧收藏条件或元宝累消',()=>{
  let s=setup(COIN_COLLECTION_RESERVE+first.price+second.price);
  s.shop={...newShopState(),titles:['汉中凯旋'],frames:['silver'],totalSpent:648};
  const collect=collectionBonus(s), p=powerOf(s.heroes.zhangfei,s.artifacts,collect), vip=vipLevel(s), old=structuredClone(s);
  expect(setIdentity(s,'title',first.id)).toMatchObject({ok:false});
  for(const def of [first,second]){
    const out=buyCoinCollection(s,def.id,now);
    if(!out.ok) throw new Error(out.reason);
    s=out.save;
  }
  expect(s.identity).toEqual(old.identity);
  expect(s.shop?.titles).toEqual(['汉中凯旋',first.id]);
  expect(s.shop?.frames).toEqual(['silver',second.id]);
  expect(s.spending).toEqual(old.spending);
  expect(s.ingots).toBe(old.ingots);expect(vipLevel(s)).toEqual(vip);
  let selected=setIdentity(s,'title',first.id);if(!selected.ok)throw new Error(selected.reason);
  selected=setIdentity(selected.save,'frame',second.id);if(!selected.ok)throw new Error(selected.reason);
  const loaded=importSaveCode(exportSaveCode(selected.save));
  expect(loaded.version).toBe(33);
  expect(loaded.identity).toEqual({titleId:first.id,frameId:second.id});
  expect(identityStatus(loaded)).toMatchObject({title:{id:first.id,unlocked:true},frame:{id:second.id,unlocked:true}});
  expect(powerOf(loaded.heroes.zhangfei,loaded.artifacts,collectionBonus(loaded))).toBe(p);
  expect(coinCollectionStatus(loaded,now).ownedCount).toBe(2);
  expect(setIdentity(loaded,'frame',first.id)).toMatchObject({ok:false});
  // Other ownership arrays and old selected items survive.
  expect(identityStatus(loaded).titles.some(x=>x.id==='hanzhong'&&x.unlocked)).toBe(true);
});
test('存档未知/串类别不视为购买；已购买以后即使余额或开放条件变化仍可佩戴',()=>{
  let s=setup();
  s.shop={...newShopState(),frames:[first.id],titles:[second.id,'unknown']};
  expect(coinCollectionStatus(s,now).ownedCount).toBe(0);
  const r=buyCoinCollection(s,first.id,now);if(!r.ok)throw new Error(r.reason);
  s=r.save;s.coins=0;s.clearedStages=[];
  expect(coinCollectionStatus(s,now).items[0]).toMatchObject({owned:true,blocked:'already_owned'});
  expect(setIdentity(s,'title',first.id)).toMatchObject({ok:true});
});
test('出口审计仅快照，不把技能书视为铜钱或未锻神兵视为可强化资产',()=>{
  const s=setup();s.heroes.zhangfei.level=1;const snapshot=structuredClone(s);
  const q=coinOutletSnapshot(freeze(structuredClone(s)),['zhangfei','zhangfei','unknown'],5,false);
  expect(q).toMatchObject({coins:s.coins,levelTargets:1,artifactLevelRemaining:0,artifactGradeRemaining:0,skillCoinCost:0,skillNextBooks:4});
  expect(q.gearRemaining).toBeGreaterThan(q.gearPolicyRemaining);
  expect(s).toEqual(snapshot);
});

test('主力等级尚未达到当前上限，额外保留准确铜钱，换阵后重取报价',()=>{
  const s=setup();
  s.heroes.zhangfei.level=29;
  const reserve=COIN_COLLECTION_RESERVE+levelUpCost(29);
  expect(coinCollectionStatus(s,now)).toMatchObject({baseReserve:COIN_COLLECTION_RESERVE,growthReserve:levelUpCost(29),reserve});
  expect(buyCoinCollection(s,first.id,now)).toEqual({ok:false,reason:'reserve'});
  s.coins=reserve+first.price;
  const r=buyCoinCollection(s,first.id,now);if(!r.ok)throw new Error(r.reason);
  expect(r.save.coins).toBe(reserve);
  s.formation=['zhangfei','zhangfei',null,null,null];
  expect(coinCollectionStatus(s,now).growthReserve).toBe(levelUpCost(29));
  s.formation=['zhaoyun',null,null,null,null];
  expect(coinCollectionStatus(s,now).growthReserve).toBe(0);
});
