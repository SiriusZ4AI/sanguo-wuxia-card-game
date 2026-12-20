import { BATTLE_PASS, BATTLE_PASS_MAX_XP, projectBattlePass } from './battle-pass-progress';
import { applyReward, type Reward } from './daily';
import type { SaveData } from './types';

export type BattlePassTrack = 'free' | 'paid';
export interface BattlePassReceipt { level: number; track: BattlePassTrack; reward: Reward }

export function battlePassStatus(save: SaveData, now = Date.now()) {
  const { season, startsAt, endsAt, progress, activityPoints, blocked } = projectBattlePass(save, now);
  const levels = BATTLE_PASS.levels.map((entry, i) => {
    const level = i + 1;
    const xp = level * BATTLE_PASS.xpPerLevel;
    const reached = progress.xp >= xp;
    function track(name: BattlePassTrack) {
      const paid = name === 'paid';
      const claimed = (paid ? progress.claimedPaid : progress.claimedFree).includes(level);
      const claimable = !blocked && reached && !claimed && (!paid || progress.paidUnlocked);
      return { reward: { ...entry[name] }, claimed, claimable };
    }
    return { level, xp, reached, free: track('free'), paid: track('paid') };
  });
  return { season, startsAt, endsAt, blocked, upcoming: season < 0, xp: progress.xp, activityPoints, xpMax: BATTLE_PASS_MAX_XP,
    level: Math.floor(progress.xp / BATTLE_PASS.xpPerLevel), levels,
    paidUnlocked: progress.paidUnlocked, priceFakeYuan: BATTLE_PASS.paidPriceFakeYuan,
    claimableCount: levels.reduce((n, row) => n + Number(row.free.claimable) + Number(row.paid.claimable), 0) };
}

/** ¥ 只作游戏内模拟标价，不动元宝、实付、累充或 VIP，不自动发奖。 */
export function unlockPaidBattlePass(save: SaveData, expectedSeason: number, now = Date.now()) {
  const view = projectBattlePass(save, now);
  if (view.blocked || view.season !== expectedSeason || view.progress.paidUnlocked) return null;
  save.battlePass = { ...view.progress, paidUnlocked: true };
  return { priceFakeYuan: BATTLE_PASS.paidPriceFakeYuan };
}

export function claimBattlePass(save: SaveData, expectedSeason: number, level: number, track: BattlePassTrack, now = Date.now()): BattlePassReceipt | null {
  if (track !== 'free' && track !== 'paid') return null;
  const status = battlePassStatus(save, now);
  const row = status.levels.find((item) => item.level === level);
  if (expectedSeason !== status.season || !row?.[track].claimable) return null;
  const { progress } = projectBattlePass(save, now);
  const field = track === 'free' ? 'claimedFree' : 'claimedPaid';
  const { reward } = row[track];
  applyReward(save, reward);
  save.battlePass = { ...progress, [field]: [...progress[field], level] };
  return { level, track, reward };
}

export function claimAllBattlePass(save: SaveData, expectedSeason: number, now = Date.now()) {
  const status = battlePassStatus(save, now);
  const receipts: BattlePassReceipt[] = [];
  if (expectedSeason !== status.season) return receipts;
  for (const row of status.levels) for (const track of ['free', 'paid'] as const) {
    if (!row[track].claimable) continue;
    const receipt = claimBattlePass(save, expectedSeason, row.level, track, now);
    if (receipt) receipts.push(receipt);
  }
  return receipts;
}
