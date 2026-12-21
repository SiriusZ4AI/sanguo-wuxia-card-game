import {expect,test} from 'vitest';
import {AI_ROSTER} from '../src/core/ai-roster';
import {exportSaveCode,importSaveCode,migrateSave,newSave} from '../src/core/save';
import {restoreWorldChannelDate,visitWorldChannel,worldChannelStatus,WORLD_CHANNEL} from '../src/core/world-channel';

const local=(month:number,day:number,hour=12)=>+new Date(2026,month-1,day,hour);
const started=local(12,10);
const open = () => ({...newSave(started),clearedStages:[WORLD_CHANNEL.unlockStage]});
const viewAt = local(12,21);

test('过 1-3 解锁，纯读一次给两传闻、四闲聊、两条进度话语，不出现真人或奖励暗示',()=>{
  const locked=newSave(started);
  expect(worldChannelStatus(locked,viewAt)).toMatchObject({unlocked:false,reason:'locked_stage',messages:[],hasRedDot:false});
  expect(visitWorldChannel(locked,viewAt)).toEqual({ok:false,reason:'locked_stage'});
  const save=open(),before=structuredClone(save);
  const got=worldChannelStatus(save,viewAt);
  expect(got).toMatchObject({unlocked:true,label:'单机模拟 · 非真实玩家',day:12,limit:8,hasRedDot:false});
  expect(got.messages.map(r=>r.kind)).toEqual(['rumor','chat','chat','rumor','chat','chat','progress','progress']);
  expect(got.messages.slice(-2).map(r=>r.tone)).toEqual(['congratulation','challenge']);
  const talkers=got.messages.filter(r=>r.author.simulated).map(r=>r.author);
  expect(new Set(talkers.map(n=>n.id)).size).toBe(6);
  for(const n of talkers)expect(AI_ROSTER.find(row=>row.id===n.id)?.name).toBe(n.name);
  expect(new Set(got.messages.map(r=>r.id)).size).toBe(8);
  expect(save).toEqual(before);
});

test('设备本地午夜才换刊；主题池八天轮转、不累加历史；十二小时内，同进度同文本',()=>{
  const save=open();
  const evening=worldChannelStatus(save,local(12,21,23));
  const noon=worldChannelStatus(save,local(12,21));
  expect(evening).toEqual(noon);
  const tomorrow=worldChannelStatus(save,local(12,22,0));
  expect(tomorrow.date).toBe('2026-12-22');
  expect(tomorrow.theme).not.toBe(noon.theme);
  const editions=Array.from({length:8},(_,i)=>worldChannelStatus(save,local(12,21+i)));
  expect(new Set(editions.map(e=>e.theme)).size).toBe(8);
  expect(new Set(editions.flatMap(e=>e.messages.slice(0,6).map(r=>r.text))).size).toBe(48);
  expect(worldChannelStatus(save,local(12,29)).messages.slice(0,6).map(r=>r.text)).toEqual(noon.messages.slice(0,6).map(r=>r.text));
});

test('里程碑只替换末两条，新增钱包、战力、领取和充值状态都不改报纸',()=>{
  const save=open();
  const base=worldChannelStatus(save,viewAt);
  const corresponding={...save,clearedStages:[...save.clearedStages,'4-8'],coins:7777,ingots:2222,heroes:{}};
  const progressed=worldChannelStatus(corresponding,viewAt);
  expect(progressed.milestone.id).toBe('chapter4');
  expect(progressed.messages.slice(0,6)).toEqual(base.messages.slice(0,6));
  expect(progressed.messages.slice(6).map(m=>m.text)).not.toEqual(base.messages.slice(6).map(m=>m.text));
  expect(worldChannelStatus({...corresponding,towerCleared:30},viewAt).milestone.id).toBe('tower30');
  const wealthier={...save,coins:9999,ingots:33333,heroes:{}};
  expect(worldChannelStatus(wealthier,viewAt)).toEqual(base);
});

test('打开只写日期，回拨保留该刊，未来进页直接换当天，不逐日补刊',()=>{
  const save=open();
  const first=visitWorldChannel(save,viewAt);if(!first.ok)throw Error(first.reason);
  expect(first.save).toEqual({...save,worldChannelDate:'2026-12-21'});
  expect(save.worldChannelDate).toBe('');
  expect(visitWorldChannel(first.save,viewAt)).toMatchObject({ok:true,changed:false});
  const view=worldChannelStatus(first.save,viewAt);
  expect(visitWorldChannel(first.save,viewAt-86400000)).toEqual({ok:false,reason:'clock'});
  expect(worldChannelStatus(first.save,viewAt-86400000)).toMatchObject({reason:'clock',date:view.date,messages:view.messages});
  expect(worldChannelStatus(save,started-1)).toMatchObject({reason:'clock',date:null,messages:[]});
  expect(worldChannelStatus(first.save,local(12,29)).messages).toHaveLength(8);
});

test('v31 不补历史，只新增水位；v32 往返、非法水位可清理且不改进度',()=>{
  const sample = open();
  const old=migrateSave({...sample,version:31,worldChannelDate:'2026-12-15'});
  expect(old.version).toBe(32);
  expect(old.worldChannelDate).toBe('');
  expect(old.clearedStages).toEqual(sample.clearedStages);
  const next=visitWorldChannel(old,viewAt);if(!next.ok)throw Error(next.reason);
  expect(importSaveCode(exportSaveCode(next.save)).worldChannelDate).toBe('2026-12-21');
  expect(migrateSave({...next.save,worldChannelDate:'2026-02-30'}).worldChannelDate).toBe('');
  expect(restoreWorldChannelDate({date:'2026-12-21'})).toBe('');
});
