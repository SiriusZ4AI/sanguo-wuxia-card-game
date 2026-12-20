import { expect, it } from 'vitest';
import { playArena } from '../src/core/arena';
import { STAGES } from '../src/core/data';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';
import { claimAllSevenDay, claimSevenDay, SEVEN_DAY, sevenDayStatus } from '../src/core/seven-day';

const start = +new Date(2026, 11, 20, 23, 50);
const day = (n: number) => +new Date(2026, 11, 19 + n, 12);
const end = +new Date(2026, 11, 27);
const goal = (id: string) => SEVEN_DAY.goals.find((entry) => entry.id === id)!;

function fulfilled() {
  const save = newSave(start);
  for (const stage of STAGES.filter((s) => s.chapter < 3)) save.clearedStages.push(stage.id);
  for (const id of save.clearedStages) save.stageStars.best[id] = 1;
  save.stageStars.best['1-1'] = 3;
  save.stageStars.best['1-2'] = 3;
  save.gacha.totalPulls = 10;
  save.signIn.totalDays = 3;
  for (const hero of Object.values(save.heroes)) hero.level = 8;
  const fight = playArena(save, day(5), 20261220);
  expect(fight.ok).toBe(true);
  if (!fight.ok) throw Error('竞技场测试夹具无效');
  return fight.save;
}

it('第 1 天从开档当天算，使用当地午夜解锁（23:50 开档十分钟后进入第 2 天）', () => {
  const save = fulfilled();
  expect(sevenDayStatus(save, start - 1)).toMatchObject({ status: 'unavailable', claimableCount: 0 });
  expect(sevenDayStatus(save, start)).toMatchObject({ day: 1, status: 'active', endsAt: end, visible: true, claimableCount: 1 });
  expect(claimSevenDay(save, 'build-roster', start)).toBeNull();
  const midnight = +new Date(2026, 11, 21);
  expect(sevenDayStatus(save, midnight).day).toBe(2);
  expect(claimSevenDay(save, 'build-roster', midnight)?.reward).toEqual(goal('build-roster').reward);
  expect(sevenDayStatus(save, day(6)).grandPrize).toMatchObject({ unlocked: false, claimable: false });
});

it('新手目标只读现有进度；已解锁的往期目标可在第 7 天集中补领', () => {
  const save = fulfilled();
  const status = sevenDayStatus(save, day(7));
  expect(status.goals.every((row) => row.completed)).toBe(true);
  expect(status.claimableCount).toBe(7);
  expect(status.grandPrize.claimable).toBe(false);
  const before = { tickets: save.tickets, shardChoice: save.shardChoice, artifactShards: save.artifactShards, skillBooks: save.skillBooks };
  const claims = claimAllSevenDay(save, day(7));
  expect(claims.map((entry) => entry.id)).toEqual([...SEVEN_DAY.goals.map((entry) => entry.id), SEVEN_DAY.grandPrize.id]);
  const expected = { ...before };
  for (const reward of [...SEVEN_DAY.goals.map((row) => row.reward), SEVEN_DAY.grandPrize.reward]) {
    for (const key of Object.keys(before) as (keyof typeof before)[]) expected[key] += reward[key] ?? 0;
  }
  expect(save).toMatchObject(expected);
  expect(sevenDayStatus(save, day(7))).toMatchObject({ claimableCount: 0, visible: false, grandPrize: { claimed: true } });
  const reload = importSaveCode(exportSaveCode(save));
  expect(claimSevenDay(reload, 'grand-prize', day(7))).toBeNull();
  expect(claimAllSevenDay(reload, day(7))).toEqual([]);
  expect(reload).toMatchObject(expected);
});

it('未达成时不发奖，大奖只看已领齐而非只达成；过期当刻关闭且已领不回收', () => {
  const save = fulfilled();
  expect(claimSevenDay(save, 'grand-prize', end - 1)).toBeNull();
  const fresh = newSave(start);
  expect(claimSevenDay(fresh, 'first-steps', end - 1)).toBeNull();
  expect(claimAllSevenDay(fresh, end - 1)).toEqual([]);
  expect(claimSevenDay(save, 'first-steps', end - 1)).not.toBeNull();
  expect(sevenDayStatus(save, end)).toMatchObject({ day: 8, status: 'expired', visible: false, claimableCount: 0 });
  expect(claimAllSevenDay(save, end)).toEqual([]);
  expect(save.sevenDay.claimed).toEqual(['first-steps']);
});

it('v15 旧档沿用原开档日和原进度，已过窗不补发，窗内档不重开', () => {
  const v15 = { ...fulfilled(), version: 15, sevenDay: undefined };
  v15.formationPresetNames = ['推图', '竞技', '讨伐'];
  const save = migrateSave(v15);
  expect(save.version).toBe(23);
  expect(save.createdAt).toBe(v15.createdAt);
  expect(save.stageStars).toEqual(v15.stageStars);
  expect(save.formationPresetNames).toEqual(v15.formationPresetNames);
  expect(save.sevenDay.claimed).toEqual([]);
  expect(sevenDayStatus(save, day(4))).toMatchObject({ day: 4, claimableCount: 4 });
  expect(sevenDayStatus(save, day(31))).toMatchObject({ status: 'expired', visible: false });
  expect(claimAllSevenDay(save, day(31))).toEqual([]);
});
