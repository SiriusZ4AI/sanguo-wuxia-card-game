import { expect, it } from 'vitest';
import { ARENA, arenaOpponentChoices, arenaOpponentPower, arenaRank, arenaTierForPower, playArena, settleArena } from '../src/core/arena';
import { leaderboardPlayerPower } from '../src/core/ai-leaderboard';
import { newSave } from '../src/core/save';

it('保持四档边界，仅低配入口移去三星；中高档对手保留质变与差距', () => {
  for (const [power, tier] of [[13499, 'tier-1'], [13500, 'tier-2'], [24999, 'tier-2'], [25000, 'tier-3'],
    [36499, 'tier-3'], [36500, 'tier-4']] as const) expect(arenaTierForPower(power).id).toBe(tier);
  const top = arenaOpponentChoices(36500);
  const [entry, mid, topOpponent] = top.opponents;
  expect(entry.opponent.id).toBe('grey_banners');
  expect(entry.approach).toBeTruthy();
  expect(entry.opponent.formation.map(m => [m.level, m.star])).toEqual([[22, 2], [22, 2], [20, 2], [20, 2], [20, 2]]);
  expect(mid.opponent.formation.every(m => m.star === 3)).toBe(true);
  expect(topOpponent.opponent.formation.every(m => m.star === 4)).toBe(true);
  expect(arenaOpponentPower(entry.opponent)).toBeLessThan(mid.power);
  expect(mid.power).toBeLessThan(topOpponent.power);
});

it('防过时或非本档对手；拒绝不扣次数、不发奖，当前档仍可进行战斗', () => {
  const now = +new Date(2026, 11, 20);
  const save = newSave(now);
  expect(leaderboardPlayerPower(save)).toBeLessThan(36500);
  const before = structuredClone(save);
  expect(playArena(save, now, 71, 'grey_banners')).toEqual({ ok: false, reason: 'opponent_unavailable' });
  expect(playArena(save, now, 71, 'stale')).toEqual({ ok: false, reason: 'opponent_unavailable' });
  expect(save).toEqual(before);
  const ownChoice = arenaOpponentChoices(leaderboardPlayerPower(save)).opponents[0].opponent.id;
  const result = playArena(save, now, 71, ownChoice);
  expect(result).toMatchObject({ ok: true, state: { challenges: 1 }, match: { opponent: { id: ownChoice } } });
});

it('仍按胜24/败12及原奖励、原日限结算，不抬分或改段位', () => {
  expect(ARENA.dailyLimit).toBe(5);
  expect(ARENA.rewards).toEqual({ win: { coins: 1600, ingots: 35 }, loss: { coins: 500, ingots: 10 } });
  const save = newSave(0);
  expect(settleArena(save.arena, 'win', 0)).toMatchObject({ ok: true, delta: 24 });
  expect(settleArena(save.arena, 'loss', 0)).toMatchObject({ ok: true, delta: -12 });
  expect(arenaRank(1200).label).toBe('宗师');
});
