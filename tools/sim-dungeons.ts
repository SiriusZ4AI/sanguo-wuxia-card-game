import { DUNGEONS, challengeDungeon } from '../src/core/dungeons';
import { STAGES } from '../src/core/data';
import { newSave } from '../src/core/save';
const profiles = [
  { chapter: 0, level: 5, star: 0, team: ['zhangfei','zhaoyun','xiaoqiao'] },
  { chapter: 2, level: 16, star: 0, team: ['zhangfei','zhaoyun','huangzhong','zhugeliang','xiaoqiao'] },
  { chapter: 4, level: 25, star: 1, team: ['zhangfei','zhaoyun','huangzhong','zhugeliang','xiaoqiao'] },
];
for (const profile of profiles) {
  const result: Record<string, number> = {};
  for (let i=0; i<64; i++) {
    const now=new Date(2026, 11, 19+i, 12).getTime();
    const save=newSave(now);
    save.clearedStages=STAGES.filter(s=>s.chapter<=profile.chapter).map(s=>s.id);
    save.formation=Array.from({length:5},(_,j)=>profile.team[j]??null);
    for(const id of profile.team) save.heroes[id]={id,level:profile.level,star:profile.star,shards:0};
    for(const dungeon of DUNGEONS.dungeons) {
      const tier=[...dungeon.tiers].reverse().find(t=>t.unlockChapter<=profile.chapter)!;
      const out=challengeDungeon(save,{dungeonId:dungeon.id,tierId:tier.id,mode:'fight',shardHeroId:profile.team[0]},now);
      if(!out.ok) throw Error(out.reason);
      result[dungeon.id]=(result[dungeon.id]??0)+Number(out.won);
    }
  }
  console.log(profile.chapter,profile.level, '各本首战胜数 /64', result);
}
