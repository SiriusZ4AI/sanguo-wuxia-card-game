import {expect,it} from 'vitest';
import { collectionBonus, collectionProgress } from '../src/core/collection';
import { exchangeCurrency, exchangeQuote, EXCHANGE, recyclableHeroShards } from '../src/core/exchange';
import { redeemExpeditionMaterials } from '../src/core/expedition';
import { newSave } from '../src/core/save';
import { HEROES } from '../src/core/data';
import { playerFormation } from '../src/core/battle';
import { powerOf } from '../src/core/progression';

it('收集取每条最高档并相加；界面、战力和实战共享同一加成',()=>{
  const s=newSave(0);
  const a=playerFormation(s);
  expect(collectionBonus(s)).toEqual({atk:0,hp:0});
  for(const {id} of HEROES) s.heroes[id]??={id,level:1,shards:0};
  expect(collectionProgress(s).find(r=>r.metric==='owned')).toMatchObject({value:36,current:{target:36},next:null,remaining:0});
  const bonus=collectionBonus(s),b=playerFormation(s);
  expect(bonus).toEqual({atk:0.007,hp:0.007});
  expect(b[0].atk).toBe(Math.round(a[0].atk*(1+bonus.atk)));
  expect(b[0].hp).toBe(Math.round(a[0].hp*(1+bonus.hp)));
  const unit=s.heroes[s.formation[0]!];
  expect(powerOf(unit,s.artifacts,bonus)).toBeGreaterThan(powerOf(unit,s.artifacts));
  s.heroes.zhangfei.star=5;
  expect(collectionProgress(s).find(r=>r.metric==='stars')).toMatchObject({value:5,remaining:3});
});
it('拒绝负数、小数、超批、钱不够；买入再卖出不可套利，老兑换同价',()=>{
  const s=newSave(0);
  for(const n of [0,-1,0.5,Infinity,EXCHANGE.maxUnitsPerTrade+1]) expect(exchangeQuote(s,'buy-artifact-material',n)).toMatchObject({ok:false,reason:'invalid_units'});
  expect(exchangeQuote({...s,coins:0},'buy-artifact-material')).toMatchObject({ok:false,reason:'insufficient_balance'});
  for(const [buy,sell,balance] of [
    ['buy-artifact-material','sell-artifact-material','coins'],
    ['buy-artifact-shard','sell-artifact-shard','ingots'],
    ['buy-choice-shard','sell-choice-shard','ingots'],
  ] as const){
    const b=exchangeCurrency(s,buy,2);
    if(!b.ok)throw Error(b.reason);
    const a=exchangeCurrency(b.save,sell,b.received);
    if(!a.ok)throw Error(a.reason);
    expect(a.save[balance]).toBeLessThan(s[balance]);
    if(balance==='coins')expect(redeemExpeditionMaterials(b.save,b.received)?.coins).toBe(a.save.coins);
  }
  expect(exchangeQuote({...s,artifactShards:Number.MAX_SAFE_INTEGER},'buy-artifact-shard')).toMatchObject({ok:false,reason:'overflow'});
  expect(s.expedition.materials).toBe(0);
});
it('未满星不能分解，满星也保留尚未完成突破所需碎片',()=>{
  const s=newSave(0),id='zhangfei';
  s.heroes[id].shards=139;
  expect(exchangeQuote(s,'recycle-hero-shard',1,id)).toMatchObject({ok:false,reason:'max_star_required'});
  s.heroes[id].star=5;
  expect(recyclableHeroShards(s,id)).toBe(4);
  expect(exchangeQuote(s,'recycle-hero-shard',1,id)).toMatchObject({ok:false,reason:'insufficient_balance'});
  s.heroes[id].shards=140;
  const r=exchangeCurrency(s,'recycle-hero-shard',1,id);
  if(!r.ok)throw Error(r.reason);
  expect(r.save.heroes[id].shards).toBe(135);
  expect(r.save.shardChoice).toBe(1);
});
