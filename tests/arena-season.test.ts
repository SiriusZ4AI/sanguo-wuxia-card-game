import { expect, it } from 'vitest';
import { ARENA, playArena } from '../src/core/arena';
import { ARENA_SEASON, arenaSeasonStatus, claimArenaSeason, retainedArenaPoints, visitArenaSeason } from '../src/core/arena-season';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';

const local = (day: number, hour = 0, minute = 0) => +new Date(2026, 11, day, hour, minute);
function qualify(points = 900) {
  const save = migrateSave(newSave(local(20)));
  visitArenaSeason(save, local(21));
  save.arenaSeason = { ...save.arenaSeason!, matches: 3 };
  save.arena.points = points;
  return save;
}

it('以本地周一午夜分界，临界日前纯预览不发奖不改档', () => {
  const save = qualify();
  const untouched = structuredClone(save);
  expect(arenaSeasonStatus(save, local(27, 23, 59))).toMatchObject({ season: '2026-12-21', endsAt: local(28), points: 900, hasRedDot: false });
  expect(arenaSeasonStatus(save, local(28))).toMatchObject({
    season: '2026-12-28', startsAt: local(28), endsAt: local(35), points: 780, matches: 0,
    previous: { season: '2026-12-21', points: 900, claimable: true }, hasRedDot: true,
  });
  expect(save).toEqual(untouched);
});

it('领取绑定期号，档案往返后不重发，周末未读不会让上上季回归', () => {
  const save = qualify();
  expect(claimArenaSeason(save, '2026-12-28', local(28))).toEqual({ ok: false, reason: 'stale' });
  const out = claimArenaSeason(save, '2026-12-21', local(28));
  if (!out.ok) throw new Error(out.reason);
  expect(out.reward).toEqual(ARENA_SEASON.rewards.jade);
  expect(out.save).toMatchObject({ ingots: save.ingots + 35, tickets: 1, shardChoice: 1, artifactShards: 1, skillBooks: 2 });
  expect(save.arena.points).toBe(900);
  const loaded = importSaveCode(exportSaveCode(out.save));
  expect(loaded).toEqual(out.save);
  expect(arenaSeasonStatus(loaded, local(29)).hasRedDot).toBe(false);
  expect(claimArenaSeason(loaded, '2026-12-21', local(29))).toEqual({ ok: false, reason: 'claimed' });
  expect(claimArenaSeason(loaded, '2026-12-21', local(35))).toEqual({ ok: false, reason: 'stale' });
  const skipped = qualify();
  const view = arenaSeasonStatus(skipped, local(42));
  expect(view).toMatchObject({ points: 780, previous: null });
  visitArenaSeason(skipped, local(42));
  expect(arenaSeasonStatus(skipped, local(49)).points).toBe(780);
});

it('零分三负仍领青铜，未达参与门槛不发或亮点；宗师跨季最多降一阶', () => {
  const save = qualify(0);
  expect(arenaSeasonStatus(save, local(28))).toMatchObject({ points: 0, previous: { reward: { tickets: 1 } } });
  save.arenaSeason = { ...save.arenaSeason!, matches: 2 };
  expect(arenaSeasonStatus(save, local(28)).hasRedDot).toBe(false);
  expect(claimArenaSeason(save, '2026-12-21', local(28))).toEqual({ ok: false, reason: 'no_settlement' });
  for (const rank of ARENA.ranks) {
    const retained = retainedArenaPoints(rank.minPoints);
    expect(retained).toBeLessThanOrEqual(rank.minPoints);
    expect(retained).toBeGreaterThanOrEqual(ARENA.ranks[Math.max(0, ARENA.ranks.indexOf(rank) - 1)].minPoints);
  }
  expect(retainedArenaPoints(1200)).toBe(1020);
});

it('跨日回拨不重开场和大奖，未来星期读档校验并保留时钟进度', () => {
  const save = qualify();
  visitArenaSeason(save, local(29));
  const loaded = importSaveCode(exportSaveCode(save));
  expect(arenaSeasonStatus(loaded, local(28))).toMatchObject({ clockBlocked: true, hasRedDot: false });
  expect(visitArenaSeason(loaded, local(27))).toBe(false);
  expect(claimArenaSeason(loaded, '2026-12-21', local(28))).toEqual({ ok: false, reason: 'clock' });
  expect(playArena(loaded, local(27), 34)).toEqual({ ok: false, reason: 'clock' });
  expect(arenaSeasonStatus(loaded, local(29)).hasRedDot).toBe(true);
  expect(() => migrateSave({ ...loaded, arenaSeason: { ...loaded.arenaSeason, lastDate: '2026-02-30' } })).toThrow('竞技赛季存档');
});

it('实战只在成功结算后记一次，日常奖和终生战绩不清零', () => {
  const save = qualify(1200);
  save.arena = { date: '2026-12-27', points: 1200, challenges: 5, wins: 40, losses: 12 };
  expect(playArena(save, local(28), 82, 'wrong')).toEqual({ ok: false, reason: 'opponent_unavailable' });
  expect(save.arenaSeason?.matches).toBe(3);
  const out = playArena(save, local(28), 82);
  if (!out.ok) throw new Error(out.reason);
  expect(out.save.arenaSeason).toMatchObject({ season: '2026-12-28', matches: 1, previous: { points: 1200 } });
  expect(out.state).toMatchObject({ challenges: 1, points: 1020 + out.delta, wins: 40 + Number(out.result.win), losses: 12 + Number(!out.result.win) });
  expect(out.save.coins).toBe(save.coins + out.reward.coins);
  expect(out.save.ingots).toBe(save.ingots + out.reward.ingots);
});

it('v24 旧档无历史季奖励，继承当前积分与今日次数，当周首访后才开新账', () => {
  const save = qualify();
  save.arena = { date: '2026-12-28', points: 980, challenges: 2, wins: 20, losses: 6 };
  const migrated = migrateSave({ ...save, version: 24 });
  expect(migrated).toMatchObject({ version: 30, arena: save.arena, arenaSeason: null });
  expect(visitArenaSeason(migrated, local(28))).toBe(true);
  expect(visitArenaSeason(migrated, local(28, 13))).toBe(false);
  expect(arenaSeasonStatus(migrated, local(28))).toMatchObject({ points: 980, matches: 0, previous: null, hasRedDot: false });
  expect(migrated.arena.challenges).toBe(2);
});

it('即使本地周内切夏令时，周末后的截止也按当地午夜而非固定 168 小时', () => {
  const monday = +new Date(2027, 2, 8);
  const nextMonday = +new Date(2027, 2, 15);
  const save = newSave(monday);
  expect(arenaSeasonStatus(save, nextMonday - 1)).toMatchObject({ startsAt: monday, endsAt: nextMonday, season: '2027-03-08' });
  expect(arenaSeasonStatus(save, nextMonday)).toMatchObject({ startsAt: nextMonday, season: '2027-03-15' });
});
