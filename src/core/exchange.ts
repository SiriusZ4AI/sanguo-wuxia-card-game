import config from '../../config/exchange.json';
import awakeningConfig from '../../config/awakening.json';
import { awakeningRank, BASE_AWAKENING } from './awakening';
import { MAX_STAR, starOf } from './stars';
import type { SaveData } from './types';

export const EXCHANGE = config;
type Currency = 'coins'|'ingots'|'artifactMaterials'|'artifactShards'|'shardChoice'|'heroShards';
export const legacyMaterialSellRate = config.routes.find(r=>r.id==='sell-artifact-material')!.reward;

export function recyclableHeroShards(save:SaveData,id:string) {
  if (!Object.hasOwn(save.heroes,id)) return 0;
  const hero=save.heroes[id];
  if(starOf(hero)<MAX_STAR) return 0;
  const reserved=awakeningConfig.ranks.slice(awakeningRank(hero)-BASE_AWAKENING).reduce((n,row)=>n+row.shards,0);
  return Math.max(0,hero.shards-reserved);
}
function balance(save:SaveData,c:Currency,heroId?:string):number {
  if(c==='heroShards') return heroId?recyclableHeroShards(save,heroId):0;
  if(c==='artifactMaterials') return save.expedition.materials;
  return save[c];
}
const fail=(reason:'unknown_route'|'invalid_units'|'max_star_required'|'insufficient_balance'|'overflow')=>({ok:false,reason} as const);

export function exchangeQuote(save:SaveData,id:string,units=1,heroId?:string) {
  const route=config.routes.find(r=>r.id===id);
  if(!route)return fail('unknown_route');
  if(!Number.isSafeInteger(units)||units<1||units>config.maxUnitsPerTrade)return fail('invalid_units');
  const from=route.from as Currency, to=route.to as Exclude<Currency,'heroShards'>;
  if(from==='heroShards' && (!heroId||!Object.hasOwn(save.heroes,heroId)||starOf(save.heroes[heroId])<MAX_STAR)) return fail('max_star_required');
  const available=balance(save,from,heroId);
  const received=route.reward*units,spent=route.cost*units;
  const destination=balance(save,to);
  if(!Number.isSafeInteger(available)||available<spent)return fail('insufficient_balance');
  if(!Number.isSafeInteger(destination)||!Number.isSafeInteger(destination+received)||destination<0)return fail('overflow');
  return {ok:true,from,to,spent,received,heroId} as const;
}
export function exchangeCurrency(save:SaveData,id:string,units=1,heroId?:string) {
  const quote=exchangeQuote(save,id,units,heroId);
  if(!quote.ok)return quote;
  const {from,to,spent,received}=quote;
  const next={...save,expedition:{...save.expedition}};
  if(from==='heroShards'&&heroId) next.heroes={...save.heroes,
    [heroId]:{...save.heroes[heroId],shards:save.heroes[heroId].shards-spent}};
  else if(from==='artifactMaterials') next.expedition.materials-=spent;
  else if(from!=='heroShards') next[from]-=spent;
  if(to==='artifactMaterials')next.expedition.materials+=received;
  else next[to]+=received;
  return {...quote,save:next};
}

/** Existing 5:1 route is the only exit. Never consume future awakening costs. */
export function shardRecycleStatus(save: SaveData, heroId: string) {
  const route = config.routes.find(r => r.id === 'recycle-hero-shard')!;
  const hero = Object.hasOwn(save.heroes, heroId) ? save.heroes[heroId] : undefined;
  const maxStar = !!hero && starOf(hero) >= MAX_STAR;
  const available = recyclableHeroShards(save, heroId);
  const maxTradeUnits = Math.min(Math.floor(available / route.cost), config.maxUnitsPerTrade);
  return { maxStar, available, reserved: maxStar ? hero.shards - available : 0,
    cost: route.cost, reward: route.reward, maxTradeUnits, canRecycle: maxTradeUnits > 0 };
}

export function recycleFullStarShards(save: SaveData, heroId: string, units: number, expectedAvailable: number) {
  if (shardRecycleStatus(save, heroId).available !== expectedAvailable) return { ok: false, reason: 'stale' } as const;
  return exchangeCurrency(save, 'recycle-hero-shard', units, heroId);
}
