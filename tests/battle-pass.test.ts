import { expect, it } from 'vitest';
import { ACTIVITY, activityState, recordActivity } from '../src/core/activity';
import { BATTLE_PASS, BATTLE_PASS_MAX_XP, syncBattlePass } from '../src/core/battle-pass-progress';
import { battlePassStatus, claimAllBattlePass, claimBattlePass, unlockPaidBattlePass } from '../src/core/battle-pass';
import { claimTask, recordDaily, signIn, todayKey } from '../src/core/daily';
import { DAILY } from '../src/core/data';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { shopState } from '../src/core/shop';

const seasonDay = (n: number, h = 12) => +new Date(2026, 11, 21 + n, h);
const start = seasonDay(0, 0);
const end = seasonDay(BATTLE_PASS.seasonDays, 0);

it('共用原活跃点数，实际来源在当天只计差额，次日继续累积', () => {
  let save = newSave(start);
  const now = seasonDay(0);
  signIn(save, now);
  recordDaily(save, 'stages', 3, now);
  recordDaily(save, 'pulls', 1, now);
  claimTask(save, 'pull1', now);
  save = recordActivity(save, 'arena', now);
  save = recordActivity(save, 'expedition', now);
  expect(activityState(save, now).points).toBe(73);
  expect(battlePassStatus(save, now)).toMatchObject({ xp: 73, level: 0, season: 0, startsAt: start, endsAt: end });
  recordDaily(save, 'stages', 50, now);
  syncBattlePass(save, now);
  expect(battlePassStatus(save, now).xp).toBe(73);
  signIn(save, seasonDay(1));
  recordDaily(save, 'pulls', 10, seasonDay(1));
  expect(battlePassStatus(save, seasonDay(1))).toMatchObject({ xp: 93, level: 1, claimableCount: 1 });
  expect(battlePassStatus(save, now)).toMatchObject({ blocked: true, claimableCount: 0 });
});

it('模拟付费不扣真金、不改钱包或 VIP，解锁前后同级双轨独立领奖', () => {
  let save = newSave(start);
  signIn(save, start);
  recordDaily(save, 'stages', 8, start);
  recordDaily(save, 'pulls', 1, start);
  recordDaily(save, 'levelups', 3, start);
  for (const task of DAILY.dailyTasks) expect(claimTask(save, task.id, start)).not.toBeNull();
  save = recordActivity(save, 'expedition', start);
  for (let i = 0; i < 3; i++) save = recordActivity(save, 'arena', start);
  expect(activityState(save, start).points).toBe(ACTIVITY.maxPoints);
  const season = battlePassStatus(save, start).season;
  const coins = save.coins;
  const ingots = save.ingots;
  const totalSpent = shopState(save).totalSpent;
  expect(claimBattlePass(save, season, 1, 'paid', start)).toBeNull();
  const oldBooks = save.skillBooks;
  expect(claimBattlePass(save, season, 1, 'free', start)?.reward).toEqual(BATTLE_PASS.levels[0].free);
  expect(save.skillBooks).toBe(oldBooks + BATTLE_PASS.levels[0].free.skillBooks!);
  expect(unlockPaidBattlePass(save, season, start)).toEqual({ priceFakeYuan: BATTLE_PASS.paidPriceFakeYuan });
  expect(unlockPaidBattlePass(save, season, start)).toBeNull();
  expect([save.coins, save.ingots, shopState(save).totalSpent]).toEqual([coins, ingots, totalSpent]);
  expect(claimAllBattlePass(save, season, start).map((row) => row.track)).toEqual(['paid']);
  const restored = importSaveCode(exportSaveCode(save));
  expect(battlePassStatus(restored, start).levels[0]).toMatchObject({ free: { claimed: true }, paid: { claimed: true } });
  expect(claimAllBattlePass(restored, season, start)).toEqual([]);
});

it('满级封顶、午夜换期不串账、上期按钮不能用，回拨不复开', () => {
  const save = newSave(start);
  for (let day = 0; day < 8; day++) {
    const now = seasonDay(day);
    const date = todayKey(now);
    save.daily = { date, stages: 3, pulls: 1, levelups: 0, claimed: DAILY.dailyTasks.map((task) => task.id) };
    save.signIn.lastDate = date;
    save.activity = { date, expedition: 1, arena: 3, claimed: [] };
    syncBattlePass(save, now);
  }
  expect(battlePassStatus(save, end - 1)).toMatchObject({ xp: BATTLE_PASS_MAX_XP, level: BATTLE_PASS.levels.length });
  expect(unlockPaidBattlePass(save, 0, end - 1)).not.toBeNull();
  expect(unlockPaidBattlePass(save, 0, end)).toBeNull();
  expect(claimAllBattlePass(save, 0, end)).toEqual([]);
  signIn(save, end);
  expect(battlePassStatus(save, end)).toMatchObject({ season: 1, xp: 10, level: 0, paidUnlocked: false, claimableCount: 0 });
  expect(battlePassStatus(save, end - 1)).toMatchObject({ blocked: true, claimableCount: 0 });
});

it('v16 仅接上当前日已记录活跃，不补造过去日期；刷新和导入不双计', () => {
  const now = seasonDay(6);
  const old = newSave(start);
  old.daily = { date: todayKey(now), stages: 3, pulls: 1, levelups: 3, claimed: [] };
  old.signIn.lastDate = todayKey(now - 86_400_000);
  const save = migrateSave({ ...old, version: 16, battlePass: undefined });
  expect(save.version).toBe(32);
  expect(save.battlePass).toBeNull();
  expect(battlePassStatus(save, now)).toMatchObject({ xp: 34, level: 0 });
  expect(save.battlePass).toBeNull();
  syncBattlePass(save, now);
  const restored = importSaveCode(exportSaveCode(save));
  syncBattlePass(restored, now);
  expect(restored.battlePass?.xp).toBe(34);
  expect(restored.daily).toEqual(old.daily);
});

it('上线早于首期开门时只显示首期时刻，不允许预购或预攒昨日经验', () => {
  const now = start - 1;
  const save = newSave(now);
  signIn(save, now);
  expect(battlePassStatus(save, now)).toMatchObject({ upcoming: true, blocked: true, startsAt: start, xp: 0 });
  expect(unlockPaidBattlePass(save, -1, now)).toBeNull();
  expect(save.battlePass).toBeNull();
  expect(battlePassStatus(save, start)).toMatchObject({ upcoming: false, blocked: false, xp: 0 });
});
