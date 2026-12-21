import { expect, it } from 'vitest';
import { AI_BOARDS, aiLeaderboardStatus, leaderboardPlayerPower, visitAiLeaderboard } from '../src/core/ai-leaderboard';
import { AI_ROSTER } from '../src/core/ai-roster';
import { ARENA, arenaRank } from '../src/core/arena';
import { bossView } from '../src/core/boss';
import { collectionBonus } from '../src/core/collection';
import { powerOf } from '../src/core/progression';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';

const time = (day: number, hour = 0) => +new Date(2026, 11, 20 + day, hour);

it('三榜同一批 36 个虚构角色，同一开档同日同榜，查询不写存档', () => {
  const save = newSave(time(0));
  const original = structuredClone(save);
  const view = aiLeaderboardStatus(save, time(7));
  expect(view).toEqual(aiLeaderboardStatus(save, time(7, 23)));
  expect(save).toEqual(original);
  expect(view).toMatchObject({ aiCount: 36, label: '单机模拟 · 非真实玩家', hasRedDot: false, hasRewards: false });
  const expected = AI_ROSTER.map(r => r.id).sort();
  for (const b of AI_BOARDS) {
    expect(view.boards[b].rows.filter(r => !r.isPlayer).map(r => r.id).sort()).toEqual(expected);
    expect(view.boards[b].rows.filter(r => r.isPlayer)).toHaveLength(1);
    expect(view.boards[b].rows.map(r => r.rank)).toEqual(Array.from({ length: 37 }, (_, i) => i + 1));
  }
});

it('按真实战力、塔和段位插入；同分玩家在先，越过上一个具体对手的差值准确', () => {
  const save = newSave(time(0));
  let view = aiLeaderboardStatus(save, time(14));
  const expected = save.formation.filter((id): id is string => !!id)
    .reduce((n, id) => n + powerOf(save.heroes[id], save.artifacts, collectionBonus(save)), 0);
  expect(leaderboardPlayerPower(save)).toBe(expected);
  expect(view.boards.power.player.value).toBe(expected);
  const rival = view.boards.arena.ahead!;
  expect(view.boards.arena.gapToPass).toBe(rival.value - save.arena.points);
  save.arena.points = rival.value;
  save.towerCleared = 30;
  view = aiLeaderboardStatus(save, time(14));
  expect(view.boards.arena.playerRank).toBeLessThan(view.boards.arena.rows.find(r => r.id === rival.id)!.rank);
  expect(view.boards.arena.player.division).toBe(arenaRank(rival.value).label);
  expect(view.boards.tower.playerRank).toBe(1);
  expect(view.boards.tower.ahead).toBeNull();
});

it('只从开档日期成长，单日变化有界、角色位置可以换位，玩家养成不反向抬高 AI', () => {
  const save = newSave(time(0));
  let sawPass = false;
  for (let d = 0; d < 100; d++) {
    const now = aiLeaderboardStatus(save, time(d));
    const next = aiLeaderboardStatus(save, time(d + 1));
    for (const key of AI_BOARDS) {
      const ai = now.boards[key].rows.filter(r => !r.isPlayer);
      const nextAi = next.boards[key].rows.filter(r => !r.isPlayer);
      if (ai.some((r, i) => r.id !== nextAi[i].id)) sawPass = true;
      for (const r of ai) {
        const delta = nextAi.find(n => n.id === r.id)!.value - r.value;
        expect(delta).toBeGreaterThanOrEqual(0);
        expect(delta).toBeLessThanOrEqual({ power: 5100, tower: 3, arena: 40 }[key]);
      }
    }
  }
  expect(sawPass).toBe(true);
  const a = aiLeaderboardStatus(save, time(7)).boards.power.rows.filter(r => !r.isPlayer).map(r => r.value);
  for (const h of Object.values(save.heroes)) h.level = 40;
  const b = aiLeaderboardStatus(save, time(7)).boards.power.rows.filter(r => !r.isPlayer).map(r => r.value);
  expect(a).toEqual(b);
});

it('保留 Boss 同名同 ID 阵容池；模拟竞技参考现有模板但不改变匹配', () => {
  const save = newSave(time(0));
  const identities = new Map<string, string>(AI_ROSTER.map(r => [r.id, r.name]));
  for (const day of [0, 1, 2]) {
    const view = bossView(save, time(day, 13));
    const rows = view.leaderboard.filter(r => !r.isPlayer);
    expect(rows).toHaveLength(30);
    for (const r of rows) expect(identities.get(r.id)).toBe(r.name);
  }
  const byId = new Map(ARENA.tiers.flatMap(t => t.opponents.map(o => [o.id, o])));
  for (const rival of aiLeaderboardStatus(save, time(9)).boards.arena.rows.filter(r => !r.isPlayer)) {
    expect(rival.template?.heroIds).toEqual(byId.get(rival.template!.id)!.formation.map(h => h.heroId));
  }
});

it('日期水位随存档；回拨保持 AI 读数不重抽，恢复后正常推进', () => {
  const save = newSave(time(0));
  expect(visitAiLeaderboard(save, time(11))).toBe(true);
  expect(visitAiLeaderboard(save, time(11, 12))).toBe(false);
  const restored = importSaveCode(exportSaveCode(save));
  const viewed = aiLeaderboardStatus(restored, time(11));
  const earlier = aiLeaderboardStatus(restored, time(5));
  expect(earlier).toMatchObject({ frozen: true, effectiveDate: viewed.effectiveDate, day: 11, boards: viewed.boards });
  expect(visitAiLeaderboard(restored, time(5))).toBe(false);
  expect(visitAiLeaderboard(restored, time(12))).toBe(true);
  expect(aiLeaderboardStatus(restored, time(12)).day).toBe(12);
  expect(aiLeaderboardStatus(restored, NaN).frozen).toBe(true);
});

it('v20 迁移只增加空日期水位，不重置开档时间、积分或塔层', () => {
  const old = { ...newSave(time(0)), version: 20, leaderboardDate: undefined, towerCleared: 16 };
  old.arena.points = 730;
  const next = migrateSave(old);
  expect(next).toMatchObject({ version: 28, createdAt: old.createdAt, towerCleared: 16, arena: old.arena, leaderboardDate: '' });
  expect(aiLeaderboardStatus(next, time(16)).day).toBe(16);
  expect(() => migrateSave({ ...next, leaderboardDate: '2026-02-30' })).toThrow('江湖榜存档日期无效');
});
