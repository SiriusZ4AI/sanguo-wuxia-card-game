/** Offline reproducible frozen-roster calibration: actual battle logic, independent seeds,
 * separate training and validation rosters. Nothing writes to live saves or consumes game RNG.
 * TZ=Asia/Tokyo node --import tsx tools/power-calibration-audit.ts > /tmp/power-audit.json
 */
import { ARENA, arenaEnemyFormation, arenaOpponentPower } from '../src/core/arena';
import { playerFormation, runBattle, stageEnemyFormation, type Combatant } from '../src/core/battle';
import { STAGES, heroDef } from '../src/core/data';
import { starterEquip, type QualityId } from '../src/core/equipment';
import { formationPowerBreakdown } from '../src/core/power-breakdown';
import { powerFromStats } from '../src/core/progression';
import { mulberry32 } from '../src/core/rng';
import { newSave } from '../src/core/save';
import type { SaveData } from '../src/core/types';

const profiles=[
  {id:'train-balanced',split:'train',ids:['zhangfei','zhaoyun','xiaoqiao','huangzhong','caocao']},
  {id:'train-offense',split:'train',ids:['guanyu','lvbu','caocao','zhouyu','shentinglan']},
  {id:'train-double-heal',split:'train',ids:['xiahoudun','zhangliao','huatuo','diaochan','luxun']},
  {id:'train-budget',split:'train',ids:['caoren','weiyan','xiaoqiao','yuanshao','sunshangxiang']},
  {id:'held-balanced',split:'held',ids:['xuhuang','sunce','liubei','zhugeliang','lumeng']},
  {id:'held-no-heal',split:'held',ids:['zhangfei','zhaoyun','huangzhong','simayi','guchangfeng']},
  {id:'held-exposed',split:'held',ids:['liubei','zhugeliang','xuhuang','sunce','lumeng']},
  {id:'held-starter',split:'held',ids:['zhangfei','zhaoyun','xiaoqiao']},
] as const;
type Profile=typeof profiles[number];
const ratios=[.6,.8,1,1.25,1.5,1.9,2.3];
const qualities:QualityId[]=['green','blue','purple','purple','orange','red'];
const levels=[0,1,3,5,5,5], stars=[0,1,2,3,3,4], awaken=[0,0,0,1,1,2], skills=[1,2,3,4,5,7];

function fixture(p:Profile,chapter:number,level:number) {
  const s=newSave(0), i=chapter-1;
  s.heroes={};s.formation=[...p.ids];while(s.formation.length<5)s.formation.push(null);
  for(const id of p.ids) {
    const equip=starterEquip(id);
    for(const piece of Object.values(equip)){piece.quality=qualities[i];piece.level=levels[i];}
    s.heroes[id]={id,level,star:stars[i],awakening:awaken[i],skillLevel:skills[i],shards:0,equip};
  }
  return s;
}
const combatPower=(team:Combatant[])=>team.reduce((n,c)=>n+powerFromStats({atk:c.atk,hp:c.maxHp,def:c.def,speed:c.speed}),0);
function battleTrials(party:Combatant[],foes:Combatant[],count:number,seedBase:number) {
  let wins=0,timeouts=0,lossSurvivors=0,winSurvivors=0,rounds=0;
  for(let i=0;i<count;i++){
    const result=runBattle(party.map(u=>({...u})),foes.map(u=>({...u})),mulberry32(seedBase+i));
    wins+=Number(result.win);rounds+=result.rounds;
    if(result.win)winSurvivors+=result.playerTeam.filter(u=>u.hp>0).length;
    else {
      const alive=result.playerTeam.filter(u=>u.hp>0).length;lossSurvivors+=alive;
      if(alive&&result.enemyTeam.some(u=>u.hp>0))timeouts++;
    }
  }
  return {wins,count,timeouts,meanRounds:rounds/count,meanWinSurvivors:wins?winSurvivors/wins:null,meanLossSurvivors:count>wins?lossSurvivors/(count-wins):null};
}
function casesFor(id:string,chapter:number,foes:Combatant[],enemyPower:number,ps:readonly Profile[],arena=false){
  const cases=[];
  for(const p of ps){
    // Each ladder holds loadout/slots/rarity/star fixed and only varies legal pre-clear level.
    if(p.id==='held-starter'&&chapter>2)continue;
    const grid=Array.from({length:30},(_,i)=>{
      const save=fixture(p,chapter,i+1),b=formationPowerBreakdown(save);
      return {level:i+1,save,personal:b.personalPower,context:b.total};
    });
    const picked=[...new Set(ratios.map(r=>grid.reduce((a,b)=>Math.abs(b.personal/enemyPower-r)<Math.abs(a.personal/enemyPower-r)?b:a).level))].sort((a,b)=>a-b);
    for(const level of picked){
      const {save,personal,context}=grid[level-1],party=playerFormation(save);
      if(combatPower(party)!==context)throw new Error('panel does not match battle stats');
      const n=p.split==='train'?64:200;
      // Identical seed range for all levels, rosters, old/new ratios; held-out outcomes never fit reference.
      const measured=battleTrials(party,foes,n,p.split==='train'?10000:30000);
      const probe=p.split==='held'?battleTrials(party,foes,16,90000):null;
      cases.push({id,chapter,arena,profile:p.id,split:p.split,level,slots:[...save.formation],
        personal,context,enemyPower,raw:personal/enemyPower,bondRatio:context/enemyPower,
        healers:party.filter(u=>u.skillKind==='heal').length,medics:party.filter(u=>u.role==='医师').length,
        enemyHealers:foes.filter(u=>u.skillKind==='heal').length,enemySize:foes.length,
        frontHealers:party.filter(u=>u.slot<2&&u.skillKind==='heal').length,
        ...measured,probe:probe?.wins??null});
    }
  }
  return cases;
}

const stageRows=STAGES.flatMap(stage=>{
  const enemy=stageEnemyFormation(stage);
  return casesFor(stage.id,stage.chapter,enemy,combatPower(enemy),profiles);
});
const arenaRows=ARENA.tiers.flatMap((tier,i)=>tier.opponents.flatMap(op=>{
  const chapter=Math.min(6,2+i*2),enemy=arenaEnemyFormation(op);
  return casesFor(op.id,chapter,enemy,arenaOpponentPower(op),profiles.filter(p=>p.split==='held'),true);
}));
console.log(JSON.stringify({profiles,ratios,trainSeeds:[10000,10063],heldSeeds:[30000,30199],probeSeeds:[90000,90015],rows:stageRows,arenaRows}));
