import { heroDef, STAGES } from '../src/core/data';
import { advanceExpedition, expeditionChoices, expeditionScene, EXPEDITION, settleExpedition, startExpedition, type ExpeditionRun } from '../src/core/expedition';
import { expeditionTeamPower } from '../src/core/expedition';
import { addFriend, friendStatus, previewFriendAssist, startFriendlyExpedition } from '../src/core/friends';
import { starterEquip } from '../src/core/equipment';
import { newSave } from '../src/core/save';
import type { SaveData } from '../src/core/types';

const teams = [
  ['zhangfei','zhaoyun','zhugeliang','huangzhong','xiaoqiao'],
  ['xiahoudun','ganning','zhouyu','taishici','huatuo'],
];
const samples = 160;
function runToSettlement(save: SaveData, seed: number, now: number) {
  let run: ExpeditionRun = save.expedition.run!;
  while (run.phase !== 'won' && run.phase !== 'lost') {
    if (run.phase === 'route') {
      const options = expeditionChoices(run);
      const rest = run.vigor < 80 ? options.find(n=>n.kind==='rest') : undefined;
      run = advanceExpedition(run,{type:'node',id:(rest ?? options[(seed+run.floor)%options.length]).id})!.run;
    } else if (run.phase==='battle') run=advanceExpedition(run,{type:'battle'})!.run;
    else if (run.phase==='event') {
      const options = expeditionScene(run)!.options;
      const choice = options.findIndex(o=>o.draft&&o.silver+run.silver>=0);
      const affordable = options.findIndex(o=>o.silver+run.silver>=0);
      run = advanceExpedition(run,{type:'event',index:choice>=0?choice:affordable})!.run;
    } else if (run.phase==='shop') run=advanceExpedition(run,{type:'buy'})?.run ?? advanceExpedition(run,{type:'leave'})!.run;
    else {
      const id = run.draft.find(id=>EXPEDITION.boosts.some(b=>b.id===id&&b.kind==='atk')) ?? run.draft[(seed+run.floor)%run.draft.length];
      run=advanceExpedition(run,{type:'boost',id})!.run;
    }
  }
  return {won:run.phase==='won',floors:run.cleared,reward:settleExpedition({...save,expedition:{...save.expedition,run}},undefined,now)!.reward};
}
for(const [chapter,level,star,age,healGap] of [[4,24,1,14,0],[6,30,2,28,0],[4,24,1,14,1]]) {
  const results = {without:{wins:0,floors:0,coins:0,ingots:0,materials:0,shards:0,artifactShards:0,equip:0},
    with:{wins:0,floors:0,coins:0,ingots:0,materials:0,shards:0,artifactShards:0,equip:0}};
  let eligible=0,newWins=0,lostWins=0;
  for(let i=0;i<samples;i++) {
    const created=Date.UTC(2026,11,21)+i;
    const now=created+age*86400000;
    const save=newSave(created);
    save.formation=healGap ? [...teams[i%teams.length].slice(0,4),'caocao'] : teams[i%teams.length];
    for(const id of save.formation) if (id) save.heroes[id]={id,level,star,shards:0,equip:starterEquip(id)};
    save.clearedStages=STAGES.filter(s=>s.chapter<=chapter).map(s=>s.id);
    const date=friendStatus(save,now).date;
    if (healGap) {
      for (const p of friendStatus(save,now).people.filter(p=>!p.friend&&heroDef(p.heroId).skill.kind==='heal').slice(0,2))
        addFriend(save,p.id,date,now);
    }
    const base=startExpedition(save,800+i,now)!;
    const options=friendStatus(save,now).people.filter(p=>p.friend&&(!healGap||heroDef(p.heroId).skill.kind==='heal')).flatMap(p=>(healGap?[4]:[0,1,2,3,4]).flatMap(slot=>{
      const view=previewFriendAssist(save,p.id,slot,date,now);
      if(!view.ok) return [];
      const {guest,removed}=view.value;
      // Prefer replacing with the same role, then the best bounded combat stats.
      return [{id:p.id,slot,score:(guest.role===removed.role?100000:0)+expeditionTeamPower([guest])-expeditionTeamPower([removed])}];
    })).sort((a,b)=>b.score-a.score);
    const choice=options[0];
    const assisted=choice?startFriendlyExpedition(save,800+i,{id:choice.id,slot:choice.slot,date},now):null;
    if(assisted?.ok) eligible++;
    const a=runToSettlement(base,i,now), b=runToSettlement(assisted?.ok?assisted.value:base,i,now);
    if(b.won&&!a.won) newWins++;
    if(a.won&&!b.won) lostWins++;
    for(const [key,value] of [['without',a],['with',b]] as const) {
      const r=results[key], reward=value.reward;
      r.wins+=Number(value.won); r.floors+=value.floors; r.equip+=reward.equipment.length;
      for(const k of ['coins','ingots','materials','shards','artifactShards'] as const) r[k]+=reward[k];
    }
  }
  console.log({chapter,level,star,healGap,samples,eligible,newWins,lostWins,results});
}
