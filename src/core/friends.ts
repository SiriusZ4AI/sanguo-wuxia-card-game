import config from '../../config/friends.json';
import { aiProfilesAtAge, restoreLeaderboardDate } from './ai-leaderboard';
import { AI_ROSTER } from './ai-roster';
import { makeCombatant, playerFormation, type Combatant } from './battle';
import { BALANCE, heroDef } from './data';
import { todayKey } from './day-key';
import { expeditionTeamPower, startExpedition, type ExpeditionRun } from './expedition';
import { actionRng, pick } from './rng';
import { grantStamina } from './stamina';
import type { SaveData } from './types';

export const FRIENDS = config;
const known = new Set<string>(AI_ROSTER.map(a => a.id));
const dayIndex = (date: string) => Date.parse(date + 'T00:00:00Z') / 86400000;
export interface FriendsState {
  date: string; ids: string[]; added: string[]; sent: string[]; inbox: string[]; claimed: string[]; borrowed: number;
}
type Reason = 'not_unlocked' | 'clock' | 'stale_date' | 'unknown_friend' | 'already_friend' |
  'friends_full' | 'add_limit' | 'not_friend' | 'already_sent' | 'send_limit' | 'nothing_to_claim' |
  'borrow_limit' | 'invalid_slot' | 'duplicate_hero' | 'expedition_unavailable';
type Result<T> = { ok: false; reason: Reason } | { ok: true; value: T };

const makeDay = (date: string, ids: string[], inbox: string[]): FriendsState =>
  ({ date, ids, added: [], sent: [], inbox, claimed: [], borrowed: 0 });
const isId = (id: unknown): id is string => typeof id === 'string' && known.has(id);

export function restoreFriends(raw: unknown): FriendsState | null {
  if (raw == null) return null;
  const bad = () => { throw new Error('好友存档无效'); };
  if (!raw || typeof raw !== 'object') return bad();
  const d = raw as FriendsState;
  const date = restoreLeaderboardDate(d.date);
  const list = (values: unknown, limit: number): string[] => {
    if (!Array.isArray(values) || values.length > limit || !values.every(isId) || new Set(values).size !== values.length) return bad();
    return [...values];
  };
  const ids = list(d.ids, config.maxFriends);
  const added = list(d.added, config.dailyAdds), sent = list(d.sent, config.dailySends);
  const inbox = list(d.inbox, config.dailyClaims), claimed = list(d.claimed, config.dailyClaims);
  if (!date || config.initialIds.some(id=>!ids.includes(id)) ||
    [...added,...sent,...inbox].some(id=>!ids.includes(id)) || claimed.some(id=>!inbox.includes(id)) ||
    !Number.isSafeInteger(d.borrowed) || d.borrowed < 0 || d.borrowed > config.dailyBorrows) return bad();
  return {date,ids,added,sent,inbox,claimed,borrowed:d.borrowed};
}

function clock(save: SaveData, now: number) {
  const date = todayKey(now), born = todayKey(save.createdAt);
  const latest = save.friends?.date ?? born;
  const frozen = !Number.isFinite(dayIndex(date)) || date < latest || date < born;
  return { date, frozen, age: Math.max(0, dayIndex(frozen ? latest : date) - dayIndex(born)) };
}

function project(save: SaveData, now: number): FriendsState | null {
  if (!save.clearedStages.includes(config.unlockStage)) return null;
  const { date, frozen } = clock(save, now);
  const prev = save.friends;
  if (frozen || date === prev?.date) return prev;
  const ids = prev?.ids ?? [...config.initialIds];
  const rng = actionRng(Math.trunc(save.createdAt), 'friends:' + date);
  const baseline = pick(rng, ids);
  const fromYesterday = prev && dayIndex(date) - dayIndex(prev.date) === 1 ? prev.sent.filter(id=>id!==baseline) : [];
  const sender = fromYesterday.length ? pick(rng, fromYesterday) : undefined;
  return makeDay(date, [...ids], sender ? [baseline, sender] : [baseline]);
}

export function visitFriends(save: SaveData, now = Date.now()) {
  const s = project(save, now);
  if (!s || s === save.friends) return false;
  save.friends = s;
  return true;
}

function daily(save: SaveData, expectedDate: string, now: number): Result<FriendsState> {
  if (!save.clearedStages.includes(config.unlockStage)) return {ok:false,reason:'not_unlocked'};
  const {date,frozen} = clock(save,now);
  if (frozen) return {ok:false,reason:'clock'};
  if (date !== expectedDate) return {ok:false,reason:'stale_date'};
  return {ok:true,value:project(save,now)!};
}

export function friendStatus(save: SaveData, now = Date.now()) {
  const c = clock(save, now), s = project(save, now);
  const profiles = aiProfilesAtAge(save.createdAt, Number.isFinite(c.age) ? c.age : 0);
  return {
    label: '单机模拟 · 非真实玩家', hasRedDot: false, date: s?.date ?? c.date, frozen: c.frozen,
    unlocked: s !== null || save.clearedStages.includes(config.unlockStage), unlockStage: config.unlockStage, maxFriends: config.maxFriends,
    remaining: { adds: config.dailyAdds - (s?.added.length ?? 0), sends: config.dailySends - (s?.sent.length ?? 0),
      claims: config.dailyClaims - (s?.claimed.length ?? 0), borrows: config.dailyBorrows - (s?.borrowed ?? 0) },
    staminaPerGift: config.staminaPerGift,
    people: profiles.map((p,i) => {
      const heroId = p.template.heroIds[i % p.template.heroIds.length];
      const level = Math.min(BALANCE.maxLevel, config.levelBase + Math.floor(p.power / config.powerPerLevel));
      const star = Math.min(config.maxGuestStar, config.starPower.filter(threshold=>p.power>=threshold).length - 1);
      return { id:p.id, name:p.name, band:p.band, heroId, heroName:heroDef(heroId).name, role:heroDef(heroId).role, level, star,
        friend: s?.ids.includes(p.id) ?? false, sent: s?.sent.includes(p.id) ?? false,
        inbox: s?.inbox.includes(p.id) ? (s.claimed.includes(p.id) ? 'claimed' as const : 'ready' as const) : null };
    }),
  };
}

export function addFriend(save: SaveData, id: string, expectedDate: string, now = Date.now()): Result<FriendsState> {
  const d=daily(save,expectedDate,now); if(!d.ok) return d;
  const s=d.value;
  if (!isId(id)) return {ok:false,reason:'unknown_friend'};
  if (s.ids.includes(id)) return {ok:false,reason:'already_friend'};
  if (s.ids.length >= config.maxFriends) return {ok:false,reason:'friends_full'};
  if (s.added.length >= config.dailyAdds) return {ok:false,reason:'add_limit'};
  save.friends={...s,ids:[...s.ids,id],added:[...s.added,id]};
  return {ok:true,value:save.friends};
}

export function sendFriendStamina(save: SaveData, id: string, expectedDate: string, now = Date.now()): Result<FriendsState> {
  const d=daily(save,expectedDate,now); if(!d.ok) return d;
  const s=d.value;
  if (!s.ids.includes(id)) return {ok:false,reason:'not_friend'};
  if (s.sent.includes(id)) return {ok:false,reason:'already_sent'};
  if (s.sent.length >= config.dailySends) return {ok:false,reason:'send_limit'};
  save.friends={...s,sent:[...s.sent,id]};
  return {ok:true,value:save.friends};
}

/** Claim all available envelopes in one action, or a single known sender. */
export function claimFriendStamina(save: SaveData, expectedDate: string, now = Date.now(), id?: string): Result<{
  ids: string[]; stamina: number; activeAdded: number; reserveAdded: number;
}> {
  const d=daily(save,expectedDate,now); if(!d.ok) return d;
  const s=d.value;
  const ids=s.inbox.filter(sender=>!s.claimed.includes(sender) && (id===undefined || sender===id))
    .slice(0, config.dailyClaims-s.claimed.length);
  if(!ids.length) return {ok:false,reason:'nothing_to_claim'};
  const stamina=ids.length*config.staminaPerGift;
  const credited=grantStamina(save,stamina,now);
  save.friends={...s,claimed:[...s.claimed,...ids]};
  return {ok:true,value:{ids,stamina,...credited}};
}

export function previewFriendAssist(save: SaveData, id: string, slot: number, expectedDate: string, now = Date.now()): Result<{
  guest: Combatant; removed: Combatant; squad: Combatant[]; basePower: number; cap: number; friendName: string;
}> {
  const d=daily(save,expectedDate,now); if(!d.ok) return d;
  if (!d.value.ids.includes(id)) return {ok:false,reason:'not_friend'};
  if (d.value.borrowed >= config.dailyBorrows) return {ok:false,reason:'borrow_limit'};
  const base=playerFormation(save);
  const removed=Number.isInteger(slot) ? base.find(u=>u.slot===slot) : undefined;
  if (!removed || base.length < 2) return {ok:false,reason:'invalid_slot'};
  const p=friendStatus(save,now).people.find(x=>x.id===id)!;
  if(base.some(u=>u.id===p.heroId)) return {ok:false,reason:'duplicate_hero'};
  const level=Math.max(1,Math.min(p.level,Math.max(...base.map(u=>u.level)),removed.level+2));
  const guest=makeCombatant(p.heroId,level,'player',slot,p.star);
  const basePower=expeditionTeamPower(base);
  const cap=Math.floor(Math.min(expeditionTeamPower([removed])*config.slotPowerLimit,basePower*config.teamPowerLimit));
  // An unowned, ungeared guest would otherwise be knowingly worse even in its intended role.
  // Project within a narrow budget around the displaced gear investment, preserving the NPC's stat shape.
  const rawPower=expeditionTeamPower([guest]);
  const budget=Math.max(cap*config.powerFloorFraction,Math.min(cap,rawPower));
  const factor=budget/rawPower;
  guest.atk=Math.max(1,Math.floor(guest.atk*factor)); guest.maxHp=Math.max(1,Math.floor(guest.maxHp*factor));
  guest.hp=guest.maxHp; guest.def=Math.floor(guest.def*factor); guest.speed=Math.max(1,Math.floor(guest.speed*Math.min(1,factor)));
  guest.borrowedFrom=id;
  const remaining=playerFormation({...save,formation:save.formation.map((h,i)=>i===slot?null:h)});
  return {ok:true,value:{guest,removed,squad:[...remaining,guest].sort((a,b)=>a.slot-b.slot),basePower,cap,friendName:p.name}};
}

/** Borrow consumed only by a successfully created run; original save and main formation are untouched. */
export function startFriendlyExpedition(save: SaveData, seed: number, request: { id: string; slot: number; date: string },
  now = Date.now(), extraEntries = 0): Result<SaveData> {
  const view=previewFriendAssist(save,request.id,request.slot,request.date,now);
  if(!view.ok) return view;
  if (save.expedition.date > request.date) return {ok:false,reason:'clock'};
  const next=startExpedition(save,seed,now,extraEntries);
  if(!next) return {ok:false,reason:'expedition_unavailable'};
  const {guest,squad,basePower}=view.value;
  const run: ExpeditionRun={...next.expedition.run!,squad,assist:{id:request.id,slot:guest.slot,basePower}};
  return {ok:true,value:{...next,friends:{...project(save,now)!,borrowed:config.dailyBorrows},expedition:{...next.expedition,run}}};
}
