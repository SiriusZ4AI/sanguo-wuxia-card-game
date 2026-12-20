import { expect, it } from 'vitest';
import { awardEliteVictory, eliteUnlocked, ELITE_STAGES } from '../src/core/elite';
import { ARTIFACT } from '../src/core/artifact';
import { STAGES } from '../src/core/data';
import { mulberry32 } from '../src/core/rng';
import { newSave } from '../src/core/save';

it('第4–6章各两关，不能跳过主线解锁；新旧首通保留且神兵碎片只发一次',()=>{
 const save=newSave(0);
 const rng=mulberry32(9);
 expect(ELITE_STAGES.map(x=>x.chapter)).toEqual([1,1,2,2,3,3,4,4,5,5,6,6]);
 expect(awardEliteVictory(save,'elite-4-1',rng)).toBeNull();
 save.clearedStages=STAGES.filter(s=>s.chapter<=4).map(s=>s.id);
 save.eliteCleared=['elite-1-1'];
 expect(eliteUnlocked(save,'elite-5-1')).toBe(false);
 const first=awardEliteVictory(save,'elite-4-1',rng)!;
 const repeat=awardEliteVictory(save,'elite-4-1',rng)!;
 expect(first.first).toBe(true);
 expect(repeat.first).toBe(false);
 expect(first.aShards-repeat.aShards).toBe(ARTIFACT.drops.eliteFirstClear);
 expect(first.coins).toBeGreaterThan(repeat.coins);
 expect(save.eliteCleared).toEqual(['elite-1-1','elite-4-1']);
 expect(save.artifactShards).toBe(first.aShards+repeat.aShards);
});
