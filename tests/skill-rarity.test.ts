import { expect, it } from 'vitest';
import { HEROES } from '../src/core/data';

it('同类主动技能的最低高稀有度倍率不低于最高低稀有度倍率',()=>{
 const grade={R:0,SR:1,SSR:2};
 for(const h of HEROES) for(const low of HEROES){
   if(h.skill.kind!==low.skill.kind || h.skill.target!==low.skill.target || grade[h.rarity]<=grade[low.rarity]) continue;
   expect(h.skill.multiplier, h.id+' vs '+low.id).toBeGreaterThanOrEqual(low.skill.multiplier);
 }
});
