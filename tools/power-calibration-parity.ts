// Exact old/new battle trace parity; copy ONLY this script to reference worktree.
// Outputs one JSON line per selected battle, including full events and final teams.
import { playerFormation, runBattle, stageEnemyFormation } from '../src/core/battle';
import { STAGES } from '../src/core/data';
import { starterEquip } from '../src/core/equipment';
import { newSave } from '../src/core/save';
import { mulberry32 } from '../src/core/rng';
const roster=['zhangfei','guanyu','liubei','zhaoyun','xiaoqiao','huangzhong','caocao'];
for(const stage of STAGES){
  const save=newSave(0);
  save.formation=roster.slice(0,5);
  for(const id of roster) {
    const equip=starterEquip(id);
    for(const p of Object.values(equip)){p.quality='purple';p.level=5;}
    save.heroes[id]={id,level:Math.min(30,stage.enemyLevel+1),star:3,awakening:2,shards:0,
      talent:id==='liubei'?'tech':'guard',skillLevel:6,affinityXp:360,equip};
  }
  save.artifacts.owned.sig_guanyu=true;save.artifacts.equippedByHero.guanyu='sig_guanyu';
  save.artifacts.stars.sig_guanyu=3;save.artifacts.levels.sig_guanyu=2;save.artifacts.grades.sig_guanyu=1;
  for(let seed=10000;seed<10016;seed++){
    console.log(JSON.stringify({stage:stage.id,seed,result:runBattle(playerFormation(save),stageEnemyFormation(stage),mulberry32(seed))}));
  }
}
