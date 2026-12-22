import { expect, test } from 'vitest';
import { formationPowerBreakdown, heroPowerBreakdown, POWER_LAYERS } from '../src/core/power-breakdown';
import { heroPanelStats, powerFromStats, powerOf, statsAt } from '../src/core/progression';
import { applyArtifactAndAwakening, artifactBonuses } from '../src/core/artifact';
import { awakeningBonuses } from '../src/core/awakening';
import { collectionBonus, withCollectionStats } from '../src/core/collection';
import { playerFormation } from '../src/core/battle';
import { starterEquip } from '../src/core/equipment';
import { newSave,exportSaveCode,importSaveCode } from '../src/core/save';
import { starOf } from '../src/core/stars';
import { STAGES } from '../src/core/data';
import type { SaveData } from '../src/core/types';

function setup(){
  const s=newSave(0);
  s.clearedStages=STAGES.map(st=>st.id);
  s.formation=['zhangfei','guanyu','liubei','zhaoyun','xiaoqiao'];
  for(const id of ['guanyu','liubei','huangzhong','caocao']){
    s.heroes[id]={id,level:15,star:3,shards:0,equip:starterEquip(id)};
  }
  for(const id of s.formation){
    if(!id)continue;
    const h=s.heroes[id];h.level=25;h.star=4;h.awakening=2;h.talent='guard';h.skillLevel=5;h.affinityXp=360;
    for(const p of Object.values(h.equip??{})){p.quality='purple';p.level=5;}
  }
  s.artifacts.owned.sig_guanyu=true;s.artifacts.stars.sig_guanyu=3;s.artifacts.levels.sig_guanyu=2;s.artifacts.grades.sig_guanyu=1;
  s.artifacts.equippedByHero.guanyu='sig_guanyu';
  return s;
}
function freeze<T>(v:T):T {if(v&&typeof v==='object'&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}
test('分层有确定次序，四维与战力逐项勾稽；同实战起始属性和技能完全一致',()=>{
  const s=setup(), input=freeze(structuredClone(s)), v=formationPowerBreakdown(input);
  const fighters=playerFormation(input);
  expect(v.members).toHaveLength(5);
  expect(v.activeBonds.length).toBeGreaterThan(0);
  expect(v.layers.map(x=>x.key)).toEqual(POWER_LAYERS);
  const fields=['atk','hp','def','speed'] as const;
  for(const m of v.members){
    const f=fighters.find(x=>x.id===m.heroId)!;
    expect(m.stats).toEqual({atk:f.atk,hp:f.maxHp,def:f.def,speed:f.speed});
    expect(m.skill.multiplier).toBe(f.skillMultiplier);
    expect(m.total).toBe(powerFromStats(m.stats));
    for(const k of fields)expect(m.layers.reduce((n,l)=>n+l.stats[k],0)).toBe(m.stats[k]);
    expect(m.layers.reduce((n,l)=>n+l.power,0)).toBe(m.total);
    expect(m.layers.at(-1)?.afterStats).toEqual(m.stats);
  }
  for(const k of fields)expect(v.layers.reduce((n,l)=>n+l.stats[k],0)).toBe(v.stats[k]);
  expect(v.layers.reduce((n,l)=>n+l.power,0)).toBe(v.total);
  expect(v.members.reduce((n,m)=>n+m.total,0)).toBe(v.total);
  expect(input).toEqual(s);
});
test('原个人战力、竞技匹配数值保持逐项相同；上阵缘分只在阵容口径',()=>{
  const s=setup(), v=formationPowerBreakdown(s), cb=collectionBonus(s);
  let sum=0;
  for(const m of v.members){
    const h=s.heroes[m.heroId];
    const old=withCollectionStats(applyArtifactAndAwakening(statsAt(h.id,h.level,starOf(h),h.equip,h.talent,h.affinityXp),awakeningBonuses(h).stats,artifactBonuses(s.artifacts,h.id)),cb);
    const oldPower=Math.round(old.atk*6+old.hp*.6+old.def*4+old.speed*2);
    expect(m.personalPower).toBe(oldPower);
    expect(powerOf(h,s.artifacts,cb)).toBe(oldPower);
    const personal=heroPowerBreakdown(s,h.id,'personal')!;
    expect(personal.stats).toEqual(old);
    expect(personal.total).toBe(oldPower);
    sum+=oldPower;
  }
  expect(v.personalPower).toBe(sum);
  expect(v.total).toBeGreaterThan(sum);
  expect(heroPowerBreakdown(s,'huangzhong')!.activeBonds).toEqual([]);
  expect(heroPowerBreakdown(s,'huangzhong')!.scope).toBe('personal');
});
test('突破神兵叠同一基础而非二次相乘，技能质变另示不塞入面板四维',()=>{
  const s=setup(),h=s.heroes.guanyu;
  const v=heroPowerBreakdown(s,'guanyu')!;
  const raw=v.layers.find(x=>x.key==='affinity')!.afterStats;
  const combined=applyArtifactAndAwakening(raw,awakeningBonuses(h).stats,artifactBonuses(s.artifacts,h.id));
  expect(v.layers.find(x=>x.key==='artifact')!.afterStats).toEqual(combined);
  expect(v.skill.artifact).toBeGreaterThan(0);
  expect(v.skill.training).toBeGreaterThan(0);
  expect(v.skill.multiplier).toBeGreaterThan(v.skill.baseMultiplier);
  // Guard talent reduces attack; don't clamp the delta to zero.
  expect(v.layers.find(x=>x.key==='talent')!.stats.atk).toBeLessThan(0);
  const oldPower=v.total;h.skillLevel=10;
  const boosted=heroPowerBreakdown(s,'guanyu')!;
  expect(boosted.total).toBe(oldPower);
  expect(boosted.skill.multiplier).toBeGreaterThan(v.skill.multiplier);
});
test('空阵/重复/非法/未持有；无装备神兵时对应层为0',()=>{
  const s=newSave(0);s.formation=[null,null,null,null,null];
  expect(formationPowerBreakdown(s)).toMatchObject({members:[],total:0,personalPower:0,stats:{atk:0,hp:0,def:0,speed:0}});
  expect(heroPowerBreakdown(s,'unknown')).toBeNull();
  s.formation=['zhangfei','zhangfei','caocao',null,'unknown','zhaoyun'];
  const h=s.heroes.zhangfei;delete h.equip;
  const t=formationPowerBreakdown(s);
  expect(t.members.map(m=>m.heroId)).toEqual(['zhangfei']);
  expect(t.members[0].layers.filter(x=>['equipment','artifact','bond'].includes(x.key)).every(x=>x.power===0)).toBe(true);
  expect(t.members[0].stats).toEqual(heroPanelStats(h,s.artifacts,collectionBonus(s)));
});
test('现有v33往返后计算一致，没有新存档字段',()=>{
  const s=setup(), a=formationPowerBreakdown(s), loaded=importSaveCode(exportSaveCode(s));
  expect(loaded.version).toBe(33);
  expect(formationPowerBreakdown(loaded)).toEqual(a);
});

import { stagePowerGuidance, probeStageStrength, combatantPanelPower, probeFormationStrength } from '../src/core/stage-power-guidance';
import { stageEnemyFormation } from '../src/core/battle';
import { ARENA, arenaEnemyFormation, arenaOpponentPower } from '../src/core/arena';

test('主线敌军取真实 growthLevel，推荐是独立参考不冒充敌面板；空阵提示 none',()=>{
  const s=setup(), stage=STAGES.find(st=>st.id==='6-8')!;
  const t=stagePowerGuidance(s,stage);
  expect(t.enemyPower).toBe(combatantPanelPower(stageEnemyFormation(stage)));
  expect(t.referenceSource).toBe('stage');
  expect(t.referenceFactor).toBeCloseTo(.792);
  expect(t.recommendedPower).toBe(Math.round(t.enemyPower*t.referenceFactor));
  expect(t.ratio).toBe(t.playerPower/t.recommendedPower);
  expect(t.playerPower).toBe(formationPowerBreakdown(s).total);
  expect(t.legacyPersonalPower).toBe(formationPowerBreakdown(s).personalPower);
  expect(t.probe).toBeNull();
  // Same ID but changed stats: stale model reference cannot be reused.
  const changed=stagePowerGuidance(s,{...stage,enemyGrowthLevel:40});
  expect(changed.referenceSource).toBe('raw');
  expect(changed.recommendedPower).toBe(changed.enemyPower);
  s.formation=[null,null,null,null,null];
  expect(stagePowerGuidance(s,stage,{probe:true})).toMatchObject({playerPower:0,ratioBand:'none',probe:{band:'none',samples:0}});
});
test('独立固定抽样无写档、无真实结算；可用于竞技对手而不改匹配口径',()=>{
  const s=setup(),input=freeze(structuredClone(s)),stage=STAGES.find(st=>st.id==='3-4')!;
  const a=probeStageStrength(input,stage),b=stagePowerGuidance(input,stage,{probe:true});
  expect(a).toEqual(b.probe);
  expect(a.samples).toBe(16);
  expect(a.wins).toBeGreaterThanOrEqual(0);
  expect(a.wins).toBeLessThanOrEqual(16);
  expect(a.band).toBe(a.wins>=12?'dominant':a.wins<=4?'hard':'contest');
  expect(input).toEqual(s);
  const opp=ARENA.tiers.at(-1)!.opponents[0], foes=arenaEnemyFormation(opp),before=structuredClone(foes);
  expect(combatantPanelPower(foes)).toBe(arenaOpponentPower(opp));
  expect(probeFormationStrength(input,freeze(foes)).samples).toBe(16);
  expect(foes).toEqual(before);expect(input).toEqual(s);
});
test('48关参考配置均匹配当前真实敌阵，章节兜底明确非直接样本',()=>{
  const s=newSave(0);
  let direct=0,fallback=0;
  for(const stage of STAGES){
    const v=stagePowerGuidance(s,stage);
    expect(v.referenceSource).not.toBe('raw');
    expect(v.recommendedPower).toBeGreaterThan(0);
    if(v.referenceSource==='stage'){direct++;expect(v.referenceCrossings).toBeGreaterThanOrEqual(2);}
    else {fallback++;expect(v.referenceCrossings).toBeLessThan(2);}
  }
  expect([direct,fallback]).toEqual([39,9]);
});
