import { ARTIFACT, equipArtifact, forgeArtifact, starUpArtifact, gradeUpArtifact, upgradeArtifact } from '../src/core/artifact';
import { upgradeSkill } from '../src/core/skills';
import type { SaveData } from '../src/core/types';

export function focusArtifact(save: SaveData, preferredIds: readonly string[]) {
  for (const id of preferredIds) {
    const item = ARTIFACT.items.find(a => a.heroId === id);
    if (item && Object.hasOwn(save.heroes,id)) return { heroId:id, artifactId:item.id };
  }
  return null;
}

export function upgradeFocus(save: SaveData, focus: NonNullable<ReturnType<typeof focusArtifact>>, options?: { mark?: (source:string)=>void; grades?: boolean }) {
  const { heroId, artifactId } = focus;
  const commit = (out: ReturnType<typeof forgeArtifact>, source: string) => {
    if (!out.ok) return false;
    save.artifacts = out.state;
    save.artifactShards = out.wallet.shards;
    save.expedition = { ...save.expedition, materials: out.wallet.materials };
    save.coins = out.wallet.coins;
    options?.mark?.(source);
    return true;
  };
  const wallet = () => ({ shards:save.artifactShards, materials:save.expedition.materials, coins:save.coins });
  if (!save.artifacts.owned[artifactId]) commit(forgeArtifact(save.artifacts,save.heroes,artifactId,wallet()), "artifact-forge");
  if (save.artifacts.owned[artifactId]) {
    if (save.artifacts.equippedByHero[heroId] !== artifactId) {
      const equip = equipArtifact(save.artifacts,save.heroes,heroId,artifactId);
      if(equip.ok) save.artifacts=equip.state;
    }
    while (commit(starUpArtifact(save.artifacts,save.heroes,artifactId,wallet()), "artifact-star")) { /* configured cap */ }
    // Separate opt-in pressure arm: actually pay grade and enhancement costs.
    // Baseline does not buy either, so no baseline timing claim for them.
    if (options?.grades) {
      while (commit(gradeUpArtifact(save.artifacts,save.heroes,artifactId,wallet()), "artifact-grade")) { /* configured cap */ }
      for (;;) {
        const out=upgradeArtifact(save.artifacts,save.heroes,artifactId,save.coins);
        if (!out.ok) break;
        save.artifacts=out.state; save.coins=out.coins;
        options.mark?.("artifact-level");
      }
    }
  }
  for (;;) {
    const u=upgradeSkill(save,heroId);
    if (!u.ok) break;
    Object.assign(save,u.save);
    options?.mark?.("skill-upgrade");
  }
}

export interface Balances { coins:number; ingots:number; heroShards:number; shardChoice:number; artifactShards:number; artifactMaterials:number; skillBooks:number }
const zero = ():Balances => ({coins:0,ingots:0,heroShards:0,shardChoice:0,artifactShards:0,artifactMaterials:0,skillBooks:0});
export function balances(save:SaveData):Balances {
  return {coins:save.coins,ingots:save.ingots,heroShards:Object.values(save.heroes).reduce((n,h)=>n+h.shards,0),
    shardChoice:save.shardChoice,artifactShards:save.artifactShards,artifactMaterials:save.expedition.materials,skillBooks:save.skillBooks};
}
export function makeLedger() {
  const produced=zero(),used=zero();
  const keys=Object.keys(produced) as (keyof Balances)[];
  return {
    track(save:SaveData,turn:()=>void) {
      const before=balances(save); turn(); const after=balances(save);
      for(const key of keys){
        const delta=after[key]-before[key];
        if(delta>=0) produced[key]+=delta;
        else used[key]-=delta;
      }
    },
    average(days:number){ return keys.map(key=>({material:key,perDayIn:(produced[key]/days).toFixed(2),perDayOut:(used[key]/days).toFixed(2)})); }
  };
}
