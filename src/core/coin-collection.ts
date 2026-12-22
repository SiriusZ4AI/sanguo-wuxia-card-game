import { heroLevelCap } from './hero-level';
import { levelUpCostTo } from './progression';
import { HERO_BY_ID, STAGES } from './data';
import { newShopState } from './shop';
import type { SaveData } from './types';

export const COIN_COLLECTION_AGE_MS = 14 * 86400000;
export const COIN_COLLECTION_RESERVE = 1_000_000;
export const COIN_COLLECTION_CHAPTER = 4;

// Cosmetic receipts use namespaced IDs in the existing shop ownership arrays,
// never simulated recharge counters or the achievement ledger.
export const COIN_COLLECTION = [
  {id:'coin-archive-river',kind:'title',name:'听江藏书客',price:160000,description:'一卷江声，半窗灯火。'},
  {id:'coin-archive-bamboo',kind:'frame',name:'墨竹描金',price:240000,color:'#92a887',description:'墨竹暗底，细金边。'},
  {id:'coin-archive-night',kind:'title',name:'临江夜游',price:320000,description:'夜泊江畔，携友论剑。'},
  {id:'coin-archive-porcelain',kind:'frame',name:'青瓷流光',price:400000,color:'#77b8b6',description:'青瓷釉色与窄金纹。'},
  {id:'coin-archive-sails',kind:'title',name:'千帆尽览',price:520000,description:'行遍江湖，珍藏所见。'},
  {id:'coin-archive-stars',kind:'frame',name:'星河描金',price:640000,color:'#a8a0dc',description:'深蓝星辉与细金边。'},
] as const;
export type CoinCollectionDef = typeof COIN_COLLECTION[number];
export type CoinCollectionReason = 'unknown_item'|'already_owned'|'not_unlocked'|'invalid_balance'|'insufficient_coins'|'reserve';
export function ownsCoinCollection(save: SaveData, def: CoinCollectionDef): boolean {
  const owned = def.kind==='title' ? save.shop?.titles : save.shop?.frames;
  return Array.isArray(owned) && owned.includes(def.id);
}
function gates(save: SaveData, now: number) {
  const chapterCleared = STAGES.filter(s=>s.chapter<=COIN_COLLECTION_CHAPTER).every(s=>save.clearedStages.includes(s.id));
  const oldEnough = Number.isFinite(save.createdAt) && Number.isFinite(now) && now-save.createdAt>=COIN_COLLECTION_AGE_MS;
  return {chapterCleared,oldEnough,unlocked:chapterCleared&&oldEnough};
}
// In addition to a cash cushion, leave enough for the actual deployed heroes to
// reach today's chapter-gated level cap. No claim about tomorrow's unlocks.
function reserveQuote(save: SaveData) {
  const cap=heroLevelCap(save), ids=[...new Set(save.formation.slice(0,5))].filter((id):id is string=>typeof id==='string'&&HERO_BY_ID.has(id)&&Object.hasOwn(save.heroes,id));
  const growth=ids.reduce((sum,id)=>sum+levelUpCostTo(save.heroes[id].level,cap),0);
  return {baseReserve:COIN_COLLECTION_RESERVE,growthReserve:growth,reserve:COIN_COLLECTION_RESERVE+growth};
}
function reason(save: SaveData, def: CoinCollectionDef, unlocked: boolean, reserve: number): CoinCollectionReason|null {
  if (ownsCoinCollection(save,def)) return 'already_owned';
  if (!unlocked) return 'not_unlocked';
  if (!Number.isSafeInteger(save.coins) || save.coins<0) return 'invalid_balance';
  if (save.coins<def.price) return 'insufficient_coins';
  if (save.coins-def.price<reserve) return 'reserve';
  return null;
}
/** Every object is cosmetic, once per save, no time-limited rotation or red dots.
 * A reserve is a purchase eligibility check only, not locked money. */
export function coinCollectionStatus(save: SaveData, now = Date.now()) {
  const eligibility=gates(save,now), reserves=reserveQuote(save), valid=Number.isSafeInteger(save.coins)&&save.coins>=0;
  const items=COIN_COLLECTION.map(def=>{
    const owned=ownsCoinCollection(save,def), blocked=reason(save,def,eligibility.unlocked,reserves.reserve);
    return {...def,owned,remaining:owned?0:1,blocked,canBuy:blocked===null,
      after:valid&&save.coins>=def.price?save.coins-def.price:null,
      reserveShortfall:valid?Math.max(0,reserves.reserve+def.price-save.coins):null};
  });
  return {...eligibility,coins:save.coins,...reserves,
    unlockChapter:COIN_COLLECTION_CHAPTER,ageMs:COIN_COLLECTION_AGE_MS,
    ownedCount:items.filter(i=>i.owned).length,total:items.length,items};
}
export type CoinCollectionPurchase = {ok:true;save:SaveData;receipt:{id:string;cost:number;kind:'title'|'frame'}}|
  {ok:false;reason:CoinCollectionReason};
/** Requote at confirmation; never automatically wear or give power/recharge/ingot credit. */
export function buyCoinCollection(save: SaveData, id: string, now=Date.now()): CoinCollectionPurchase {
  const def=COIN_COLLECTION.find(d=>d.id===id);
  if (!def) return {ok:false,reason:'unknown_item'};
  const blocked=reason(save,def,gates(save,now).unlocked,reserveQuote(save).reserve);
  if (blocked) return {ok:false,reason:blocked};
  const shop=save.shop??newShopState(), key=def.kind==='title'?'titles':'frames';
  return {ok:true,save:{...save,coins:save.coins-def.price,shop:{...shop,[key]:[...shop[key],def.id]}},
    receipt:{id:def.id,cost:def.price,kind:def.kind}};
}
