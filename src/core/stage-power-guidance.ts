import references from '../../config/stage-power-reference.json';
import { playerFormation, runBattle, stageEnemyFormation, type Combatant } from './battle';
import { formationPowerBreakdown } from './power-breakdown';
import { powerFromStats } from './progression';
import { mulberry32 } from './rng';
import type { SaveData, StageDef } from './types';

type Source=Pick<SaveData,'heroes'|'formation'|'artifacts'>;
type Reference={factor:number;source:'stage'|'chapter'|'raw';crossings:number;enemyPower:number;enemies:string[];level:number;growth:number|null};
const refs=references as Record<string,Reference|undefined>;
export function combatantPanelPower(team:readonly Combatant[]) {
  return team.reduce((n,c)=>n+powerFromStats({atk:c.atk,hp:c.maxHp,def:c.def,speed:c.speed}),0);
}
export const POWER_PROBE_COUNT=16;
export const POWER_PROBE_SEED=90000;
export type BattleBand='dominant'|'contest'|'hard'|'none';

/** Sample current real battle engine on independent, fixed audit seeds. Not a live fight,
 * does not spend stamina, mutate the save, advance game RNG, award loot or expose actual future outcomes.
 * Compute only for selected stage/when requested, not for every card on each render. */
export function probeFormationStrength(save:Source,foes:readonly Combatant[]) {
  const summary=formationPowerBreakdown(save);
  if(!summary.members.length) return {band:'none' as const,wins:0,samples:0,timeouts:0};
  // The same valid slots used for visible panel (not bestFormation or hypothetical support).
  const formation=Array<string|null>(5).fill(null);
  for(const m of summary.members) formation[m.slot!]=m.heroId;
  const party=playerFormation({...save,formation});
  let wins=0,timeouts=0;
  for(let i=0;i<POWER_PROBE_COUNT;i++){
    const result=runBattle(party.map(u=>({...u})),foes.map(u=>({...u})),mulberry32(POWER_PROBE_SEED+i));
    wins+=Number(result.win);
    if(!result.win&&result.playerTeam.some(u=>u.hp>0)&&result.enemyTeam.some(u=>u.hp>0))timeouts++;
  }
  const band:BattleBand=wins>=12?'dominant':wins<=4?'hard':'contest';
  return {band,wins,samples:POWER_PROBE_COUNT,timeouts};
}

export function probeStageStrength(save:Source,stage:StageDef) {
  return probeFormationStrength(save,stageEnemyFormation(stage));
}

/** Lightweight stage card. A reference is a frozen-roster threshold, not a win probability.
 * Stale or custom stage data falls back to actual enemy panel rather than an old calibrated number. */
export function stagePowerGuidance(save:Source,stage:StageDef,options:{probe?:boolean}={}) {
  const team=formationPowerBreakdown(save);
  const foes=stageEnemyFormation(stage);
  const enemyPower=combatantPanelPower(foes), ref=refs[stage.id];
  const matches=ref&&ref.enemyPower===enemyPower&&ref.level===stage.enemyLevel
    &&ref.growth===(stage.enemyGrowthLevel??null)&&JSON.stringify(ref.enemies)===JSON.stringify(stage.enemies);
  const factor=matches?ref.factor:1;
  const recommendedPower=Math.round(enemyPower*factor);
  const ratio=recommendedPower>0?team.total/recommendedPower:null;
  return {stageId:stage.id,playerPower:team.total,legacyPersonalPower:team.personalPower,
    enemyPower,recommendedPower,ratio,rawRatio:enemyPower>0?team.personalPower/enemyPower:null,
    referenceSource:matches?ref.source:'raw' as const,referenceFactor:factor,referenceCrossings:matches?ref.crossings:0,
    slots:team.members.length,healers:team.members.filter(m=>m.skill.kind==='heal').length,
    enemyHealers:foes.filter(c=>c.skillKind==='heal').length,
    activeBonds:team.activeBonds,combos:team.combos,
    // A numerical comparison only. The separate sample provides the outcome band.
    ratioBand:!team.members.length||ratio===null?'none' as const:ratio>=1.25?'above' as const:ratio<.8?'below' as const:'near' as const,
    probe:options.probe?probeStageStrength(save,stage):null};
}
