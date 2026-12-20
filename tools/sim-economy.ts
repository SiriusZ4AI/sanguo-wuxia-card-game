import { ARTIFACT } from '../src/core/artifact';
import { DAILY, GACHA, STAGES, BALANCE } from '../src/core/data';
import { applyReward } from '../src/core/daily';
import { DUNGEONS, dungeonTierReward } from '../src/core/dungeons';
import { EXPEDITION } from '../src/core/expedition';
import { pull } from '../src/core/gacha';
import { levelUpCost } from '../src/core/progression';
import { mulberry32 } from '../src/core/rng';
import { newSave } from '../src/core/save';
import { buyOffer, claimCumulative, claimMonthlyDaily, cumulativeStatus, SHOP, vipLevel } from '../src/core/shop';
import { MAX_SKILL_LEVEL, SKILLS, skillLevelOf } from '../src/core/skills';
import { MAX_STAR, starUp } from '../src/core/stars';
import { makeLedger, upgradeFocus } from './material-ledger';

const plan = SKILLS.economySimulation;
for(const buyMax of [false,true]){
  const save=newSave(0);
  save.ingots=0;save.coins=0;
  save.heroes[plan.heroId]={id:plan.heroId,level:15,shards:0};
  const ledger=makeLedger();
  const rng=mulberry32(12091),dropRng=mulberry32(971),shopRng=mulberry32(1792);
  const stage=STAGES.filter(s=>s.chapter===plan.startChapter).at(-1)!;
  const focus={heroId:plan.heroId,artifactId:plan.artifactId};
  const timing:Record<string,number>={};
  for(let day=1;day<=plan.days;day++){
    const now=new Date(2026,11,21+day-1,12).getTime();
    ledger.track(save,()=>{
      applyReward(save,DAILY.signInRewards[(day-1)%DAILY.signInRewards.length]);
      for(const task of DAILY.dailyTasks) applyReward(save,task.reward);
      const bonus=1+(buyMax?vipLevel({...save}).perks.sweepBonusPct:0);
      applyReward(save,{coins:stage.rewards.coins+Math.round(stage.rewards.coins*bonus)*plan.sweeps,
        ingots:stage.rewards.ingots+Math.round(stage.rewards.ingots*bonus)*plan.sweeps});
      for(let n=0;n<plan.mainRuns-plan.sweeps;n++) if(dropRng()<ARTIFACT.drops.stageChance) applyReward(save,{artifactShards:ARTIFACT.drops.stageAmount});
      for(const mode of DUNGEONS.dungeons){
        const tier=[...mode.tiers].reverse().find(t=>t.unlockChapter<=plan.startChapter)!;
        const reward=dungeonTierReward(mode.id,tier);
        for(let i=0;i<plan.dungeonRunsEach;i++) applyReward(save,{...reward,coins:Math.round(reward.coins*bonus)});
      }
      // A typical completed expedition or a resolved loss each day; no real-player win-rate claim.
      const win=(day-1)%7<plan.expeditionWinsPerWeek;
      applyReward(save,{artifactShards:win?ARTIFACT.drops.expeditionWin:ARTIFACT.drops.expeditionLoss,
        artifactMaterials:win?EXPEDITION.settlement.final.materials:0});
      if(buyMax){
        for(const offer of SHOP.offers) for(let i=0;i<offer.limit.count;i++) buyOffer(save,offer.id,now,shopRng);
        claimMonthlyDaily(save,now);
        for(const t of cumulativeStatus(save)) if(t.reached&&!t.claimed) claimCumulative(save,t.amount,shopRng);
      }
    });
    ledger.track(save,()=>{while(save.tickets>0){save.tickets--;pull(save,1,rng);}while(save.ingots>=GACHA.singleCost){save.ingots-=GACHA.singleCost;pull(save,1,rng);}});
    ledger.track(save,()=>{
      const hero=save.heroes[focus.heroId]; const cost=levelUpCost(hero.level);
      if(hero.level<BALANCE.maxLevel && save.coins>=cost){save.coins-=cost;hero.level++;}
    });
    ledger.track(save,()=>{
      const hero=save.heroes[focus.heroId];
      if((hero.star??0)<MAX_STAR && save.shardChoice>0){hero.shards++;save.shardChoice--;}

    });
    ledger.track(save,()=>{ const result=starUp(save.heroes[focus.heroId]); if(result.ok)save.heroes[focus.heroId]=result.hero; });
    ledger.track(save,()=>upgradeFocus(save,focus));
    if(save.artifacts.owned[focus.artifactId])timing.forge??=day;
    if(save.artifacts.stars[focus.artifactId]===ARTIFACT.maxStar)timing.maxArtifactStar??=day;
    if(skillLevelOf(save.heroes[focus.heroId])===MAX_SKILL_LEVEL)timing.maxSkill??=day;
  }
  console.log(buyMax?'每天买满限购（假钱）':'不充值',timing);
  console.table(ledger.average(plan.days));
}
