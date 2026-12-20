import { expect,it } from 'vitest';
import { newSave, migrateSave, exportSaveCode, importSaveCode } from '../src/core/save';
import { enemyFormation, playerFormation, stageEnemyFormation } from '../src/core/battle';
import { artifactSkillBonus } from '../src/core/artifact';
import { awakeningBonuses } from '../src/core/awakening';
import { heroDef, STAGES } from '../src/core/data';
import { skillTrainingStatus, upgradeSkill, trainingSkillBonus } from '../src/core/skills';

it('书不足不扣材、升一级只扣该档、满级拒绝且旧档默认一级',()=>{
  const s=newSave(0); const id='xiaoqiao';
  expect(skillTrainingStatus(s,id)).toMatchObject({level:1,bonus:0,canUpgrade:false});
  expect(upgradeSkill(s,id)).toMatchObject({ok:false,reason:'insufficient_books'});
  expect(upgradeSkill(s,'nobody')).toMatchObject({ok:false,reason:'hero_not_owned'});
  const {skillBooks,...old}=s;
  const a=migrateSave({...old,version:10});
  a.skillBooks=4;
  const out=upgradeSkill(a,id);
  if(!out.ok) throw Error(out.reason);
  expect(out.save.skillBooks).toBe(0);
  expect(out.save.heroes[id].skillLevel).toBe(2);
  expect(a.skillBooks).toBe(4);
  expect(importSaveCode(exportSaveCode(out.save))).toEqual(out.save);
  out.save.heroes[id].skillLevel=10;
  expect(upgradeSkill(out.save,id)).toMatchObject({ok:false,reason:'max_level'});
  expect(()=>migrateSave({...s,skillBooks:-1})).toThrow(/技能书/);
});
it('技能等级、突破和神兵对基础主动技能倍率相加；治疗与伤害同规则',()=>{
  const s=newSave(0);
  s.heroes.guanyu={id:'guanyu',level:12,shards:0,skillLevel:6,awakening:4};
  s.heroes.xiaoqiao={...s.heroes.xiaoqiao,skillLevel:10,awakening:3};
  s.formation=['guanyu',null,'xiaoqiao',null,null];
  s.artifacts={...s.artifacts,owned:{sig_guanyu:true},stars:{sig_guanyu:3},grades:{sig_guanyu:1},equippedByHero:{guanyu:'sig_guanyu'}};
  expect(artifactSkillBonus(s.artifacts,'guanyu')).toBeGreaterThan(0);
  for(const c of playerFormation(s)){
    const h=s.heroes[c.id];
    expect(c.skillMultiplier).toBeCloseTo(heroDef(c.id).skill.multiplier * (1 + awakeningBonuses(h).skill +
      artifactSkillBonus(s.artifacts,c.id) + trainingSkillBonus(h)));
  }
});

it('第六章数值校准使用同一战斗入口，展示等级仍是整数',()=>{
  const stage=STAGES.find(s=>s.id==='6-6')!;
  const enemies=stageEnemyFormation(stage);
  const plain=enemyFormation(stage.enemies,stage.enemyLevel);
  expect(enemies.every(h=>h.level===stage.enemyLevel)).toBe(true);
  expect(enemies[0].maxHp).not.toBe(plain[0].maxHp);
  expect(enemies[0].maxHp).toBeGreaterThan(enemyFormation(stage.enemies,Math.floor(stage.enemyGrowthLevel!))[0].maxHp);
});
