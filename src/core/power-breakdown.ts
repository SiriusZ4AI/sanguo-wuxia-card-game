import { applyArtifactAndAwakening, artifactBonuses, artifactSkillBonus } from './artifact';
import { awakeningBonuses } from './awakening';
import { bondBonuses, bondProgress } from './bonds';
import { collectionBonus, withCollectionStats } from './collection';
import { HERO_BY_ID, heroDef } from './data';
import { heroPanelStats, powerFromStats, statsAt, withBondStats, type Stats } from './progression';
import { trainingSkillBonus } from './skills';
import { BASE_STAR, starOf } from './stars';
import { isTalentBranch, talentOption } from './talents';
import { previewCombos } from './tactics';
import type { SaveData } from './types';
type Source = Pick<SaveData,'heroes'|'formation'|'artifacts'>;
export type PowerLayer = 'base'|'level'|'star'|'equipment'|'talent'|'affinity'|'awakening'|'artifact'|'bond'|'collection';
export const POWER_LAYERS: readonly PowerLayer[] = ['base','level','star','equipment','talent','affinity','awakening','artifact','bond','collection'];
const zero=():Stats=>({atk:0,hp:0,def:0,speed:0});
const diff=(a:Stats,b:Stats):Stats=>({atk:a.atk-b.atk,hp:a.hp-b.hp,def:a.def-b.def,speed:a.speed-b.speed});
const add=(a:Stats,b:Stats):Stats=>({atk:a.atk+b.atk,hp:a.hp+b.hp,def:a.def+b.def,speed:a.speed+b.speed});

/** Current valid unique deployed slots, not a guessed best team or the entire roster. */
export function powerFormationIds(save:Source) {
  const seen=new Set<string>();
  return save.formation.slice(0,5).map(id=>{
    if(!id||!HERO_BY_ID.has(id)||!Object.hasOwn(save.heroes,id)||seen.has(id)) return null;
    seen.add(id);return id;
  });
}

export interface PowerContribution { key:PowerLayer; stats:Stats; power:number; afterStats:Stats; afterPower:number }

/** Ordered rounded differences, rather than independently multiplying bonuses.
 * Skill/targeting/combo effects are separate facts, never fictitious four-stat points. */
export function heroPowerBreakdown(save:Source,id:string,scope:'personal'|'deployed'='deployed') {
  if(!HERO_BY_ID.has(id)||!Object.hasOwn(save.heroes,id)) return null;
  const hero=save.heroes[id], def=heroDef(id), ids=powerFormationIds(save), slot=ids.indexOf(id);
  const bond=scope==='deployed'&&slot>=0?bondBonuses(ids).get(id):undefined;
  const collection=collectionBonus(save);
  const star=starOf(hero), awak=awakeningBonuses(hero), artifact=artifactBonuses(save.artifacts,id);
  const affinityBase=statsAt(id,hero.level,star,hero.equip,hero.talent,hero.affinityXp);
  const aw=applyArtifactAndAwakening(affinityBase,awak.stats,{});
  // Same base, additive percentages, rounded once — not awakening * artifact.
  const enhanced=applyArtifactAndAwakening(affinityBase,awak.stats,artifact);
  const bonded=withBondStats(enhanced,bond);
  const snapshots:Record<PowerLayer,Stats>={
    base:statsAt(id,1,BASE_STAR),level:statsAt(id,hero.level,BASE_STAR),
    star:statsAt(id,hero.level,star),equipment:statsAt(id,hero.level,star,hero.equip),
    talent:statsAt(id,hero.level,star,hero.equip,hero.talent),affinity:affinityBase,
    awakening:aw,artifact:enhanced,bond:bonded,collection:withCollectionStats(bonded,collection),
  };
  let before=zero(), beforePower=0;
  const layers=POWER_LAYERS.map(key=>{
    const afterStats=snapshots[key],afterPower=powerFromStats(afterStats);
    const row:PowerContribution={key,stats:diff(afterStats,before),power:afterPower-beforePower,afterStats,afterPower};
    before=afterStats;beforePower=afterPower;return row;
  });
  const personalStats=heroPanelStats(hero,save.artifacts,collection);
  const talentSkill=isTalentBranch(hero.talent)?talentOption(def,hero.talent).effects.skill??0:0;
  const skills={kind:def.skill.kind,target:def.skill.target,baseMultiplier:def.skill.multiplier,
    awakening:awak.skill,artifact:artifactSkillBonus(save.artifacts,id),training:trainingSkillBonus(hero),talent:talentSkill};
  return {heroId:id,slot:slot<0?null:slot,scope:scope==='deployed'&&slot>=0?'deployed' as const:'personal' as const,
    layers,stats:before,total:beforePower,personalStats,personalPower:powerFromStats(personalStats),
    skill:{...skills,multiplier:def.skill.multiplier*(1+skills.awakening+skills.artifact+skills.training+skills.talent)},
    activeBonds:bond?bondProgress(ids).filter(b=>b.active&&b.members.includes(id)).map(b=>b.id):[]};
}
export function formationPowerBreakdown(save:Source) {
  const ids=powerFormationIds(save);
  const members=ids.flatMap(id=>id?[heroPowerBreakdown(save,id,'deployed')!]:[]);
  const total=members.reduce((n,m)=>n+m.total,0);
  // Sum of per-hero rounded powers, NOT rounded weight of summed raw stats.
  const layers=POWER_LAYERS.map(key=>members.reduce((acc,m)=>{
    const row=m.layers.find(x=>x.key===key)!;
    return {key,stats:add(acc.stats,row.stats),power:acc.power+row.power};
  },{key,stats:zero(),power:0}));
  return {members,layers,total,stats:members.reduce((s,m)=>add(s,m.stats),zero()),
    personalPower:members.reduce((n,m)=>n+m.personalPower,0),
    activeBonds:bondProgress(ids).filter(b=>b.active).map(b=>b.id),
    combos:previewCombos(ids).filter(c=>c.ready).map(c=>c.id)};
}
