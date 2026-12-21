import config from '../../config/mailbox.json';
import { arenaRank, arenaSeasonStatus } from './arena-season';
import type { SaveData } from './types';

export const MAILBOX = config;
const DAY = 86_400_000;
const releaseOf = (serial: number) => config.releases.find(r => r.serial === serial);
const activeRelease = releaseOf(config.activeRelease)!;
type ReleaseSource = { kind: 'release'; serial: number };
type ArenaSource = { kind: 'arena'; season: string; points: number };
type Source = ReleaseSource | ArenaSource;
export type MailRecord = Source & { deliveredAt: number; read: boolean; claimed: boolean };
export interface Mailbox {
  seenAt: number | null;
  releaseSeen: number;
  arenaSeen: string;
  rows: MailRecord[];
}

export const emptyMailbox = (): Mailbox => ({ seenAt: null, releaseSeen: 0, arenaSeen: '', rows: [] });
const timestamp = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= 8_640_000_000_000_000;
function validWeek(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return Number.isFinite(+d) && d.toISOString().slice(0,10) === s && d.getUTCDay() === 1;
}
const idOf = (row: Source) => row.kind === 'release' ? 'release:' + row.serial : 'arena:' + row.season;
const booksOf = (row: Source) => row.kind === 'release' ? releaseOf(row.serial)?.skillBooks ?? 0 : 0;
const expiresAt = (row: MailRecord) => row.deliveredAt + DAY * (row.kind === 'release' ? releaseOf(row.serial)!.ttlDays : config.arenaTtlDays);
const canClaim = (row: MailRecord) => !row.claimed && booksOf(row) > 0;

if (!activeRelease || config.capacity < 1 || !Number.isSafeInteger(config.capacity) ||
    config.releases.some(r => !Number.isSafeInteger(r.serial) || r.serial < 1 || !Number.isSafeInteger(r.skillBooks) || r.skillBooks < 0
      || !Number.isSafeInteger(r.ttlDays) || r.ttlDays <= 0) ||
    !Number.isSafeInteger(config.arenaTtlDays) || config.arenaTtlDays <= 0 ||
    new Set(config.releases.map(r => r.serial)).size !== config.releases.length) throw new Error('邮箱配置无效');

export function restoreMailbox(raw: unknown): Mailbox {
  if (raw == null) return emptyMailbox();
  const invalid = () => { throw new Error('邮箱存档格式损坏'); };
  if (typeof raw !== 'object' || Array.isArray(raw)) return invalid();
  const { seenAt, releaseSeen, arenaSeen, rows } = raw as Mailbox;
  if (!(seenAt === null || timestamp(seenAt)) || !Number.isSafeInteger(releaseSeen) || releaseSeen < 0 ||
      (arenaSeen !== '' && !validWeek(arenaSeen)) || !Array.isArray(rows) || rows.length > config.capacity ||
      (seenAt === null && (releaseSeen !== 0 || arenaSeen !== '' || rows.length > 0))) return invalid();
  const ids = new Set<string>();
  const restored = rows.map(row => {
    if (!row || typeof row !== 'object' || !timestamp(row.deliveredAt) || row.deliveredAt > (seenAt ?? -1) ||
        typeof row.claimed !== 'boolean' || typeof row.read !== 'boolean' || (row.claimed && !row.read)) return invalid();
    const receipt = { deliveredAt: row.deliveredAt, read: row.read, claimed: row.claimed };
    let clean: MailRecord;
    if (row.kind === 'release' && Number.isSafeInteger(row.serial) && releaseOf(row.serial) && row.serial <= releaseSeen
        && (!row.claimed || booksOf(row) > 0)) clean = { ...receipt, kind: 'release', serial: row.serial };
    else if (row.kind === 'arena' && validWeek(row.season) && row.season <= arenaSeen && !row.claimed
        && timestamp(row.points)) clean = { ...receipt, kind: 'arena', season: row.season, points: row.points };
    else return invalid();
    const id = idOf(clean);
    if (ids.has(id)) return invalid();
    ids.add(id);
    return clean;
  });
  return { seenAt, releaseSeen, arenaSeen, rows: restored };
}

function readClock(save: SaveData, now: number) {
  const seen = save.mailbox.seenAt ?? 0;
  const floor = Math.max(seen, save.createdAt);
  const clockBlocked = !timestamp(now) || now < floor;
  return { clockBlocked, effectiveNow: clockBlocked ? floor : now };
}

function envelope(row: MailRecord, clockBlocked: boolean) {
  const release = row.kind === 'release' ? releaseOf(row.serial)! : null;
  const arena = row.kind === 'arena' ? row : null;
  return {
    id: idOf(row), kind: row.kind, title: release?.title ?? '竞技周结算通知',
    body: release?.body ?? '第 ' + arena!.season + ' 期已结算：' + arenaRank(arena!.points).label + '。如尚未领取，请前往竞技场查看；本信不发放周奖。',
    destination: arena ? 'campaign:arena' : null,
    deliveredAt: row.deliveredAt, expiresAt: expiresAt(row),
    read: row.read, claimed: row.claimed, attachment: booksOf(row) > 0 ? { skillBooks: booksOf(row) } : null,
    claimable: !clockBlocked && canClaim(row),
  };
}

export function mailboxStatus(save: SaveData, now = Date.now()) {
  const { clockBlocked, effectiveNow } = readClock(save, now);
  const rows = save.mailbox.rows.filter(row => expiresAt(row) > effectiveNow)
    .sort((a,b) => b.deliveredAt - a.deliveredAt || idOf(b).localeCompare(idOf(a))).map(row => envelope(row,clockBlocked));
  const unread = rows.filter(row => !row.read).length;
  const claimable = rows.filter(row => row.claimable).length;
  return { rows, unread, claimable, hasRedDot: unread > 0 || claimable > 0, capacity: config.capacity, clockBlocked };
}

/** Active attachments are protected. At capacity, prefer removing read/no-attachment or claimed rows. */
function deliver(box: Mailbox, source: Source, now: number) {
  if (box.rows.length >= config.capacity) {
    const victim = box.rows.filter(row => !canClaim(row))
      .sort((a,b) => Number(b.read) - Number(a.read) || a.deliveredAt - b.deliveredAt || idOf(a).localeCompare(idOf(b)))[0];
    if (!victim) return false;
    box.rows = box.rows.filter(row => row !== victim);
  }
  box.rows.push({ ...source, deliveredAt: now, read: false, claimed: false });
  return true;
}

/** Explicitly called after loading and on opening mail/current gameplay events, not by rendering a badge. */
export function syncMailbox(save: SaveData, now = Date.now()) {
  const { clockBlocked } = readClock(save, now);
  if (clockBlocked) return { ok: false, reason: 'clock' } as const;
  const old = save.mailbox;
  const season = arenaSeasonStatus(save, now);
  const previous = season.clockBlocked ? null : season.previous;
  // A current active release is eligible; no retroactive dump of older releases or arena results.
  const next: Mailbox = { ...old, seenAt: now, rows: old.rows.filter(row => expiresAt(row) > now) };
  if (old.seenAt === null && previous) next.arenaSeen = previous.season;
  if (activeRelease.serial > next.releaseSeen && save.clearedStages.includes(activeRelease.unlockStage)
      && deliver(next,{kind:'release',serial:activeRelease.serial},now)) next.releaseSeen = activeRelease.serial;
  if (previous && previous.season > next.arenaSeen &&
      deliver(next,{kind:'arena',season:previous.season,points:previous.points},now)) next.arenaSeen = previous.season;
  if (old.seenAt === now && old.arenaSeen === next.arenaSeen && old.releaseSeen === next.releaseSeen &&
      old.rows.length === next.rows.length) return { ok: true, save, changed: false } as const;
  return { ok: true, save: { ...save, mailbox: next }, changed: true } as const;
}

function updateBox(save: SaveData, now: number, rows: MailRecord[], books: number): SaveData {
  const next = { ...save, mailbox: { ...save.mailbox, seenAt: now, rows: rows.filter(row => expiresAt(row) > now) } };
  if (books > 0) next.skillBooks += books;
  return next;
}

export function readMail(save: SaveData, id: string, now = Date.now()) {
  if (readClock(save,now).clockBlocked) return { ok: false, reason: 'clock' } as const;
  const row = save.mailbox.rows.find(row => idOf(row) === id);
  if (!row) return { ok: false, reason: 'not_found' } as const;
  if (expiresAt(row) <= now) return { ok: false, reason: 'expired' } as const;
  if (row.read) return { ok: true, save, changed: false } as const;
  return { ok: true, save: updateBox(save, now, save.mailbox.rows.map(r => r === row ? { ...r, read:true } : r), 0), changed: true } as const;
}

export function claimMail(save: SaveData, id: string | null, now = Date.now()) {
  if (readClock(save,now).clockBlocked) return { ok: false, reason: 'clock' } as const;
  const active = save.mailbox.rows.filter(row => expiresAt(row) > now);
  let claiming = active.filter(canClaim);
  if (id !== null) {
    const row = save.mailbox.rows.find(row => idOf(row) === id);
    if (!row) return { ok: false, reason: 'not_found' } as const;
    if (expiresAt(row) <= now) return { ok: false, reason: 'expired' } as const;
    if (booksOf(row) === 0) return { ok: false, reason: 'no_attachment' } as const;
    if (row.claimed) return { ok: false, reason: 'claimed' } as const;
    claiming = [row];
  }
  if (!claiming.length) return { ok: false, reason: 'nothing_to_claim' } as const;
  const selected = new Set(claiming);
  const skillBooks = claiming.reduce((books,row) => books + booksOf(row),0);
  const next = updateBox(save,now,active.map(row => selected.has(row) ? { ...row, read:true, claimed:true } : row),skillBooks);
  return { ok: true, save: next, ids: claiming.map(idOf), reward: {skillBooks} } as const;
}
