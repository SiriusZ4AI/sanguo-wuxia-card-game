import { describe, expect, it } from 'vitest';
import { artifactFocusGuide, artifactFocusState } from '../src/core/artifact-focus';
import { ARTIFACT, artifactBonuses, artifactSkillBonus, equipArtifact, forgeArtifact, starUpArtifact, gradeUpArtifact } from '../src/core/artifact';
import { collectionBonus } from '../src/core/collection';
import { powerOf } from '../src/core/progression';
import { newSave, exportSaveCode, importSaveCode } from '../src/core/save';
import type { SaveData } from '../src/core/types';

const iron={heroId:'zhangfei',artifactId:'iron_blade'};
const addGuanyu=(s:SaveData)=>{s.heroes.guanyu={id:'guanyu',level:12,shards:0};s.formation[0]='guanyu';};
function deepFreeze<T>(obj:T):T {
  if(obj && typeof obj==='object' && !Object.isFrozen(obj)) {
    for(const value of Object.values(obj)) deepFreeze(value);
    Object.freeze(obj);
  }
  return obj;
}
function commit(s:SaveData, result:ReturnType<typeof forgeArtifact>) {
  if(!result.ok) throw new Error(result.reason);
  s.artifacts=result.state;
  s.artifactShards=result.wallet.shards;
  s.expedition.materials=result.wallet.materials;
  s.coins=result.wallet.coins;
}
function forge(s:SaveData,id:string) {
  commit(s,forgeArtifact(s.artifacts,s.heroes,id,{shards:s.artifactShards,materials:s.expedition.materials,coins:s.coins}));
}
function equip(s:SaveData,heroId:string,id:string) {
  const r=equipArtifact(s.artifacts,s.heroes,heroId,id);
  if(!r.ok) throw new Error(r.reason);
  s.artifacts=r.state;
}
describe('神兵 focus 只读引导',()=>{
  it('只看当前合法五格，没有主力不代替选择；忽略空、失效、重复格位',()=>{
    const s=newSave(0);
    s.formation=[null,'not-owned','zhangfei','zhangfei',null,'zhaoyun'];
    const view=artifactFocusGuide(s);
    expect(view.members.map(m=>[m.heroId,m.slot])).toEqual([['zhangfei',2]]);
    expect(view.selection.status).toBe('none');
    expect(view.selection.selected).toBeNull();
    s.formation=Array(5).fill(null);
    expect(artifactFocusGuide(s,iron).members).toEqual([]);
    expect(artifactFocusGuide(s,iron).selection.status).toBe('not_main');
  });
  it('无专属时显示三个真实通用候选，专属在位时仍保留可选通用',()=>{
    const s=newSave(0);addGuanyu(s);
    const view=artifactFocusGuide(s);
    const zhao=view.members.find(m=>m.heroId==='zhaoyun')!;
    expect(zhao.hasSignature).toBe(false);
    expect(zhao.choices.map(c=>c.guidance)).toEqual(['generic_fallback','generic_fallback','generic_fallback']);
    expect(zhao.choices.map(c=>c.artifactId)).toEqual(['iron_blade','silk_armor','jade_token']);
    const guan=view.members.find(m=>m.heroId==='guanyu')!;
    expect(guan.choices[0]).toMatchObject({kind:'signature',guidance:'signature',artifactId:'sig_guanyu',signatureHeroId:'guanyu'});
    expect(guan.choices.slice(1).every(c=>c.guidance==='optional_generic')).toBe(true);
    expect(artifactFocusState(s,{heroId:'zhaoyun',artifactId:'sig_guanyu'})).toBe('wrong_hero');
    expect(artifactFocusState(s,{heroId:'guanyu',artifactId:'not-an-item'})).toBe('unknown_artifact');
    expect(artifactFocusState(s,{heroId:'not-owned',artifactId:'iron_blade'})).toBe('hero_not_owned');
  });
  it('锻造报价刚好/差一；未锻造后续可看费用但不许误当可操作',()=>{
    const s=newSave(0);
    s.artifactShards=15;s.expedition.materials=5;
    let c=artifactFocusGuide(s,iron).selection.selected!;
    expect(c.steps.forge).toMatchObject({status:'shortfall',cost:{shards:15,materials:6,coins:0},missing:{shards:0,materials:1,coins:0},canAct:false});
    expect(c.steps.star).toMatchObject({status:'requires_forge',cost:{shards:10,materials:5,coins:0},affordable:true,canAct:false});
    expect(c.steps.grade.status).toBe('requires_forge');
    expect(c.steps.level.status).toBe('requires_forge');
    expect(c.milestones.initialForm.cost).toEqual({shards:62,materials:51,coins:20000});
    expect(c.milestones.initialForm.missing.materials).toBe(46);
    s.expedition.materials=6;
    c=artifactFocusGuide(s,iron).selection.selected!;
    expect(c.steps.forge).toMatchObject({status:'ready',canAct:true,missing:{shards:0,materials:0,coins:0}});
    expect(c.equipPreview?.requiresForge).toBe(true);
    expect(c.primaryHint).toBe('forge');
    s.artifactShards=14;
    expect(artifactFocusGuide(s,iron).selection.selected!.steps.forge.missing?.shards).toBe(1);
  });
  it('已锻造后升星、升格、强化各自独立报价且余额差一不误判',()=>{
    const s=newSave(0);s.artifactShards=25;s.expedition.materials=11;forge(s,'iron_blade');
    s.coins=1799;
    let c=artifactFocusGuide(s,iron).selection.selected!;
    expect(c.steps.star).toMatchObject({status:'ready',missing:{shards:0,materials:0,coins:0}});
    expect(c.steps.level).toMatchObject({status:'shortfall',missing:{shards:0,materials:0,coins:1}});
    s.expedition.materials=4;
    expect(artifactFocusGuide(s,iron).selection.selected!.steps.star.missing?.materials).toBe(1);
    s.expedition.materials=20;s.coins=19999;
    c=artifactFocusGuide(s,iron).selection.selected!;
    expect(c.steps.grade).toMatchObject({status:'shortfall',missing:{shards:0,materials:0,coins:1}});
    s.coins=20000;
    expect(artifactFocusGuide(s,iron).selection.selected!.steps.grade.status).toBe('ready');
    // Quotes neither reserve that balance nor promise a sequence of transactions.
    expect(s.expedition.materials).toBe(20);expect(s.coins).toBe(20000);
  });
  it('实际锻造/升星/升格/强化价格及效果和预览相同，深冻结输入无写档',()=>{
    const s=newSave(0);s.coins=100_000;s.expedition.materials=100;s.artifactShards=100;
    const view=artifactFocusGuide(deepFreeze(structuredClone(s)),iron);
    const c=view.selection.selected!;
    expect(view.selection.status).toBe('active');
    const before=JSON.stringify(s);
    forge(s,iron.artifactId);equip(s,iron.heroId,iron.artifactId);
    expect(powerOf(s.heroes.zhangfei,s.artifacts,collectionBonus(s))).toBe(c.equipPreview!.ifEquippedPower);
    let after=artifactFocusGuide(deepFreeze(structuredClone(s)),iron).selection.selected!;
    const target=after.steps.star.itemAfter!;
    expect(after.steps.star.status).toBe('ready');
    commit(s,starUpArtifact(s.artifacts,s.heroes,iron.artifactId,{shards:s.artifactShards,materials:s.expedition.materials,coins:s.coins}));
    expect(artifactBonuses(s.artifacts,iron.heroId)).toEqual(target.bonuses);
    expect(artifactSkillBonus(s.artifacts,iron.heroId)).toBe(target.skillBonus);
    after=artifactFocusGuide(s,iron).selection.selected!;
    const grade=after.steps.grade;
    expect(grade.cost).toEqual({shards:0,materials:20,coins:20000});
    commit(s,gradeUpArtifact(s.artifacts,s.heroes,iron.artifactId,{shards:s.artifactShards,materials:s.expedition.materials,coins:s.coins}));
    expect(artifactBonuses(s.artifacts,iron.heroId)).toEqual(grade.itemAfter!.bonuses);
    expect(artifactSkillBonus(s.artifacts,iron.heroId)).toBe(grade.itemAfter!.skillBonus);
    after=artifactFocusGuide(s,iron).selection.selected!;
    expect(after.steps.level.cost).toEqual({shards:0,materials:0,coins:1800});
    const snapshot=JSON.stringify(s);
    artifactFocusGuide(s,iron);
    expect(JSON.stringify(s)).toBe(snapshot);
    expect(view.wallet).toEqual({shards:100,materials:100,coins:100000});
    expect(JSON.parse(before).artifacts.owned).toEqual({});
  });
  it('按真实已投入进度报价，单件通用被别人装备时不许引导抢装/支出',()=>{
    const s=newSave(0);s.coins=100000;s.artifactShards=100;s.expedition.materials=100;
    forge(s,'iron_blade');equip(s,'zhaoyun','iron_blade');
    s.artifacts.stars.iron_blade=2;
    const c=artifactFocusGuide(s,iron).selection;
    expect(c.status).toBe('equipped_elsewhere');
    expect(c.selected).toMatchObject({owned:true,occupied:true,holderHeroId:'zhaoyun',guidance:'occupied',canEquip:false,equipPreview:null,primaryHint:'none'});
    expect(c.selected!.steps.star).toMatchObject({cost:{shards:22,materials:12,coins:0},canAct:false,status:'equipped_elsewhere'});
    expect(c.selected!.milestones.threeStar.cost).toEqual({shards:22,materials:12,coins:0});
    expect(artifactFocusGuide(s,{heroId:'zhaoyun',artifactId:'iron_blade'}).selection.selected!.guidance).toBe('equipped');
    expect(s.artifacts.equippedByHero.zhaoyun).toBe('iron_blade');
  });
  it('未装备的现有通用优先于再锻造，装备预览不抢占钱包或装备槽',()=>{
    const s=newSave(0);addGuanyu(s);
    s.artifactShards=15;s.expedition.materials=6;forge(s,'silk_armor');
    s.artifacts.levels.silk_armor=4;
    const view=artifactFocusGuide(s,{heroId:'guanyu',artifactId:'silk_armor'});
    expect(view.members[0].choices[0]).toMatchObject({artifactId:'silk_armor',guidance:'owned_generic',canEquip:true,primaryHint:'equip'});
    expect(view.selection.selected!.equipPreview?.requiresForge).toBe(false);
    expect(view.selection.selected!.equipPreview?.delta).toBeGreaterThan(0);
    expect(s.artifacts.equippedByHero).toEqual({});
    expect(s.artifactShards).toBe(0);
    expect(s.expedition.materials).toBe(0);
  });
  it('换主力标记旧 focus 已离阵，不自动迁移；专属够钱后仍尊重原选项及投资',()=>{
    const s=newSave(0);addGuanyu(s);s.coins=100000;s.artifactShards=15;s.expedition.materials=6;
    const guanGeneric={heroId:'guanyu',artifactId:'iron_blade'};
    forge(s,'iron_blade');equip(s,'guanyu','iron_blade');
    s.artifacts.stars.iron_blade=3;
    s.artifactShards=30;s.expedition.materials=10;
    const before=JSON.stringify(s);
    const view=artifactFocusGuide(s,guanGeneric);
    expect(view.members[0].choices[0]).toMatchObject({artifactId:'iron_blade',guidance:'equipped'});
    expect(view.selection.status).toBe('active');
    const next=artifactFocusGuide(s,{heroId:'guanyu',artifactId:'sig_guanyu'});
    expect(next.selection.selected!.steps.forge.canAct).toBe(true);
    expect(next.selection.selected!.equipPreview?.replacesArtifactId).toBe('iron_blade');
    expect(JSON.stringify(s)).toBe(before);
    s.formation[0]='zhangfei';
    expect(artifactFocusGuide(s,guanGeneric).selection).toEqual({requested:guanGeneric,status:'not_main',selected:null});
    expect(s.artifacts.stars.iron_blade).toBe(3);
    expect(s.artifacts.equippedByHero.guanyu).toBe('iron_blade');
    s.formation[0]='guanyu';
    expect(artifactFocusState(s,guanGeneric)).toBe('active');
  });
  it('已五星神品满级无付费下一阶，阶段完成不产生免费按钮；旧档 v33 往返无改动',()=>{
    const s=newSave(0);s.coins=100000;s.artifactShards=100;s.expedition.materials=100;
    forge(s,'iron_blade');equip(s,'zhangfei','iron_blade');
    s.artifacts.stars.iron_blade=ARTIFACT.maxStar;
    s.artifacts.grades.iron_blade=ARTIFACT.grades.length-1;
    s.artifacts.levels.iron_blade=ARTIFACT.maxLevel;
    const snapshot=exportSaveCode(s);
    const c=artifactFocusGuide(s,iron).selection.selected!;
    expect(c.steps.forge.status).toBe('already_forged');
    for(const q of [c.steps.star,c.steps.grade,c.steps.level])expect(q).toMatchObject({status:'max',cost:null,missing:null,canAct:false});
    expect(c.milestones.full).toMatchObject({reached:true,cost:{shards:0,materials:0,coins:0}});
    expect(c.equipPreview).toMatchObject({delta:0,replacesArtifactId:null});
    expect(c.primaryHint).toBe('none');
    expect(exportSaveCode(s)).toBe(snapshot);
    const restored=importSaveCode(snapshot);
    expect(restored.version).toBe(33);
    expect(artifactFocusGuide(restored,iron).selection.selected).toEqual(c);
  });
});
