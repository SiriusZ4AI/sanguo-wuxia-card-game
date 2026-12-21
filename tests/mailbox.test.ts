import { expect, test } from 'vitest';
import { claimMail, MAILBOX, mailboxStatus, readMail, restoreMailbox, syncMailbox } from '../src/core/mailbox';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { arenaSeasonStatus, claimArenaSeason } from '../src/core/arena-season';

const DAY = 86400000;
const local = (d: number) => +new Date(2026, 11, d, 12);
const now = local(21);
const releaseId = 'release:1';
const weekId = 'arena:2026-12-14';
const eligible = () => ({ ...newSave(local(14)), clearedStages:['4-8'] });
function sync(save: ReturnType<typeof newSave>, time = now): ReturnType<typeof newSave> {
  const r = syncMailbox(save,time);
  if (!r.ok) throw Error(r.reason);
  return r.save;
}
function previous() {
  return { season:'2026-12-21',lastDate:'2026-12-21',matches:0,
    previous:{season:'2026-12-14',points:640,matches:3,claimed:false} };
}

test('版本信需过 4-8；查询纯读，双次同步同一时刻不补发', () => {
  const old = newSave(now);
  const before = structuredClone(old);
  expect(mailboxStatus(old,now)).toMatchObject({unread:0,claimable:0,hasRedDot:false});
  expect(old).toEqual(before);
  expect(sync(old).mailbox.rows).toEqual([]);
  const save = sync(eligible());
  expect(mailboxStatus(save,now)).toMatchObject({unread:1,claimable:1,hasRedDot:true});
  expect(mailboxStatus(save,now).rows[0]).toMatchObject({id:releaseId,expiresAt:now+14*DAY,attachment:{skillBooks:1},read:false});
  expect(syncMailbox(save,now)).toMatchObject({ok:true,changed:false});
  expect(sync(save,now+DAY).mailbox.rows).toHaveLength(1);
});

test('读信不领附件；一键领取只发一次技能书，标已读，刷新不重复', () => {
  const save=sync(eligible());
  const opened=readMail(save,releaseId,now); if (!opened.ok) throw Error(opened.reason);
  expect(mailboxStatus(opened.save,now)).toMatchObject({unread:0,claimable:1,hasRedDot:true});
  expect(opened.save.skillBooks).toBe(save.skillBooks);
  const claimed=claimMail(opened.save,null,now); if (!claimed.ok) throw Error(claimed.reason);
  expect(claimed.reward).toEqual({skillBooks:1});
  expect(Object.keys(claimed.save).filter(k => claimed.save[k as keyof typeof save] !== save[k as keyof typeof save]).sort()).toEqual(['mailbox','skillBooks']);
  expect(save.mailbox.rows[0].claimed).toBe(false);
  const loaded=importSaveCode(exportSaveCode(claimed.save));
  expect(loaded.skillBooks).toBe(save.skillBooks+1);
  expect(mailboxStatus(loaded,now)).toMatchObject({unread:0,claimable:0,hasRedDot:false});
  expect(claimMail(loaded,releaseId,now)).toEqual({ok:false,reason:'claimed'});
  expect(claimMail(loaded,null,now)).toEqual({ok:false,reason:'nothing_to_claim'});
});

test('v29 首同步不补发历史周信；本期版本信正常，且旧领奖状态保持', () => {
  const old={...eligible(),version:29,arenaSeason:previous()};
  old.skillBooks=5;
  old.identity.titleId=null;
  const save=migrateSave(old);
  expect(save.version).toBe(31);
  expect(save.mailbox.rows).toEqual([]);
  const next=sync(save);
  expect(next.mailbox.rows.map(row=>row.kind)).toEqual(['release']);
  expect(next.mailbox.arenaSeen).toBe('2026-12-14');
  expect(next.arenaSeason).toEqual(old.arenaSeason);
  expect(next.skillBooks).toBe(5);
  expect(arenaSeasonStatus(next,now).previous?.claimable).toBe(true);
});

test('同步后的新周结算只发通知，原竞技入口领周奖，不能从邮箱重复领', () => {
  const first=sync(newSave(local(14)),local(14));
  first.arenaSeason={season:'2026-12-14',lastDate:'2026-12-20',matches:3,previous:null};
  first.arena.points=640;
  const save=sync(first);
  expect(save.arenaSeason).toBe(first.arenaSeason);
  expect(mailboxStatus(save,now).rows[0]).toMatchObject({id:weekId,attachment:null,destination:'campaign:arena'});
  expect(claimMail(save,weekId,now)).toEqual({ok:false,reason:'no_attachment'});
  const reward=claimArenaSeason(save,'2026-12-14',now); if (!reward.ok) throw Error(reward.reason);
  expect(reward.save.mailbox).toBe(save.mailbox);
  expect(sync(reward.save).mailbox.rows).toHaveLength(1);
  expect(claimArenaSeason(reward.save,'2026-12-14',now)).toMatchObject({ok:false,reason:'claimed'});
});

test('到期边界未领即失效，清理后不补发；回拨冻结、不使已过期信复活', () => {
  const save=sync(eligible());
  expect(claimMail(save,releaseId,now+14*DAY-1).ok).toBe(true);
  expect(claimMail(save,releaseId,now+14*DAY)).toEqual({ok:false,reason:'expired'});
  expect(readMail(save,releaseId,now-1)).toEqual({ok:false,reason:'clock'});
  expect(claimMail(save,null,now-1)).toEqual({ok:false,reason:'clock'});
  expect(syncMailbox(save,now-1)).toEqual({ok:false,reason:'clock'});
  const expired=sync(save,now+14*DAY);
  expect(expired.skillBooks).toBe(save.skillBooks);
  expect(expired.mailbox.rows).toHaveLength(0);
  expect(expired.mailbox.releaseSeen).toBe(1);
  expect(mailboxStatus(expired,now)).toMatchObject({rows:[],clockBlocked:true});
  expect(sync(expired,now+15*DAY).mailbox.rows).toHaveLength(0);
});

test('满箱先踢最早已读的信，未领附件保留；损坏/重复流水拒绝', () => {
  const save = sync(eligible());
  save.mailbox.arenaSeen='2026-12-07';
  const ts = +new Date('2026-09-21T00:00:00Z');
  for(let i=0;i<MAILBOX.capacity-1;i++){
    save.mailbox.rows.push({kind:'arena',season:new Date(ts+i*7*DAY).toISOString().slice(0,10),
      points:640,read:i===4,claimed:false,deliveredAt:now-i});
  }
  save.arenaSeason=previous();
  const next=sync(save);
  expect(next.mailbox.rows).toHaveLength(MAILBOX.capacity);
  expect(next.mailbox.rows.some(r=>r.kind==='release')).toBe(true);
  expect(next.mailbox.rows.some(r=>r.kind==='arena' && r.season==='2026-12-14')).toBe(true);
  expect(next.mailbox.rows.some(r=>r.kind==='arena' && r.read)).toBe(false);
  expect(restoreMailbox(next.mailbox)).toEqual(next.mailbox);
  expect(()=>restoreMailbox({...next.mailbox,rows:[next.mailbox.rows[0],next.mailbox.rows[0]]})).toThrow('邮箱存档');
  expect(()=>restoreMailbox({...next.mailbox,releaseSeen:0})).toThrow('邮箱存档');
});
