import config from '../../config/world-channel.json';
import { AI_ROSTER } from './ai-roster';
import { todayKey } from './day-key';
import type { SaveData } from './types';

export const WORLD_CHANNEL = config;
const DAY = 86_400_000;
const RUMORS = 2, CHATS = 4, SPEAKERS = CHATS + 2;
const copy = [...config.editions.flatMap(e=>[...e.rumors,...e.chats]),
  ...config.milestones.flatMap(m=>[...m.congratulations,...m.challenges])];
if (config.editions.length < 2 || config.editions.some(e=>e.rumors.length!==RUMORS || e.chats.length!==CHATS) ||
    config.milestones[0]?.id!=='start' || config.milestones.some(m=>m.congratulations.length<2 || m.challenges.length<2) ||
    new Set(config.editions.map(e=>e.id)).size!==config.editions.length ||
    new Set(config.milestones.map(m=>m.id)).size!==config.milestones.length ||
    new Set(copy).size!==copy.length || copy.some(text=>!text.trim()) || AI_ROSTER.length<SPEAKERS*2) {
  throw new Error('世界频道文案配置无效');
}

function civilDay(key: unknown) {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return NaN;
  const d = new Date(key+'T00:00:00Z');
  return Number.isFinite(+d) && d.toISOString().slice(0,10)===key ? +d/DAY : NaN;
}

/** Cosmetic-only: an invalid watermark must never prevent recovering a legacy save. */
export function restoreWorldChannelDate(raw: unknown): string {
  return typeof raw === 'string' && Number.isFinite(civilDay(raw)) ? raw : '';
}

type ChannelSave = Pick<SaveData,'createdAt'|'worldChannelDate'|'clearedStages'|'towerCleared'>;
export type WorldChannelReason = 'locked_stage' | 'clock';
export interface WorldMessage {
  id:string;
  kind:'rumor'|'chat'|'progress';
  tone:'report'|'banter'|'congratulation'|'challenge';
  author:{id:string;name:string;simulated:boolean};
  text:string;
}
const bulletin={id:'system',name:'江湖传闻',simulated:false};

function calendar(save:ChannelSave,now:number) {
  const today=todayKey(now);
  const genesis=todayKey(save.createdAt);
  const seen=restoreWorldChannelDate(save.worldChannelDate);
  const blocked=!Number.isFinite(civilDay(today)) || !Number.isFinite(civilDay(genesis)) ||
    now<save.createdAt || today<seen;
  return { date:blocked?seen:today, today, genesis, clockBlocked:blocked,
    unlocked:save.clearedStages.includes(config.unlockStage) };
}

function savedMilestone(save:ChannelSave) {
  const stages=new Set(save.clearedStages);
  return [...config.milestones].reverse().find(m => m.stage ? stages.has(m.stage)
    : m.tower>0 ? (save.towerCleared ?? 0)>=m.tower : m.id==='start') ?? config.milestones[0];
}

/** No RNG consumption, no persisted messages, no rewards. */
export function worldChannelStatus(save:ChannelSave,now=Date.now()) {
  const {date,genesis,clockBlocked,unlocked}=calendar(save,now);
  const age=Math.max(0,civilDay(date)-civilDay(genesis));
  const milestone=savedMilestone(save);
  const reason:WorldChannelReason|null=!unlocked?'locked_stage':clockBlocked?'clock':null;
  const base={label:config.label,unlocked,unlockStage:config.unlockStage,clockBlocked,reason,
    date:date||null,day:Number.isFinite(age)?age+1:null,hasRedDot:false,limit:RUMORS+SPEAKERS,
    milestone:{id:milestone.id,label:milestone.label}};
  if (!unlocked || !Number.isFinite(age)) return {...base, theme:null, messages:[] as WorldMessage[]};
  // Stable for this save. Six adjacent distinct names, advancing six places per civil day.
  const origin = Math.floor(save.createdAt) >>> 0;
  const seed=(origin ^ (origin >>> 16)) >>> 0;
  const edition=config.editions[(seed+age)%config.editions.length];
  const offset=(seed+age*SPEAKERS)%AI_ROSTER.length;
  const authors=Array.from({length:SPEAKERS},(_,i)=>({...AI_ROSTER[(offset+i)%AI_ROSTER.length],simulated:true}));
  const messages:WorldMessage[]=[];
  for(let i=0;i<RUMORS;i++) {
    messages.push({id:date+':'+edition.id+':rumor:'+i,kind:'rumor',tone:'report',author:{...bulletin},text:edition.rumors[i]});
    for(let j=0;j<CHATS/RUMORS;j++){
      const k=i*CHATS/RUMORS+j;
      messages.push({id:date+':'+edition.id+':chat:'+k,kind:'chat',tone:'banter',author:authors[k],text:edition.chats[k]});
    }
  }
  for(const [i, pool] of [milestone.congratulations,milestone.challenges].entries()){
    const k=(seed+age)%pool.length;
    messages.push({id:date+':'+milestone.id+':progress:'+i+':'+k,kind:'progress',
      tone:i===0?'congratulation':'challenge',author:authors[CHATS+i],text:pool[k]});
  }
  return {...base,theme:edition.theme,messages};
}

/** Persist only date advancement on opening; repeated opens and pure reads do not write. */
export function visitWorldChannel(save:SaveData,now=Date.now()) {
  const {today,unlocked,clockBlocked}=calendar(save,now);
  if (!unlocked) return {ok:false,reason:'locked_stage'} as const;
  if (clockBlocked) return {ok:false,reason:'clock'} as const;
  if (today===save.worldChannelDate) return {ok:true,save,changed:false} as const;
  return {ok:true,save:{...save,worldChannelDate:today},changed:true} as const;
}
