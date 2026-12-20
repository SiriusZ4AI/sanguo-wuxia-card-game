import { expect, test } from 'vitest';
import { HEROES, STAGES } from '../src/core/data';
import { makeCombatant, playerFormation } from '../src/core/battle';
import { powerOf } from '../src/core/progression';
import { previewReassignment, reassignHero } from '../src/core/reassignment';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { resetTalent, selectTalent, TALENTS, TALENT_BRANCHES, talentOption, talentProfile, talentStatus } from '../src/core/talents';

const id = 'zhaoyun';
function openSave() {
  const s = newSave(0);
  s.clearedStages = [TALENTS.unlockStage];
  s.coins = 15000;
  return s;
}

test('36 将按真实技能分 3 型，防止用定位误判群疗；三条都含取舍', () => {
  expect(STAGES.some(s=>s.id===TALENTS.unlockStage)).toBe(true);
  expect(HEROES.length).toBe(36);
  const tally = { focused: 0, area: 0, heal: 0 };
  for (const h of HEROES) {
    tally[talentProfile(h)]++;
    const options = TALENT_BRANCHES.map(branch=>talentOption(h,branch));
    expect(options.map(v=>v.id)).toEqual(TALENT_BRANCHES);
    for (const o of options) {
      expect(Object.values(o.effects).some(x=>x<0)).toBe(true);
      expect(Object.values(o.effects).some(x=>x>0)).toBe(true);
      expect(Object.values(o.effects).every(x=>Math.abs(x)<=0.05)).toBe(true);
    }
  }
  expect(tally).toEqual({ focused: 6, area: 24, heal: 6 });
  expect(talentProfile(HEROES.find(h=>h.name==='貂蝉')!)).toBe('heal');
});
test('通 6-6 才能选；未拥有、假分支和重复选择不扣资源', () => {
  const save = openSave();
  save.clearedStages = ['6-5'];
  expect(selectTalent(save,id,'attack')).toEqual({ok:false,reason:'not_unlocked'});
  expect(selectTalent(save,'__proto__','attack')).toEqual({ok:false,reason:'unknown_hero'});
  save.clearedStages.push(TALENTS.unlockStage);
  expect(selectTalent(save,id,'constructor' as never)).toEqual({ok:false,reason:'invalid_branch'});
  expect(selectTalent(save,id,'attack').ok).toBe(true);
  expect(selectTalent(save,id,'guard')).toEqual({ok:false,reason:'already_chosen'});
  expect(save.coins).toBe(15000);
  expect(talentStatus(save,id).branch).toBe('attack');
});
test('重置确认绑定当前分支，扣费一次、能力完全恢复，再选免费', () => {
  const s = openSave();
  const p0=powerOf(s.heroes[id]);
  const f0=playerFormation(s);
  selectTalent(s,id,'attack');
  expect(playerFormation(s).find(f=>f.id===id)!.atk).toBeGreaterThan(f0.find(f=>f.id===id)!.atk);
  expect(resetTalent(s,id,'tech')).toEqual({ok:false,reason:'stale'});
  s.coins = TALENTS.resetCoins - 1;
  expect(resetTalent(s,id,'attack')).toEqual({ok:false,reason:'insufficient_coins'});
  s.coins += 1;
  expect(resetTalent(s,id,'attack').ok).toBe(true);
  expect(s.coins).toBe(0);
  expect(resetTalent(s,id,'attack')).toEqual({ok:false,reason:'not_chosen'});
  expect(playerFormation(s)).toEqual(f0);
  expect(powerOf(s.heroes[id])).toBe(p0);
  expect(selectTalent(s,id,'guard').ok).toBe(true);
  expect(playerFormation(s).find(f=>f.id===id)!.maxHp).toBeGreaterThan(f0.find(f=>f.id===id)!.maxHp);
  expect(s.coins).toBe(0);
});
test('技分支加在实际玩家伤害/治疗技能倍率上，敌将不会串到玩家天赋', () => {
  const s = openSave();
  const before = playerFormation(s);
  for (const h of before) selectTalent(s,h.id,'tech');
  for (const hero of playerFormation(s)) {
    const old=before.find(h=>h.id===hero.id)!;
    const branch=talentStatus(s,hero.id).options.find(o=>o.id==='tech')!;
    const def=HEROES.find(h=>h.id===hero.id)!;
    expect(hero.speed).toBeGreaterThan(old.speed);
    expect(hero.skillMultiplier-old.skillMultiplier).toBeCloseTo(def.skill.multiplier*branch.effects.skill!,8);
    expect(makeCombatant(hero.id,1,'enemy',0,1,undefined,'tech')).toEqual(makeCombatant(hero.id,1,'enemy',0,1));
  }
});
test('无损换将与撤回只换养成，命格跟武将身份，预设不复制', () => {
  const s=openSave();
  s.heroes[id].level=20;
  const before=s.heroes.zhangfei.level;
  selectTalent(s,id,'attack');
  selectTalent(s,'zhangfei','guard');
  expect(previewReassignment(s,id,'zhangfei')?.retainedTalents).toEqual({from:'attack',to:'guard'});
  const next=reassignHero(s,id,'zhangfei')!.save;
  expect(next.heroes[id]).toMatchObject({talent:'attack',level:before});
  expect(next.heroes.zhangfei).toMatchObject({talent:'guard',level:20});
  expect(next.formationPresets).toEqual(s.formationPresets);
  expect(next.coins).toBe(s.coins);
  const restored = reassignHero(next,'zhangfei',id)!.save;
  expect(restored.heroes[id]).toMatchObject(s.heroes[id]);
  expect(restored.heroes.zhangfei).toMatchObject(s.heroes.zhangfei);
});
test('v22 无补发，v23 导入导出无损；未知或未解锁的词条不激活', () => {
  const old=openSave();
  old.version=22;
  old.heroes[id].talent='attack';
  const s=migrateSave(old);
  expect(s.version).toBe(23);
  expect(s.heroes[id].talent).toBeUndefined();
  expect(s.coins).toBe(old.coins);
  expect(s.heroes[id].equip).toEqual(old.heroes[id].equip);
  selectTalent(s,id,'tech');
  const loaded=importSaveCode(exportSaveCode(s));
  expect(loaded.heroes).toEqual(s.heroes);
  loaded.heroes[id].talent='unknown' as never;
  expect(migrateSave(loaded).heroes[id].talent).toBeUndefined();
  s.clearedStages=[];
  expect(migrateSave(s).heroes[id].talent).toBeUndefined();
});
