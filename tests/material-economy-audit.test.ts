import { describe, expect, it } from 'vitest';
import { newSave } from '../src/core/save';
import { applyReward } from '../src/core/daily';
import { recruit } from '../src/core/gacha';
import { mulberry32 } from '../src/core/rng';
import { ARTIFACT } from '../src/core/artifact';
import { MaterialEconomyAudit } from '../tools/material-economy-audit';
import { upgradeFocus } from '../tools/material-ledger';

const focus = {heroId:'guanyu',artifactId:'sig_guanyu'};
describe('offline material audit',()=>{
  it('separates gross same-day rewards and expenditure, reconciles initial and final, leaves save intact',()=>{
    const s=newSave(0), audit=new MaterialEconomyAudit();
    audit.start(s); audit.startDay(1);
    applyReward(s,{tickets:1,coins:123,skillBooks:4}); audit.mark(s,'reward');
    recruit(s,1,mulberry32(42),0); audit.mark(s,'recruit');
    s.coins-=100; audit.mark(s,'level');
    const before=JSON.stringify(s);
    audit.endDay(s,null,[],null); audit.finish(s,null);
    const r=audit.report(1);
    expect(r.sources.reward.incoming.coins).toBe(123);
    expect(r.sources.recruit.outgoing.tickets).toBe(1);
    expect(r.sources.level.outgoing.coins).toBe(100);
    expect(r.incoming.tickets).toBe(1);
    expect(r.final.tickets).toBe(0);
    expect(r.initial.coins+123-100).toBe(r.final.coins);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('rejects a missing transaction mark',()=>{
    const s=newSave(0), audit=new MaterialEconomyAudit();
    audit.start(s);audit.startDay(1);
    applyReward(s,{coins:1});
    expect(()=>audit.endDay(s,null,[],null)).toThrow('untracked coins');
  });
  it('uses real forge/star/grade/level payments, baseline does not acquire grade/level',()=>{
    const s=newSave(0);
    s.heroes.guanyu={id:'guanyu',level:1,shards:0};
    s.coins=1_000_000;s.artifactShards=1000;s.expedition.materials=1000;s.skillBooks=1000;
    const base=structuredClone(s);
    upgradeFocus(base,focus);
    expect(base.artifacts.stars[focus.artifactId]).toBe(5);
    expect(base.artifacts.grades[focus.artifactId]??0).toBe(0);
    expect(base.artifacts.levels[focus.artifactId]??0).toBe(0);
    const audit=new MaterialEconomyAudit();
    audit.start(s);audit.startDay(1);
    upgradeFocus(s,focus,{grades:true,mark:source=>audit.mark(s,source)});
    audit.endDay(s,focus,[focus.heroId],null);audit.finish(s,focus);
    const r=audit.report(1);
    expect(r.sources['artifact-forge'].outgoing.artifactShards).toBe(ARTIFACT.forge.sig.shards);
    expect(r.sources['artifact-star'].outgoing.artifactMaterials).toBe(ARTIFACT.starCosts.reduce((n,x)=>n+x.materials,0));
    expect(r.sources['artifact-grade'].outgoing.coins).toBe(230000);
    expect(r.sources['artifact-grade'].outgoing.artifactMaterials).toBe(155);
    expect(r.sources['artifact-level'].outgoing.coins).toBe(31600);
    expect(r.sources['skill-upgrade'].outgoing.skillBooks).toBe(110);
    expect(r.milestones.formed.count).toBe(1);
  });
});
