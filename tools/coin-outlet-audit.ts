import { ARTIFACT, artifactGradeCost, artifactUpgradeCost } from '../src/core/artifact';
import { awakeningRank, nextAwakeningCost } from '../src/core/awakening';
import { EQUIPMENT, enhanceCostFor } from '../src/core/equipment';
import { BALANCE } from '../src/core/data';
import { heroLevelCap } from '../src/core/hero-level';
import { levelUpCost, levelUpCostTo } from '../src/core/progression';
import { REFINEMENT, refinementStatus } from '../src/core/refinement';
import { skillTrainingStatus } from '../src/core/skills';
import { TALENTS, talentStatus } from '../src/core/talents';
import AWAKENING from '../config/awakening.json';
import type { SaveData } from '../src/core/types';

// Snapshot of one real active formation. "Remaining" is a nominal upper bound for
// present items at current caps, before crits, not a shared-wallet buying plan.
export function coinOutletSnapshot(save: SaveData, team: string[], enhanceTarget: number, pursueLate: boolean) {
  const cap=heroLevelCap(save), heroes=[...new Set(team)].filter(id=>Object.hasOwn(save.heroes,id)).map(id=>save.heroes[id]);
  const result: Record<string,number>={ coins:save.coins, levelRemaining:0, levelNext:0, levelTargets:0,
    gearRemaining:0, gearPolicyRemaining:0, gearTargets:0, gearNext:0, gearPolicyTargets:0,
    awakeningRemaining:0, awakeningNext:0, awakeningReadyNext:0, awakeningShardBlocked:0,
    washPossiblePieces:0, washAvailablePieces:0, washMaxGoalBudget:0, washDailyNext:0,
    artifactLevelRemaining:0, artifactLevelNext:0, artifactGradeRemaining:0, artifactGradeNext:0, artifactGradeIronBlocked:0,
    skillNextBooks:0, skillBookBlocked:0, skillCoinCost:0, talentResetOneEach:0 };
  const wallet=save.coins, iron=save.expedition.materials;
  for (const h of heroes) {
    if (h.level<cap) {
      result.levelTargets++;
      result.levelRemaining+=levelUpCostTo(h.level,cap);
      result.levelNext+=levelUpCost(h.level);
    }
    for (const [slot,piece] of Object.entries(h.equip??{})) {
      const quality=EQUIPMENT.qualities.find(q=>q.id===piece.quality)!;
      if (piece.level<quality.maxLevel) {
        result.gearTargets++;
        result.gearNext+=enhanceCostFor(piece)!;
        if (h.level>=BALANCE.simAssumptions.enhancementMinLevel&&(pursueLate||piece.level<enhanceTarget)) result.gearPolicyTargets++;
        for(let level=piece.level;level<quality.maxLevel;level++) {
          const cost=enhanceCostFor({...piece,level})!;
          result.gearRemaining+=cost;
          if(h.level>=BALANCE.simAssumptions.enhancementMinLevel&&(pursueLate||level<enhanceTarget)) result.gearPolicyRemaining+=cost;
        }
      }
      // Same non-weapon ATK-max destination as actual daily wash policy.
      if (slot!=='weapon'&&save.clearedStages.includes(REFINEMENT.unlockStage)) {
        const q=refinementStatus(save,{heroId:h.id,slot});
        const eligible=(!q.reason||q.reason==='insufficient_materials'||q.reason==='insufficient_coins')
          && q.availableStats.includes('atk')&&!(q.old?.stat==='atk'&&q.old.bp===q.capBp);
        if (eligible) {
          result.washPossiblePieces++;
          result.washMaxGoalBudget+=q.untilGuarantee*REFINEMENT.cost.coins;
          if(!q.reason) result.washAvailablePieces++;
        }
      }
    }
    const a=save.clearedStages.includes('1-8')?nextAwakeningCost(h):null;
    if(a) {
      result.awakeningRemaining+=AWAKENING.ranks.slice(awakeningRank(h)-AWAKENING.baseRank).reduce((sum,r)=>sum+r.coins,0);
      result.awakeningNext+=a.coins;
      if(h.shards>=a.shards) result.awakeningReadyNext+=a.coins;
      else result.awakeningShardBlocked++;
    }
    const skill=skillTrainingStatus(save,h.id);
    if(skill?.next){result.skillNextBooks+=skill.next.books;if(!skill.canUpgrade)result.skillBookBlocked++;}
    const t=talentStatus(save,h.id);
    if(t.unlocked&&t.branch) result.talentResetOneEach+=TALENTS.resetCoins;
  }
  if(result.washAvailablePieces>0) result.washDailyNext=REFINEMENT.cost.coins;
  // Only existing worn or owned artifacts, not uncrafted hypothetical items; dedup shared items.
  // Count all owned artifacts as the actual portfolio, rather than imagining a new weapon for everyone.
  for(const def of ARTIFACT.items) {
    const id=def.id;
    if(!save.artifacts.owned[id]) continue;
    const level=save.artifacts.levels[id]??0, grade=save.artifacts.grades[id]??0;
    result.artifactLevelNext+=artifactUpgradeCost(save.artifacts,id)??0;
    result.artifactGradeNext+=artifactGradeCost(save.artifacts,id)?.coins??0;
    for(let l=level;l<ARTIFACT.maxLevel;l++) result.artifactLevelRemaining+=artifactUpgradeCost({...save.artifacts,levels:{[id]:l}},id)!;
    for(let g=grade;g<ARTIFACT.grades.length-1;g++) {
      const q=artifactGradeCost({...save.artifacts,grades:{[id]:g}},id)!;
      result.artifactGradeRemaining+=q.coins;
    }
    const next=artifactGradeCost(save.artifacts,id);
    if(next&&iron<next.materials) result.artifactGradeIronBlocked++;
  }
  // Additional training credits discount levels; no new independent coin liability.
  result.trainingCredits=save.dungeons.trainingCredits;
  result.awakeningCoinBlocked=Number(result.awakeningReadyNext>0&&wallet<result.awakeningReadyNext);
  return result;
}
export class CoinOutletAudit {
  private snapshots:Record<number,Record<string,number[]>>={};
  record(day:number,save:SaveData,team:string[],enhanceTarget:number,pursueLate:boolean) {
    if(![7,14,21,28].includes(day)) return;
    const dest=this.snapshots[day]??={};
    for(const [key,value] of Object.entries(coinOutletSnapshot(save,team,enhanceTarget,pursueLate))) (dest[key]??=[]).push(value);
  }
  report() {
    return Object.fromEntries(Object.entries(this.snapshots).map(([d,v])=>[d,Object.fromEntries(Object.entries(v).map(([key,a])=>{
      const s=[...a].sort((x,y)=>x-y);
      return [key,{mean:a.reduce((n,x)=>n+x,0)/a.length,median:s[Math.floor(s.length/2)],positive:a.filter(x=>x>0).length}];
    }))]));
  }
}
