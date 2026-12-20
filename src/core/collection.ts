import config from '../../config/collection.json';
import { awakeningRank, BASE_AWAKENING } from './awakening';
import { starOf } from './stars';
import type { SaveData } from './types';

export const COLLECTION = config;
export interface CollectionBonus { atk: number; hp: number }
type CollectionSource = Pick<SaveData,'heroes'>;

export function collectionProgress(save: CollectionSource) {
  const heroes = Object.values(save.heroes);
  const metrics = {
    owned: heroes.length,
    stars: heroes.reduce((n,h)=>n+starOf(h),0),
    awakened: heroes.filter(h=>awakeningRank(h)>BASE_AWAKENING).length,
  };
  return config.tracks.map(track=>{
    const value=metrics[track.metric as keyof typeof metrics]??0;
    const current=[...track.tiers].reverse().find(t=>t.target<=value)??null;
    const next=track.tiers.find(t=>t.target>value)??null;
    return { ...track, value, current, next, remaining:next?next.target-value:0 };
  });
}

/** Best tier per track; track percentages add before one global multiplier. */
export function collectionBonus(save: CollectionSource): CollectionBonus {
  return collectionProgress(save).reduce((n,row)=>({
    atk:n.atk+(row.current?.atk??0),hp:n.hp+(row.current?.hp??0),
  }),{atk:0,hp:0});
}

export function withCollectionStats<T extends {atk:number;hp:number}>(stats:T, bonus:CollectionBonus):T {
  return { ...stats, atk:Math.round(stats.atk*(1+bonus.atk)),hp:Math.round(stats.hp*(1+bonus.hp)) };
}
