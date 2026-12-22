import { expect, test } from 'vitest';
import { newSave } from '../src/core/save';
import { refinementReserveQuote } from '../src/core/refinement-reserve';
import { startRefinement, settleRefinement, REFINEMENT } from '../src/core/refinement';
import { MAX_ARTIFACT_STAR } from '../src/core/artifact';
import type { SaveData } from '../src/core/types';

const focus = {heroId:'zhangfei',artifactId:'iron_blade'};
function setup(star=0, materials=9): SaveData {
  const s=newSave(0);
  s.formation=['zhangfei',null,null,null,null];
  s.clearedStages=[REFINEMENT.unlockStage];
  s.artifacts.owned.iron_blade=true;
  s.artifacts.equippedByHero.zhangfei='iron_blade';
  s.artifacts.stars.iron_blade=star;
  s.expedition.materials=materials;
  s.coins=100000;
  s.artifactShards=100;
  return s;
}
function freeze<T>(obj:T):T {
  if (obj && typeof obj==='object'&&!Object.isFrozen(obj)) {
    Object.values(obj).forEach(freeze);
    Object.freeze(obj);
  }
  return obj;
}
test('刚好保住下一星，三星不足扩大；过界则升级警告',()=>{
  const s=setup();
  const q=refinementReserveQuote(freeze(structuredClone(s)),1,focus);
  expect(q).toMatchObject({attempts:1,cost:{artifactMaterials:4,coins:1800},after:{artifactMaterials:5,coins:98200},affordable:true,warning:'larger_shortfall',
    target:{heroId:'zhangfei',artifactId:'iron_blade',nextStar:{required:5,missingBefore:0,missingAfter:0,warning:'none'},
      threeStar:{required:25,missingBefore:16,missingAfter:20,warning:'larger_shortfall'}}});
  s.expedition.materials=8;
  expect(refinementReserveQuote(s,1,focus)).toMatchObject({warning:'loses_coverage',target:{nextStar:{missingBefore:0,missingAfter:1,warning:'loses_coverage'}}});
  s.expedition.materials=4;
  expect(refinementReserveQuote(s,1,focus)).toMatchObject({warning:'larger_shortfall',target:{nextStar:{missingBefore:1,missingAfter:5}}});
});
test('连洗逐次价格相加，跨三星边界，不藏下一星仍够的事实',()=>{
  const s=setup(0,30);
  expect(refinementReserveQuote(s,1,focus)).toMatchObject({warning:'none',target:{threeStar:{missingAfter:0}}});
  expect(refinementReserveQuote(s,2,focus)).toMatchObject({cost:{artifactMaterials:8,coins:3600},after:{artifactMaterials:22},warning:'loses_coverage',
    target:{nextStar:{missingAfter:0},threeStar:{missingBefore:0,missingAfter:3,warning:'loses_coverage'}}});
  expect(refinementReserveQuote(s,8,focus)).toMatchObject({affordable:false,missing:{artifactMaterials:2},after:null,warning:'none',target:{nextStar:{missingAfter:null}}});
  s.coins=1799;
  expect(refinementReserveQuote(s,1,focus)).toMatchObject({affordable:false,after:null,missing:{coins:1}});
  for(const n of [0,-1,0.5,Infinity,NaN,Number.MAX_SAFE_INTEGER]) expect(()=>refinementReserveQuote(s,n,focus)).toThrow(RangeError);
});
test('无实际主力、离阵明确 none；占用不抢、满星不虚构新目标',()=>{
  const s=setup(MAX_ARTIFACT_STAR,100);
  expect(refinementReserveQuote(s,1,focus)).toMatchObject({target:null,warning:'none',targetSource:'none'});
  expect(refinementReserveQuote(s,1)).toMatchObject({target:null,warning:'none'});
  s.artifacts.stars.iron_blade=1;
  s.formation=[null,null,null,null,null];
  expect(refinementReserveQuote(s,1)).toMatchObject({target:null});
  s.formation=['zhaoyun',null,null,null,null];
  expect(refinementReserveQuote(s,1,focus)).toMatchObject({target:null});
  expect(refinementReserveQuote(s,1,{heroId:'zhaoyun',artifactId:'iron_blade'})).toMatchObject({target:null});
});
test('已锻已装备优先；未锻含锻造成本；三星已达只保护下一星',()=>{
  const s=setup(0,12);
  expect(refinementReserveQuote(s,1)).toMatchObject({targetSource:'main_advisory',target:{artifactId:'iron_blade',owned:true}});
  s.artifacts.owned={};s.artifacts.equippedByHero={};s.artifacts.stars={};
  expect(refinementReserveQuote(s,1,focus)).toMatchObject({target:{owned:false,nextStar:{required:11,includesForge:true,missingAfter:3},threeStar:{required:31}}});
  const three=setup(3,20);
  expect(refinementReserveQuote(three,2,focus)).toMatchObject({target:{threeStar:{reached:true,required:0,missingAfter:0,warning:'none'}}});
});
test('实际付费和报价一致；有警告也不阻止原交易，保留原保证机制',()=>{
  const s=setup(0,8);
  const before=JSON.stringify(s);
  const q=refinementReserveQuote(s,1,focus);
  expect(q.warning).not.toBe('none');
  expect(JSON.stringify(s)).toBe(before);
  const worn={heroId:'zhaoyun',slot:'weapon'};
  const out=startRefinement(s,worn,()=>0);
  expect(out.ok).toBe(true);
  if (!out.ok) throw new Error(out.reason);
  expect(s.expedition.materials).toBe(q.after!.artifactMaterials);
  expect(s.coins).toBe(q.after!.coins);
  expect(settleRefinement(s,worn,out.status.pending!.id,'keep').ok).toBe(true);
  expect(s.artifacts.stars.iron_blade).toBe(0);
});
test('默认顾问优先已装备；显式自选不被改目标，未投入专属与占用通用均不冒充当前投入',()=>{
  const s=setup(2,100);
  s.heroes.guanyu={id:'guanyu',level:12,shards:0};
  s.formation=['guanyu','zhangfei',null,null,null];
  expect(refinementReserveQuote(s,1).target).toMatchObject({heroId:'zhangfei',artifactId:'iron_blade'});
  const guan={heroId:'guanyu',artifactId:'sig_guanyu'};
  expect(refinementReserveQuote(s,1,guan)).toMatchObject({targetSource:'session_focus',target:guan});
  s.artifacts.stars.iron_blade=MAX_ARTIFACT_STAR;
  expect(refinementReserveQuote(s,1,focus)).toMatchObject({target:null,warning:'none'});
  expect(refinementReserveQuote(s,1)).toMatchObject({targetSource:'main_advisory',target:guan});
});
