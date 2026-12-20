import { makeCombatant, runBattle, stageEnemyFormation } from '../src/core/battle';
import { STAGES } from '../src/core/data';
import { mulberry32 } from '../src/core/rng';
import { TACTICS } from '../src/core/tactics';

// Same formations and starting RNG in each pair; each fight's random paths may diverge.
const lineups=[
  {stage:'1-8',lv:6,ids:['zhangfei','xiahoudun','huangzhong','tangxiaoman','xiaoqiao']},
  {stage:'3-8',lv:25,ids:['caoren','xiahoudun','caocao','simayi','huatuo']},
  {stage:'6-6',lv:30,ids:['sunce','ganning','taishici','zhouyu','xiaoqiao']},
];
const total=200;
const newBonus=TACTICS.troops.bonus;
try {
  for(const {stage,lv,ids} of lineups){
    const row=STAGES.find(s=>s.id===stage)!;
    const run=(seed:number, bonus:number)=>{
      TACTICS.troops.bonus=bonus;
      return runBattle(ids.map((id,i)=>makeCombatant(id,lv,'player',i,stage==='6-6'?3:undefined)),stageEnemyFormation(row),mulberry32(seed));
    };
    let oldWins=0,newWins=0,onlyOld=0,onlyNew=0,playerCombos=0,enemyCombos=0;
    for(let i=0;i<total;i++){
      const old=run(4100+i,.04), next=run(4100+i,newBonus);
      oldWins+=Number(old.win);newWins+=Number(next.win);
      onlyOld+=Number(old.win&&!next.win);onlyNew+=Number(next.win&&!old.win);
      playerCombos+=next.events.filter(e=>e.kind==='combo'&&e.actorSide==='player').length;
      enemyCombos+=next.events.filter(e=>e.kind==='combo'&&e.actorSide==='enemy').length;
    }
    console.log({stage,lv,total,oldWins,newWins,onlyOld,onlyNew,combosPerFight:[playerCombos/total,enemyCombos/total]});
  }
} finally { TACTICS.troops.bonus=newBonus; }
