import { expect, it } from 'vitest';
import { ACHIEVEMENTS, REWARD_ACHIEVEMENTS, achievementMetrics, achievementProgress, achievementSummary, claimAchievement, recordAchievementRecognitions } from '../src/core/achievements';
import { ELITE_STAGES } from '../src/core/elite';
import { STAGES } from '../src/core/data';
import { exportSaveCode, importSaveCode, newSave } from '../src/core/save';

it('135 unique entries; old 45 economic rewards retain exact per-resource budget and three tiers', () => {
  expect(ACHIEVEMENTS).toHaveLength(135);
  expect(new Set(ACHIEVEMENTS.map(x => x.id)).size).toBe(135);
  expect(REWARD_ACHIEVEMENTS).toHaveLength(45);
  const sum = { coins: 0, ingots: 0, tickets: 0, shardChoice: 0, skillBooks: 0, artifactShards: 0 };
  for (const x of ACHIEVEMENTS) {
    for (const key of Object.keys(sum) as (keyof typeof sum)[]) sum[key] += x.reward[key] ?? 0;
    if (x.kind === 'record') expect(x.reward).toEqual({});
    expect(x.points).toBe(x.tier * 10);
  }
  expect(sum).toEqual({ coins: 139500, ingots: 3900, tickets: 15, shardChoice: 465, skillBooks: 315, artifactShards: 420 });
  const tracks = new Map<string, number[]>();
  for (const x of ACHIEVEMENTS) tracks.set(x.metric, [...(tracks.get(x.metric) ?? []), x.target]);
  for (const [metric, targets] of tracks) {
    if (metric.startsWith('weekend-')) expect(targets).toEqual([1]);
    else expect(targets).toHaveLength(3);
    expect(targets).toEqual([...new Set(targets)].sort((a,b) => a-b));
  }
  expect(tracks.get('eliteClears')?.at(-1)).toBe(ELITE_STAGES.length);
});

it('records medals from real committed existing fields, never issues resources/red dots, and is idempotent', () => {
  const save = newSave(0);
  save.signIn.totalDays = 7;
  save.gacha.totalPulls = 100;
  save.daily.claimed = ['pull1','stage3','pull1','not-a-task'];
  save.battlePass = { season: 0, xp: 540, lastDate: '', lastPoints: 0, paidUnlocked: false, claimedFree: [1,2,3,4,5,6], claimedPaid: [] };
  const before = structuredClone(save);
  expect(achievementMetrics(save)).toMatchObject({ signInDays: 7, mainPulls: 100, dailyClaims: 2, passFreeClaims: 6 });
  expect(achievementProgress(save).find(x => x.id === 'record-mainPulls-100')).toMatchObject({ pendingRecord: true, claimable: false });
  expect(save).toEqual(before);
  expect(claimAchievement(save, 'record-mainPulls-100')).toBeNull();
  const out = recordAchievementRecognitions(save);
  expect(out).not.toBe(save);
  expect(save).toEqual(before);
  expect({ ...out, achievements: before.achievements }).toEqual(before);
  expect(out.achievements.claimed).toContain('record-mainPulls-100');
  expect(achievementSummary(out)).toMatchObject({ recorded: 9, points: 150, recognitionPending: 0 });
  expect(recordAchievementRecognitions(out)).toBe(out);
  const afterPeriod = { ...out, battlePass: null, daily: { ...out.daily, claimed: [] } };
  const medal = achievementProgress(afterPeriod).find(a => a.id === 'record-passFreeClaims-6')!;
  expect(medal).toMatchObject({ value: 0, displayValue: 6, achieved: true, claimed: true, claimable: false });
});

it('remembers the three different weekend victories with existing recognition IDs, no false history or repeated count', () => {
  let save = newSave(0);
  expect(achievementMetrics(save).weekendRoutes).toBe(0);
  for (const [i, id] of ['manuals','shards','artifact'].entries()) {
    save.weekendDungeon = { week: '2026-12-14', lastDate: '2026-12-19', used: 1, clearedRoute: id };
    expect(achievementMetrics(save).weekendRoutes).toBe(i + 1);
    save = recordAchievementRecognitions(save);
    expect(save.achievements.claimed).toContain('record-weekend-' + id);
    expect(save.achievements.claimed).toContain('record-weekendRoutes-' + (i+1));
    expect(recordAchievementRecognitions(save)).toBe(save);
  }
  save.weekendDungeon = null;
  const restored = importSaveCode(exportSaveCode(save));
  expect(achievementMetrics(restored).weekendRoutes).toBe(3);
  expect(restored.version).toBe(33);
});

it('recognizes only valid stage/history IDs and adopted gear, not pending refinement or fake dungeon tiers', () => {
  const save = newSave(0);
  save.clearedStages = STAGES.slice(0,8).map(s => s.id);
  save.stageStars.best = Object.fromEntries(save.clearedStages.map(id => [id,3]));
  save.eliteCleared = [ELITE_STAGES[0].id,ELITE_STAGES[0].id,'unknown'];
  save.stageStars.claimedChests = ['1:bronze','bad'];
  save.dungeons.cleared.gold = ['unknown'];
  const piece = save.heroes.zhangfei.equip!.weapon;
  piece.refinement = { rollsTowardGuarantee: 1, pending: { id: 1, affix: { stat: 'hp', bp: 40 }, guaranteed: false } };
  expect(achievementMetrics(save)).toMatchObject({ threeStars: 8, eliteClears: 1, dungeonTiers: 0, refinedGear: 0 });
  piece.refinement = { rollsTowardGuarantee: 0, affix: { stat: 'hp', bp: 40 } };
  expect(achievementMetrics(save).refinedGear).toBe(1);
  save.equipment.bag.push({ ...piece, uid: 'test', slot: 'weapon' });
  delete save.heroes.zhangfei.equip!.weapon;
  expect(achievementMetrics(save).refinedGear).toBe(1);
});

it('old paid IDs remain once-only, old qualifying unclaimed awards remain payable at old amounts', () => {
  const old = newSave(0);
  old.clearedStages = STAGES.slice(0,24).map(s => s.id);
  old.achievements.claimed = ['chapters-1','unknown-retired'];
  const restored = importSaveCode(exportSaveCode(old));
  const stamped = recordAchievementRecognitions(restored);
  expect(stamped.achievements.claimed).toContain('unknown-retired');
  expect(claimAchievement(stamped,'chapters-1')).toBeNull();
  const payout = claimAchievement(stamped,'chapters-3')!;
  expect(payout.reward).toEqual({ ingots: 80, coins: 2500, shardChoice: 8, artifactShards: 8, skillBooks: 6 });
  expect(claimAchievement(payout.save,'chapters-3')).toBeNull();
});
