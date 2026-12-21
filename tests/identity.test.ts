import { expect, test } from 'vitest';
import { identityStatus, setIdentity } from '../src/core/identity';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { claimCumulative, newShopState, SHOP } from '../src/core/shop';
import { HEROES, STAGES } from '../src/core/data';
import tower from '../config/tower.json';

function pick(save: ReturnType<typeof newSave>, id: string) {
  const status = identityStatus(save);
  return [...status.titles, ...status.frames].find(row => row.id === id)!;
}

test('目录有早中晚期且条件真实存在，新档无佩戴，不自动领或解锁', () => {
  const save = newSave(0);
  const status = identityStatus(save);
  expect(status).toMatchObject({ title: null, frame: null });
  const catalog = [...status.titles, ...status.frames];
  expect(status.titles).toHaveLength(12);
  expect(status.frames).toHaveLength(10);
  expect(new Set(catalog.map(e => e.id)).size).toBe(catalog.length);
  expect(catalog.every(e => !e.selected && !e.unlocked && Number.isFinite(e.required))).toBe(true);
  for (const e of catalog) {
    if (e.metric === 'stage') expect(STAGES.some(s => s.id === e.target)).toBe(true);
    if (e.metric === 'tower') expect(tower.floors.some(f => f.floor === e.target)).toBe(true);
    if (e.metric === 'recharge') expect(SHOP.cumulative.some(t => t.amount === e.target)).toBe(true);
  }
});

test('v28 已达到的进度立即可用，无需领奖，图鉴排除未知武将', () => {
  const old = newSave(0);
  old.version = 28;
  old.clearedStages = ['6-8'];
  old.towerCleared = 30;
  old.arena.wins = 20;
  old.spending.total = 6000;
  for (const {id} of HEROES.slice(0, 12)) old.heroes[id] = {id, level:1, shards:0};
  old.heroes.zhaoyun.affinityXp = 240;
  old.heroes.zhaoyun.awakening = 3;
  old.heroes.unknown = {id:'unknown',level:1,shards:0};
  const save = migrateSave(old);
  expect(save.version).toBe(31);
  expect(save.identity).toEqual({titleId:null,frameId:null});
  for (const id of ['hanzhong','hanzhong-jade','summit','arena-red','ingot-steward','gatherer','bond-river','awakened']) {
    expect(pick(save,id).unlocked, id).toBe(true);
  }
  expect(pick(save,'gatherer').current).toBe(HEROES.filter(h=>Object.hasOwn(old.heroes,h.id)).length);
  expect(save.spending.claimed).toEqual([]);
  expect(save.achievements.claimed).toEqual([]);
  expect(save.codex.claimed).toEqual([]);
  expect(save.ingots).toBe(old.ingots);
  expect(save.coins).toBe(old.coins);
});

test('模拟累充按已有档位直读，不更改商城领取流程或资产', () => {
  const save = newSave(0);
  save.shop = {...newShopState(),totalSpent:648};
  const before = structuredClone(save);
  expect(pick(save,'legacy-first-edge')).toMatchObject({current:648,required:328,unlocked:true});
  expect(pick(save,'legacy-bronze').unlocked).toBe(true);
  expect(pick(save,'legacy-silver').unlocked).toBe(false);
  expect(save).toEqual(before);
  expect(claimCumulative(save,648)).not.toBeNull();
  expect(identityStatus(save).frame).toBeNull();
  expect(save.shop.cumulativeClaimed).toEqual([648]);
});

test('保留旧商城已佩戴已拥有外观；旧空值及新档未知、类别串用或锁定 ID 清空', () => {
  const save = newSave(0);
  save.shop={...newShopState(), titles:['汉中凯旋'], frames:['silver'],equippedTitle:'汉中凯旋',equippedFrame:'silver'};
  const migrated=migrateSave({...save,version:28});
  expect(migrated.identity).toEqual({titleId:'hanzhong',frameId:'legacy-silver'});
  expect(identityStatus(migrated)).toMatchObject({title:{name:'汉中凯旋'},frame:{name:'白银头像框'}});
  expect(migrateSave({...migrated,identity:{titleId:'summit',frameId:'fake'}}).identity)
    .toEqual({titleId:null,frameId:null});
  expect(migrateSave({...migrated,identity:{titleId:'awakened',frameId:'sprout'}}).identity)
    .toEqual({titleId:null,frameId:null});
  expect(migrateSave({...save,version:28,shop:{...save.shop,titles:[],equippedTitle:'bad'}}).identity.titleId).toBeNull();
});

test('宗师可根据当前积分或已有上季结算解锁；两者均失效则隐藏，资格回来自动恢复', () => {
  const save = newSave(0);
  save.arena.points = 1199;
  expect(pick(save,'arena-master')).toMatchObject({current:1199,required:1200,unlocked:false});
  save.arenaSeason = {season:'2026-12-21',lastDate:'2026-12-21',matches:0,
    previous:{season:'2026-12-14',points:1200,matches:3,claimed:false}};
  const equipped = setIdentity(save,'title','arena-master'); if (!equipped.ok) throw Error(equipped.reason);
  expect(identityStatus(equipped.save).title?.id).toBe('arena-master');
  equipped.save.arenaSeason = null;
  const loaded = importSaveCode(exportSaveCode(equipped.save));
  expect(loaded.identity.titleId).toBe('arena-master');
  expect(identityStatus(loaded).title).toBeNull();
  expect(setIdentity(loaded,'title','arena-master')).toMatchObject({ok:false,reason:'locked'});
  loaded.arena.points = 1200;
  expect(identityStatus(loaded).title?.id).toBe('arena-master');
});

test('佩戴和卸下互不干扰，往返保留，且不改任何经济或战斗状态', () => {
  const save=newSave(0); save.clearedStages=['1-8','2-8'];
  expect(setIdentity(save,'title','hanzhong')).toEqual({ok:false,reason:'locked'});
  expect(setIdentity(save,'title','sprout')).toEqual({ok:false,reason:'unknown_id'});
  expect(setIdentity(save,'invalid' as 'frame',null)).toEqual({ok:false,reason:'unknown_kind'});
  const r=setIdentity(save,'title','river-rookie'); if (!r.ok) throw Error(r.reason);
  const f=setIdentity(r.save,'frame','sprout'); if (!f.ok) throw Error(f.reason);
  expect(f.save).toEqual({...save,identity:{titleId:'river-rookie',frameId:'sprout'}});
  expect(save.identity).toEqual({titleId:null,frameId:null});
  const loaded=importSaveCode(exportSaveCode(f.save));
  expect(identityStatus(loaded)).toMatchObject({title:{id:'river-rookie'},frame:{id:'sprout'}});
  expect(setIdentity(loaded,'frame','sprout')).toMatchObject({ok:true,changed:false});
  expect(setIdentity(loaded,'title',null)).toMatchObject({ok:true,changed:true,save:{identity:{titleId:null,frameId:'sprout'}}});
});
