import config from '../../config/guild.json';
import { AI_ROSTER } from './ai-roster';
import { todayKey } from './day-key';
import type { SaveData } from './types';

type Currency = 'coins' | 'ingots';
type Material = 'skillBooks' | 'shardChoice' | 'artifactShards';
type Donation = { id:string; currency:Currency; cost:number; guildCoins:number; contribution:number; level:number };
type Offer = { id:string; name:string; level:number; cost:number; item:Material; quantity:number };
const donations = config.donations as readonly Donation[];
const shelf = config.shelf as readonly Offer[];
const membership = config.memberIds.map(id => AI_ROSTER.find(npc => npc.id === id)!);
const count = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
const positive = (n: unknown): n is number => count(n) && n > 0;
const unique = (list: readonly string[]) => list.length === new Set(list).size;
if (membership.some(npc=>!npc) || !unique(config.memberIds) || config.levels[0] !== 0 ||
    config.levels.some((xp,i)=> !count(xp) || (i>0 && xp<=config.levels[i-1])) ||
    !positive(config.npc.daysPerStep) || !positive(config.npc.variety) || !positive(config.npc.base) || !count(config.npc.growthCap) ||
    !unique(donations.map(d=>d.id)) || !unique(shelf.map(s=>s.id)) ||
    donations.some(d=>!['coins','ingots'].includes(d.currency) || ![d.cost,d.guildCoins,d.contribution,d.level].every(positive) || d.level>config.levels.length) ||
    shelf.some(s=>!['skillBooks','shardChoice','artifactShards'].includes(s.item) || ![s.cost,s.quantity,s.level].every(positive) || s.level>config.levels.length)) {
  throw new Error('军团配置无效');
}
export const GUILD = config;
const DAY = 86400000;
function dayNumber(key: unknown): number {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return NaN;
  const d = new Date(key+'T00:00:00Z');
  return Number.isFinite(+d) && d.toISOString().slice(0,10) === key ? +d/DAY : NaN;
}
function monday(date: string) {
  const n = dayNumber(date);
  return new Date((n - ((n+3)%7+7)%7)*DAY).toISOString().slice(0,10);
}
export interface GuildProgress {
  joined: string; date: string; week: string; revision: number;
  coins: number; contribution: number; npcXp: number;
  donated: string[]; bought: string[];
}
export type GuildQuote = { date: string; revision: number };
function validIds(list: unknown, defs: readonly {id:string}[]): list is string[] {
  return Array.isArray(list) && unique(list) && list.every(id=>defs.some(def=>def.id===id));
}
export function restoreGuild(raw: unknown): GuildProgress | null {
  if (raw == null) return null;
  if (typeof raw !== 'object' || Array.isArray(raw)) throw new Error('军团存档无效');
  const {joined,date,week,revision,coins,contribution,npcXp,donated,bought}=raw as GuildProgress;
  if (!Number.isFinite(dayNumber(joined)) || !Number.isFinite(dayNumber(date)) || joined>date || week!==monday(date) ||
      ![revision,coins,contribution,npcXp].every(count) || !validIds(donated,donations) || !validIds(bought,shelf)) throw new Error('军团存档无效');
  return {joined,date,week,revision,coins,contribution,npcXp,donated:[...donated],bought:[...bought]};
}

function members(createdAt: number, date: string) {
  const today = dayNumber(date);
  const age = Math.max(0,today-dayNumber(todayKey(createdAt)));
  const {base,variety,daysPerStep,growthCap}=config.npc;
  const growth = Math.min(growthCap,Math.floor(age/daysPerStep));
  return membership.map((npc,i)=>{
    // Stable cast and per-day variation, independent of player spending, roster and power.
    const mixed = (Math.imul(today+i+1,0x045d9f3b) ^ Math.imul(i+13,0x27d4eb2d)) >>> 0;
    return {...npc, contribution:base+growth+(mixed%variety)};
  });
}

function projection(save: SaveData, now: number) {
  const date=todayKey(now), old=save.guild;
  const clockBlocked=!Number.isFinite(dayNumber(date)) || now<save.createdAt || date<(old?.date ?? '');
  const cast = members(save.createdAt, clockBlocked ? old?.date ?? todayKey(save.createdAt) : date);
  const npcToday = cast.reduce((sum,member)=>sum+member.contribution,0);
  const week=clockBlocked ? old?.week ?? null : monday(date);
  const ledger = !old || clockBlocked || date===old.date ? old : {
    ...old,date,week:week!,npcXp:old.npcXp+npcToday,donated:[],bought:week===old.week?old.bought:[],
  };
  return {date,week,ledger,clockBlocked,cast,npcToday,unlocked:save.clearedStages.includes(config.unlockStage)};
}

function rank(ledger: GuildProgress | null) {
  const xp=(ledger?.contribution ?? 0)+(ledger?.npcXp ?? 0);
  const index=config.levels.findIndex(floor=>floor>xp);
  const level=index<0?config.levels.length:index;
  return {xp,level,nextXp:config.levels[level] ?? null};
}
export function guildStatus(save: SaveData, now = Date.now()) {
  const p=projection(save,now), ledger=p.ledger, {level,xp,nextXp}=rank(ledger);
  const common=!p.unlocked?'locked_stage':p.clockBlocked?'clock':!ledger?'not_joined':null;
  return {
    name:config.name,unlocked:p.unlocked,joined:!!ledger,clockBlocked:p.clockBlocked,week:p.week,
    members:p.cast,npcToday:p.npcToday,xp,level,nextXp,npcXp:ledger?.npcXp ?? 0,contribution:ledger?.contribution ?? 0,
    guildCoins:ledger?.coins ?? 0,hasRedDot:false,
    quote:!common && ledger?{date:p.date,revision:ledger.revision}:null,
    donations:donations.map(d=>({...d,reason:common ?? (level<d.level?'level':ledger?.donated.includes(d.id)?'daily_limit':save[d.currency]<d.cost?'balance':null)})),
    shelf:shelf.map(s=>({...s,reason:common ?? (level<s.level?'level':ledger?.bought.includes(s.id)?'weekly_limit':(ledger?.coins ?? 0)<s.cost?'balance':null)})),
  };
}
export function joinGuild(save: SaveData, now = Date.now()) {
  const p=projection(save,now);
  if (!p.unlocked) return {ok:false,reason:'locked_stage'} as const;
  if (p.clockBlocked) return {ok:false,reason:'clock'} as const;
  if (save.guild) return {ok:false,reason:'already_joined'} as const;
  const guild:GuildProgress={joined:p.date,date:p.date,week:p.week!,revision:0,coins:0,contribution:0,npcXp:p.npcToday,donated:[],bought:[]};
  return {ok:true,save:{...save,guild}} as const;
}
export function visitGuild(save: SaveData, now = Date.now()) {
  const p=projection(save,now);
  if (!p.unlocked || p.clockBlocked || !p.ledger || save.guild===p.ledger) return {save,changed:false} as const;
  return {save:{...save,guild:p.ledger}, changed:true} as const;
}

type ActionReason='locked_stage'|'clock'|'not_joined'|'stale'|'unknown_id'|'level'|'balance'|'daily_limit'|'weekly_limit';
type ActionFailure={ok:false;reason:ActionReason};
function check(save:SaveData,quote:GuildQuote,now:number) {
  const p=projection(save,now);
  if (!p.unlocked) return {ok:false,reason:'locked_stage'} as const;
  if (p.clockBlocked) return {ok:false,reason:'clock'} as const;
  if (!p.ledger) return {ok:false,reason:'not_joined'} as const;
  if (p.date!==quote?.date || p.ledger.revision!==quote?.revision) return {ok:false,reason:'stale'} as const;
  return {ok:true,ledger:p.ledger,level:rank(p.ledger).level} as const;
}
export function donateGuild(save:SaveData,id:string,quote:GuildQuote,now=Date.now()) {
  const checked=check(save,quote,now);
  if (!checked.ok) return checked;
  const {ledger,level}=checked;
  const d=donations.find(x=>x.id===id);
  if (!d) return {ok:false,reason:'unknown_id'} as const satisfies ActionFailure;
  if (level<d.level) return {ok:false,reason:'level'} as const;
  if (ledger.donated.includes(id)) return {ok:false,reason:'daily_limit'} as const;
  if (save[d.currency]<d.cost) return {ok:false,reason:'balance'} as const;
  const guild={...ledger,revision:ledger.revision+1,coins:ledger.coins+d.guildCoins,
    contribution:ledger.contribution+d.contribution,donated:[...ledger.donated,id]};
  return {ok:true,save:{...save,[d.currency]:save[d.currency]-d.cost,guild},
    receipt:{id,currency:d.currency,cost:d.cost,guildCoins:d.guildCoins,contribution:d.contribution}} as const;
}
export function buyGuild(save:SaveData,id:string,quote:GuildQuote,now=Date.now()) {
  const checked=check(save,quote,now);
  if (!checked.ok) return checked;
  const {ledger,level}=checked;
  const s=shelf.find(x=>x.id===id);
  if (!s) return {ok:false,reason:'unknown_id'} as const satisfies ActionFailure;
  if (level<s.level) return {ok:false,reason:'level'} as const;
  if (ledger.bought.includes(id)) return {ok:false,reason:'weekly_limit'} as const;
  if (ledger.coins<s.cost) return {ok:false,reason:'balance'} as const;
  const guild={...ledger,revision:ledger.revision+1,coins:ledger.coins-s.cost,bought:[...ledger.bought,id]};
  return {ok:true,save:{...save,[s.item]:save[s.item]+s.quantity,guild},receipt:{id,item:s.item,quantity:s.quantity,cost:s.cost}} as const;
}
