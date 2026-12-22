import {
  ARTIFACT, MAX_ARTIFACT_GRADE, MAX_ARTIFACT_STAR, artifactDef, artifactForgeCost,
  artifactGradeCost, artifactItemBonuses, artifactSkillBonus, artifactStarCost,
  artifactUpgradeCost, equipArtifact, type ArtifactCost, type ArtifactDef,
  type ArtifactState, type ArtifactWallet,
} from './artifact';
import { collectionBonus, type CollectionBonus } from './collection';
import { HEROES, heroDef } from './data';
import { powerOf } from './progression';
import type { SaveData } from './types';

export interface ArtifactFocus { heroId: string; artifactId: string }
export type ArtifactFocusState = 'none' | 'active' | 'hero_not_owned' | 'not_main' | 'unknown_artifact' | 'wrong_hero' | 'equipped_elsewhere';
type Step = 'forge' | 'star' | 'grade' | 'level';
type StepState = 'ready' | 'shortfall' | 'requires_forge' | 'equipped_elsewhere' | 'already_forged' | 'max';
const heroIds = new Set(HEROES.map(h => h.id));
const zero = (): ArtifactCost => ({shards:0,materials:0,coins:0});
const add = (a: ArtifactCost, b: ArtifactCost): ArtifactCost =>
  ({shards:a.shards+b.shards,materials:a.materials+b.materials,coins:a.coins+b.coins});
const walletOf = (save: SaveData): ArtifactWallet =>
  ({shards:save.artifactShards,materials:save.expedition.materials,coins:save.coins});
const shortage = (cost: ArtifactCost, wallet: ArtifactWallet): ArtifactCost =>
  ({shards:Math.max(0,cost.shards-wallet.shards),materials:Math.max(0,cost.materials-wallet.materials),coins:Math.max(0,cost.coins-wallet.coins)});
const affordable = (gap: ArtifactCost) => gap.shards===0 && gap.materials===0 && gap.coins===0;
function ownsHero(save: SaveData, id: string) { return heroIds.has(id) && Object.hasOwn(save.heroes,id); }

function mainMembers(save: SaveData) {
  const seen = new Set<string>();
  return save.formation.slice(0,5).flatMap((id, slot) => {
    if (!id || !ownsHero(save,id) || seen.has(id)) return [];
    seen.add(id);
    return [{heroId:id,slot}];
  });
}
function equippedHolder(state: ArtifactState, id: string) {
  return Object.entries(state.equippedByHero).find(([,item])=>item===id)?.[0] ?? null;
}

/** A stale focus does not silently select a new recipient, even when the item is still usable in hero detail. */
export function artifactFocusState(save: SaveData, focus: ArtifactFocus | null = null): ArtifactFocusState {
  if (!focus) return 'none';
  if (!ownsHero(save,focus.heroId)) return 'hero_not_owned';
  if (!mainMembers(save).some(m=>m.heroId===focus.heroId)) return 'not_main';
  const def=artifactDef(focus.artifactId);
  if (!def) return 'unknown_artifact';
  if (def.heroId!==null && def.heroId!==focus.heroId) return 'wrong_hero';
  const holder=equippedHolder(save.artifacts,def.id);
  if (holder && holder!==focus.heroId) return 'equipped_elsewhere';
  return 'active';
}

export interface ArtifactStepQuote {
  step: Step;
  /** Null means the step cannot advance (already forged or capped), never a free purchase. */
  cost: ArtifactCost | null;
  missing: ArtifactCost | null;
  affordable: boolean;
  canAct: boolean;
  status: StepState;
  nextValue: number | null;
  itemAfter: ArtifactEffect | null;
}
export interface ArtifactEffect {
  bonuses: ReturnType<typeof artifactItemBonuses>;
  /** Additional skill multiplier when this item is actually equipped; e.g. 0.10 = +10%. */
  skillBonus: number;
}
export interface ArtifactMilestoneQuote {
  cost: ArtifactCost;
  missing: ArtifactCost;
  affordable: boolean;
  reached: boolean;
  /** A budget estimate, not a multi-purchase action. */
  target: {star:number;grade:number;level:number};
}

function effectFor(state: ArtifactState, heroId: string, artifactId: string): ArtifactEffect {
  // Item-only effects, independent of who currently holds the real item.
  // Project local maps, not the live save; do not expose them to the caller.
  const asEquipped={...state,owned:{...state.owned,[artifactId]:true},equippedByHero:{[heroId]:artifactId}};
  return {bonuses:artifactItemBonuses(state,artifactId),skillBonus:artifactSkillBonus(asEquipped,heroId)};
}

function milestone(state:ArtifactState, id:string, wallet:ArtifactWallet, star:number, grade:number, level:number): ArtifactMilestoneQuote {
  const owned=!!state.owned[id], currStar=state.stars[id]??0, currGrade=state.grades[id]??0, currLevel=state.levels[id]??0;
  let cost=owned ? zero() : artifactForgeCost(id)!;
  for (let i=currStar;i<star;i++) cost=add(cost,artifactStarCost({...state,stars:{[id]:i}},id)!);
  for (let i=currGrade;i<grade;i++) cost=add(cost,artifactGradeCost({...state,grades:{[id]:i}},id)!);
  for (let i=currLevel;i<level;i++) cost=add(cost,{...zero(),coins:artifactUpgradeCost({...state,levels:{[id]:i}},id)!});
  const missing=shortage(cost,wallet);
  return {cost,missing,affordable:affordable(missing),reached:owned&&currStar>=star&&currGrade>=grade&&currLevel>=level,
    target:{star,grade,level}};
}

function candidate(save:SaveData, heroId:string, def:ArtifactDef, hasSignature:boolean, collect:CollectionBonus) {
  const state=save.artifacts, id=def.id, wallet=walletOf(save), owned=!!state.owned[id],
    star=state.stars[id]??0, grade=state.grades[id]??0, level=state.levels[id]??0;
  const holder=equippedHolder(state,id), equipped=holder===heroId,
    occupied=holder!==null&&!equipped;
  const kind=def.heroId===null ? 'generic' as const : 'signature' as const;
  // Existing equipped or owned generic investment takes precedence over new forging.
  // An occupied generic is informational only: still belongs to its current holder.
  const guidance=occupied ? 'occupied' as const : equipped ? 'equipped' as const :
    kind==='signature' ? 'signature' as const : owned ? 'owned_generic' as const :
      !hasSignature ? 'generic_fallback' as const : 'optional_generic' as const;
  const forge=owned ? null : artifactForgeCost(id);
  const starCost=artifactStarCost(state,id), gradeCost=artifactGradeCost(state,id), levelCost=artifactUpgradeCost(state,id);
  const quote=(step:Step,cost:ArtifactCost|null,nextValue:number|null):ArtifactStepQuote=>{
    if (!cost) return {step,cost:null,missing:null,affordable:false,canAct:false,status:step==='forge'?'already_forged':'max',nextValue:null,itemAfter:null};
    const missing=shortage(cost,wallet), canPay=affordable(missing);
    const status:StepState=occupied ? 'equipped_elsewhere' : step!=='forge'&&!owned ? 'requires_forge' : canPay ? 'ready' : 'shortfall';
    const after=step==='star' ? {...state,stars:{...state.stars,[id]:star+1}} :
      step==='grade' ? {...state,grades:{...state.grades,[id]:grade+1}} :
      step==='level' ? {...state,levels:{...state.levels,[id]:level+1}} : state;
    return {step,cost,missing,affordable:canPay,canAct:status==='ready',status,nextValue,itemAfter:effectFor(after,heroId,id)};
  };
  // Exact current power and conditional "if equipped" power. Never move the actual item.
  const hero=save.heroes[heroId], currentPower=powerOf(hero,state,collect);
  const projection=occupied ? null : equipArtifact({...state,owned:{...state.owned,[id]:true}},save.heroes,heroId,id);
  const equippedPower=projection?.ok ? powerOf(hero,projection.state,collect) : null;
  return { heroId, artifactId:id, artifactName:def.name, kind, guidance,
    signatureHeroId:def.heroId, owned, holderHeroId:holder, equipped, occupied,
    canEquip:owned&&!occupied&&!equipped,
    primaryHint:occupied ? 'none' as const : !owned ? 'forge' as const : !equipped ? 'equip' as const : star<MAX_ARTIFACT_STAR ? 'star' as const : 'none' as const,
    star,grade,level, gradeName:ARTIFACT.grades[grade].name,
    currentItem:owned ? effectFor(state,heroId,id) : null,
    // Unowned preview is explicitly conditional, not a claim of live power.
    equipPreview:equippedPower===null?null:{currentPower,ifEquippedPower:equippedPower,delta:equippedPower-currentPower,
      replacesArtifactId:equipped?null:state.equippedByHero[heroId]??null,requiresForge:!owned},
    steps:{forge:quote('forge',forge,forge?0:null),star:quote('star',starCost,starCost?star+1:null),
      grade:quote('grade',gradeCost,gradeCost?grade+1:null),level:quote('level',levelCost===null?null:{...zero(),coins:levelCost},levelCost===null?null:level+1)},
    milestones:{firstStar:milestone(state,id,wallet,1,0,0),threeStar:milestone(state,id,wallet,3,0,0),
      fiveStar:milestone(state,id,wallet,MAX_ARTIFACT_STAR,0,0),initialForm:milestone(state,id,wallet,3,1,0),
      full:milestone(state,id,wallet,MAX_ARTIFACT_STAR,MAX_ARTIFACT_GRADE,ARTIFACT.maxLevel)},
  };
}
export type ArtifactFocusCandidate = ReturnType<typeof candidate>;

/**
 * Read-only, current five deployed slots only. Return independent choices, never pick one for the player.
 * Every generic is a single account-wide item: the same free item can be previewed for several heroes,
 * but only one can equip it at a time. A shared wallet is not reserved by any quote.
 * Call again immediately before showing a confirmation; actual transactions remain artifact.ts.
 */
export function artifactFocusGuide(save:SaveData, focus:ArtifactFocus|null=null) {
  const collect=collectionBonus(save);
  const members=mainMembers(save).map(({heroId,slot})=>{
    const signature=ARTIFACT.items.filter(item=>item.heroId===heroId);
    const generic=ARTIFACT.items.filter(item=>item.heroId===null);
    const choices=[...signature,...generic].map(def=>candidate(save,heroId,def,signature.length>0,collect));
    // Presentation hints only. Do not hide an existing generic if a signature becomes available later.
    const priority={equipped:0,owned_generic:1,signature:2,generic_fallback:3,optional_generic:4,occupied:5};
    choices.sort((a,b)=>priority[a.guidance]-priority[b.guidance]);
    return {heroId,slot,heroName:heroDef(heroId).name,hasSignature:signature.length>0,choices};
  });
  const status=artifactFocusState(save,focus);
  const selected=focus ? members.find(m=>m.heroId===focus.heroId)?.choices.find(c=>c.artifactId===focus.artifactId)??null : null;
  return { wallet:walletOf(save), members,
    selection:{requested:focus?{heroId:focus.heroId,artifactId:focus.artifactId}:null,status,selected},
    defaultGuidance:'forge-and-star' as const,
  };
}
