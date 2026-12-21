import { ARENA, arenaEnemyFormation } from '../src/core/arena';
import { makeCombatant, runBattle } from '../src/core/battle';
import { challengeBoss } from '../src/core/boss';
import { STAGES } from '../src/core/data';
import { mulberry32 } from '../src/core/rng';
import { newSave } from '../src/core/save';

const formations = [
  ['caoren', 'guanyu', 'zhaoyun', 'huangzhong', 'ningchuan'],
  ['xuchu', 'weiyan', 'taishici', 'caocao', 'diaochan'],
  ['caoren', 'guanyu', 'zhugeliang', 'taishici', 'ningchuan'],
] as const;

const arena = ARENA.tiers.flatMap(tier => tier.opponents.map(opponent => {
  const enemy = arenaEnemyFormation(opponent);
  const level = Math.round(enemy.reduce((sum, unit) => sum + unit.level, 0) / enemy.length);
  const results = formations.flatMap(ids => [-12, -6, 0, 6, 12].flatMap(offset => {
    const player = ids.map((id, slot) => makeCombatant(id, Math.max(1, level + offset), 'player', slot, 5));
    return Array.from({ length: 24 }, (_, seed) => runBattle(player.map(unit => ({ ...unit })), enemy.map(unit => ({ ...unit })), mulberry32(7700 + seed)).win);
  }));
  return { id: opponent.id, wins: results.filter(Boolean).length, total: results.length };
}));

// The real boss rotation and score settlement, with max stars on one fixed squad.
const bosses = Array.from({ length: 7 }, (_, day) => {
  const now = +new Date(2026, 11, 21 + day, 12);
  const save = newSave(now);
  save.clearedStages = STAGES.map(stage => stage.id);
  save.formation = [...formations[0]];
  for (const id of formations[0]) save.heroes[id] = { id, level: 35, star: 5, shards: 0 };
  const attempt = challengeBoss(save, now);
  if (!attempt) throw new Error('Boss fixture did not start');
  if (attempt.battle.enemyTeam.some(unit => unit.star !== undefined)) throw new Error('Boss unexpectedly gained stars');
  return { id: attempt.view.boss.id, adds: attempt.view.boss.adds.length, damage: attempt.damage };
});

console.log(JSON.stringify({ arena, bosses }, null, 2));
