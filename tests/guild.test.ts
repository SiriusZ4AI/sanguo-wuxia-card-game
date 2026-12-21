import { expect,test } from 'vitest';
import { AI_ROSTER } from '../src/core/ai-roster';
import { buyGuild,donateGuild,GUILD,guildStatus,joinGuild,restoreGuild,visitGuild } from '../src/core/guild';
import { exportSaveCode,importSaveCode,migrateSave,newSave } from '../src/core/save';
import type {SaveData} from '../src/core/types';

const local=(d:number)=>+new Date(2026,11,d,12);
const sun=local(20),mon=local(21),tue=local(22);
function eligible():SaveData {
  const save=newSave(local(7));save.clearedStages=[GUILD.unlockStage];
  save.coins=100000;save.ingots=10000;
  return save;
}
function joined(now=sun):SaveData {
  const r=joinGuild(eligible(),now);if(!r.ok)throw Error(r.reason);
  return r.save;
}
test('过关后显式入团，旧档与开档年龄不倒灌个人贡献或军团币',()=>{
  const old=eligible(); old.version=30;
  const restored=migrateSave(old);
  expect(restored.guild).toBeNull();
  expect(guildStatus(restored,sun)).toMatchObject({unlocked:true,joined:false,guildCoins:0,hasRedDot:false});
  expect(joinGuild(newSave(),sun)).toMatchObject({ok:false,reason:'locked_stage'});
  expect(joinGuild(eligible(),local(6))).toMatchObject({ok:false,reason:'clock'});
  const save=joined();
  expect(save.guild).toMatchObject({coins:0,contribution:0,joined:'2026-12-20'});
  expect(save.guild!.npcXp).toBe(guildStatus(save,sun).npcToday);
  expect(joinGuild(save,sun)).toEqual({ok:false,reason:'already_joined'});
});
test('NPC 使用固定原名，同日同档稳定；年龄成长独立于钱包、VIP 和玩家战力',()=>{
  const save=joined();
  const status=guildStatus(save,sun);
  const other={...save,coins:123456, ingots:987654, heroes:{}, shop:{totalSpent:123456} as NonNullable<SaveData['shop']>};
  expect(guildStatus(other,sun).members).toEqual(status.members);
  expect(status.members).toHaveLength(8);
  for(const npc of status.members)expect(AI_ROSTER.find(x=>x.id===npc.id)?.name).toBe(npc.name);
  const bounds=(at:number,age:number)=>{
    const {base,daysPerStep,growthCap,variety}=GUILD.npc;
    const floor=base+Math.min(growthCap,Math.floor(age/daysPerStep));
    return guildStatus(save,at).members.every(row=>row.contribution>=floor&&row.contribution<floor+variety);
  };
  expect(bounds(sun,13)).toBe(true);expect(bounds(mon,14)).toBe(true);
  const after=visitGuild(save,local(25));
  expect(after.save.guild!.npcXp-save.guild!.npcXp).toBe(guildStatus(save,local(25)).npcToday);
  expect(visitGuild(after.save,local(25)).changed).toBe(false);
});
test('铜钱捐献独立记账；元宝二级才开放且不计累消/活跃；同报价不重放',()=>{
  const save=joined();
  const offer=guildStatus(save,sun).quote!;
  expect(donateGuild(save,'ingot',offer,sun)).toMatchObject({ok:false,reason:'level'});
  const donated=donateGuild(save,'copper',offer,sun);if(!donated.ok)throw Error(donated.reason);
  expect(donated.save.coins).toBe(save.coins-900);
  expect(donated.save.guild).toMatchObject({coins:10,contribution:8});
  expect(save.guild!.revision).toBe(0);
  expect(donateGuild(donated.save,'copper',offer,sun)).toMatchObject({ok:false,reason:'stale'});
  expect(donateGuild(donated.save,'copper',guildStatus(donated.save,sun).quote!,sun)).toMatchObject({ok:false,reason:'daily_limit'});
  const lv2={...donated.save,guild:{...donated.save.guild!,npcXp:110}};
  const ingot=donateGuild(lv2,'ingot',guildStatus(lv2,sun).quote!,sun);if(!ingot.ok)throw Error(ingot.reason);
  expect(ingot.save.ingots).toBe(save.ingots-90);
  for(const key of ['spending','activity','daily','achievements','shop'] as const)expect(ingot.save[key]).toEqual(save[key]);
  expect(donateGuild({...lv2,ingots:89},'ingot',guildStatus(lv2,sun).quote!,sun)).toMatchObject({ok:false,reason:'balance'});
});
test('商店限量周一刷新、不同动作共用 revision、日期回拨冻结并不增加库存',()=>{
  const save=joined();
  save.guild!.coins=200;save.guild!.npcXp=300;
  const quote=guildStatus(save,sun).quote!;
  const bought=buyGuild(save,'manuals',quote,sun);if(!bought.ok)throw Error(bought.reason);
  expect(bought.save.skillBooks).toBe(save.skillBooks+2);
  expect(bought.save.guild!.coins).toBe(162);
  expect(buyGuild(bought.save,'choice',quote,sun)).toEqual({ok:false,reason:'stale'});
  expect(buyGuild(bought.save,'manuals',guildStatus(bought.save,sun).quote!,sun)).toEqual({ok:false,reason:'weekly_limit'});
  expect(buyGuild(bought.save,'manuals',guildStatus(bought.save,sun).quote!,mon)).toEqual({ok:false,reason:'stale'});
  const next=visitGuild(bought.save,mon).save;
  expect(guildStatus(next,mon)).toMatchObject({week:'2026-12-21',shelf:[{reason:null},{reason:null},{reason:null}]});
  expect(buyGuild(next,'choice',guildStatus(next,mon).quote!,sun)).toEqual({ok:false,reason:'clock'});
  expect(visitGuild(next,sun)).toEqual({save:next,changed:false});
});
test('存档往返保存限购；损坏日期/重复项目拒绝而不是重置',()=>{
  const save=joined(mon);
  const paid=donateGuild(save,'copper',guildStatus(save,mon).quote!,mon);if(!paid.ok)throw Error(paid.reason);
  const restored=importSaveCode(exportSaveCode(paid.save));
  expect(restored.version).toBe(31);
  expect(restored.guild).toEqual(paid.save.guild);
  expect(guildStatus(restored,tue).donations[0].reason).toBeNull();
  expect(()=>restoreGuild({...restored.guild,week:'2026-12-20'})).toThrow('军团存档无效');
  expect(()=>restoreGuild({...restored.guild,donated:['copper','copper']})).toThrow('军团存档无效');
});
