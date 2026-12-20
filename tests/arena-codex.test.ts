import { expect, it } from 'vitest';
import { ARENA, arenaDailyState, arenaRank, matchArenaOpponent, newArenaState, playArena, settleArena } from '../src/core/arena';
import { claimCodex, codexProgress } from '../src/core/codex';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';

const today = new Date(2026, 11, 18, 12).getTime();
const tomorrow = new Date(2026, 11, 19, 12).getTime();

it('相同战力和种子可复现，跨档阈值正确，只在目标档匹配', () => {
  for (const [i, tier] of ARENA.tiers.entries()) {
    const out = matchArenaOpponent(tier.minPower, 73);
    expect(out).toEqual(matchArenaOpponent(tier.minPower, 73));
    expect(out.tierId).toBe(tier.id);
    expect(tier.opponents.map((o) => o.id)).toContain(out.opponent.id);
    if (i > 0) expect(matchArenaOpponent(tier.minPower - 1, 73).tierId).toBe(ARENA.tiers[i - 1].id);
  }
});

it('胜负积分计入对局；保底不变负数，跨段准确、用完次数不再发奖', () => {
  const state = newArenaState();
  const initial = ARENA.ranks[1].minPoints - ARENA.points.win;
  const won = settleArena({ ...state, points: initial }, 'win', today);
  if (!won.ok) throw new Error('预期结算成功');
  expect(won.delta).toBe(ARENA.points.win);
  expect(won.rank.id).toBe(ARENA.ranks[1].id);
  expect(arenaRank(initial).id).toBe(ARENA.ranks[0].id);
  const lost = settleArena({ ...state, points: 1 }, 'loss', today);
  if (!lost.ok) throw new Error('预期结算成功');
  expect(lost.state.points).toBe(0);
  expect(lost.reward).toEqual(ARENA.rewards.loss);
  expect(settleArena({ ...won.state, challenges: ARENA.dailyLimit }, 'win', today)).toEqual({ ok: false, reason: 'daily_limit' });
});

it('跨本地日期才归零挑战数，积分和战绩不清零', () => {
  const state = { ...arenaDailyState(newArenaState(), today), challenges: 2, points: 900, wins: 4 };
  expect(arenaDailyState(state, today).challenges).toBe(2);
  expect(arenaDailyState(state, today - 86400000).challenges).toBe(2);
  expect(arenaDailyState(state, tomorrow)).toMatchObject({ challenges: 0, points: 900, wins: 4 });
});

it('真实战斗入口同种子可复现，不修改原队伍和余额', () => {
  const s = newSave(0);
  const original = structuredClone(s);
  const out = playArena(s, today, 34);
  if (!out.ok) throw new Error('竞技场预期成功');
  expect(out.result).toEqual((playArena(s, today, 34) as typeof out).result);
  expect(out.save.coins).toBe(s.coins + out.reward.coins);
  expect(s).toEqual(original);
});

it('图鉴统计拥有/星阶/突破，奖励只能领取一次', () => {
  const s = newSave(0);
  s.heroes.caocao = { id: 'caocao', level: 2, shards: 0, star: 3, awakening: 2 };
  s.heroes.guanyu = { id: 'guanyu', level: 2, shards: 0, star: 2, awakening: 1 };
  expect(codexProgress(s).totals).toEqual({ owned: 5, stars: 5, awakening: 3 });
  expect(claimCodex(s, 'owned-12').ok).toBe(false);
  const out = claimCodex(s, 'owned-5');
  if (!out.ok) throw new Error('图鉴预期可领取');
  expect(out.save.ingots).toBe(s.ingots + out.reward.ingots);
  expect(claimCodex(out.save, 'owned-5').ok).toBe(false);
  expect(s.codex.claimed).toEqual([]);
});

it('v3 迁移保留突破、装备、神兵和第三批进度；v4 往返不丢竞技场与图鉴', () => {
  const { arena: _, codex: __, ...old } = newSave(1);
  old.version = 3;
  old.coins = 1234;
  old.towerCleared = 10;
  old.idle = { lastClaimAt: 123, shardBank: 9 };
  old.eliteCleared = ['elite-1-1'];
  old.heroes.zhangfei = { ...old.heroes.zhangfei, star: 2, awakening: 2, equip: { weapon: 4 } as never };
  old.artifacts = { levels: { iron_blade: 2 }, equippedByHero: { zhangfei: 'iron_blade' } } as never; // v6 旧形：迁移折算为已锻造+2星
  const migrated = migrateSave(old);
  expect(migrated).toMatchObject({ coins: 1234, towerCleared: 10, arena: newArenaState(), codex: { claimed: [] } });
  expect(migrated.version).toBe(12);
  expect(migrated.artifacts.owned.iron_blade).toBe(true);
  expect(migrated.artifacts.stars.iron_blade).toBe(2);
  // 旧装备强化等级 +4 迁移为紫装 +4（等级保留、品质按等级映射）
  expect(migrated.heroes.zhangfei.equip?.weapon).toMatchObject({ level: 4, quality: 'purple' });
  migrated.arena = { ...arenaDailyState(migrated.arena, today), points: 444, wins: 6 };
  migrated.codex.claimed = ['owned-5'];
  expect(importSaveCode(exportSaveCode(migrated))).toEqual(migrated);
});
