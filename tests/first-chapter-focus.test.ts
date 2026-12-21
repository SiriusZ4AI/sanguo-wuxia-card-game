import { describe, expect, it } from 'vitest';
import { claimTask, signIn } from '../src/core/daily';
import { todayKey } from '../src/core/day-key';
import { firstChapterFocus } from '../src/core/first-chapter-focus';
import { recruit } from '../src/core/gacha';
import { mulberry32 } from '../src/core/rng';
import { newSave } from '../src/core/save';

const now = new Date(2026, 11, 21, 15).getTime();
const date = todayKey(now);
const yesterday = todayKey(now - 86_400_000);
const newAt = () => newSave(now);
const through14 = ['1-1', '1-2', '1-3', '1-4'];

describe('single first chapter objective', () => {
  it('opens the current stage for a new three-hero save, despite day-one signup', () => {
    const s = newAt();
    expect(firstChapterFocus(s, now)).toMatchObject({ kind: 'stage', reason: 'continue', stageId: '1-1', deployed: 3, available: 0 });
    s.clearedStages = through14.slice();
    expect(firstChapterFocus(s, now, '1-5')).toMatchObject({ kind: 'stage', reason: 'retry', stageId: '1-5' });
    expect(firstChapterFocus(s, now, '1-7')).toMatchObject({ kind: 'stage', reason: 'continue', stageId: '1-5' });
  });

  it('offers an available new hero only after recruiting and no longer after full deployment', () => {
    const s = newAt();
    s.clearedStages = through14.slice();
    expect(recruit(s, 10, mulberry32(10_000), now).ok).toBe(true);
    expect(firstChapterFocus(s, now, '1-5')).toMatchObject({ kind: 'formation', stageId: '1-5', reason: 'vacancy_with_bench', deployed: 3, retry: true });
    s.formation[3] = 'simayi';
    s.formation[4] = 'lumeng';
    expect(firstChapterFocus(s, now, '1-5')).toMatchObject({ kind: 'stage', reason: 'retry', stageId: '1-5', deployed: 5 });
  });

  it('chooses a real daily copper claim only if it makes an on-field upgrade affordable', () => {
    const s = newAt();
    s.coins = 100;
    s.clearedStages = through14.slice();
    s.daily = { date, stages: 3, pulls: 0, levelups: 0, claimed: [] };
    const before = structuredClone(s);
    expect(firstChapterFocus(s, now, '1-5')).toMatchObject({
      kind: 'reward', reason: 'affords_upgrade', stageId: '1-5', retry: true,
      reward: { source: 'daily_task', taskId: 'stage3', coins: 3000 }, upgradeHeroId: 'zhangfei', shortBy: 40,
    });
    expect(s).toEqual(before);
    expect(claimTask(s, 'stage3', now)).toEqual({ coins: 3000 });
    expect(firstChapterFocus(s, now, '1-5')).toMatchObject({ kind: 'stage', reason: 'retry' });
    s.coins = 100;
    expect(firstChapterFocus(s, now)).toMatchObject({ kind: 'stage', reason: 'continue' });
  });

  it('requires actual copper on the sign-in reward, and never claims from stale/future dates', () => {
    const s = newAt();
    s.coins = 0;
    s.daily = { date: yesterday, stages: 3, pulls: 0, levelups: 0, claimed: [] };
    expect(firstChapterFocus(s, now)).toMatchObject({ kind: 'stage' });
    expect(s.daily.date).toBe(yesterday);
    s.signIn = { lastDate: yesterday, totalDays: 1 };
    expect(firstChapterFocus(s, now)).toMatchObject({ kind: 'reward', reward: { source: 'sign_in', coins: 5000 } });
    expect(signIn(s, now)).toEqual({ coins: 5000 });
    expect(firstChapterFocus(s, now)).toMatchObject({ kind: 'stage' });
    s.coins = 0;
    s.signIn = { lastDate: todayKey(now + 86_400_000), totalDays: 1 };
    expect(firstChapterFocus(s, now)).toMatchObject({ kind: 'stage' });
  });

  it('chooses filling before rewards, and explains insufficient stamina without pushing purchases', () => {
    const s = newAt();
    s.coins = 0;
    s.signIn = { lastDate: yesterday, totalDays: 1 };
    s.heroes.lvbu = { id: 'lvbu', level: 1, shards: 0 };
    s.stamina = 0;
    expect(firstChapterFocus(s, now)).toMatchObject({ kind: 'formation' });
    delete s.heroes.lvbu;
    expect(firstChapterFocus(s, now)).toMatchObject({ kind: 'stage', reason: 'stamina_short', stamina: 0, staminaCost: 6 });
    s.staminaReserve = 6;
    expect(firstChapterFocus(s, now)).toMatchObject({ kind: 'reward', reward: { source: 'sign_in' } });
  });

  it('does not elevate chapter chests, random drops or high-coin audit losses, and leaves old saves alone', () => {
    const s = newAt();
    s.clearedStages = Array.from({ length: 7 }, (_, i) => `1-${i + 1}`);
    for (const [i, id] of s.clearedStages.entries()) s.stageStars.best[id] = i < 5 ? 3 : 1;
    s.coins = 57_450;
    s.stamina = 73;
    expect(firstChapterFocus(s, now, '1-8')).toMatchObject({ kind: 'stage', stageId: '1-8', reason: 'retry' });
    s.clearedStages.push('1-8');
    expect(firstChapterFocus(s, now)).toEqual({ kind: 'normal', reason: 'chapter_complete' });
    s.clearedStages = ['2-1'];
    expect(firstChapterFocus(s, now)).toEqual({ kind: 'normal', reason: 'chapter_complete' });
  });
});
