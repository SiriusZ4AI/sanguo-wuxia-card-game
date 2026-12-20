/** Frozen-roster mechanics probe, not arena matching or a human win-rate estimate. */
import { ARENA, arenaEnemyFormation } from '../src/core/arena';
import { playerFormation, runBattle } from '../src/core/battle';
import { heroDef } from '../src/core/data';
import { starterEquip } from '../src/core/equipment';
import { mulberry32 } from '../src/core/rng';
import { newSave } from '../src/core/save';
import { selectTalent, TALENTS, type TalentBranch } from '../src/core/talents';

const slots = ['zhangfei','zhaoyun','xiaoqiao','huangzhong','diaochan'];
const modes = ['none','attack','guard','tech','mixed'] as const;
const opponents = ARENA.tiers.at(-1)!.opponents;
const levels = [20,21,22,23,24,25,26];
const seeds = 72;
for (const opponent of opponents) {
  const wins = Object.fromEntries(modes.map(mode => [mode, 0])) as Record<typeof modes[number], number>;
  const baseline: boolean[] = [];
  const flips = Object.fromEntries(modes.slice(1).map(mode => [mode, { newWin: 0, lostWin: 0 }])) as Record<Exclude<typeof modes[number], 'none'>, { newWin: number; lostWin: number }>;
  for (const level of levels) {
    for (const mode of modes) {
      const save = newSave(0);
      save.clearedStages = [TALENTS.unlockStage];
      save.formation = slots;
      for (const [slot,id] of slots.entries()) {
        const equip=starterEquip(id);
        for (const p of Object.values(equip)) { p.quality='purple'; p.level=5; }
        save.heroes[id] = { id, level, star:2, shards:0, equip };
        if (mode !== 'none') {
          const branch: TalentBranch = mode !== 'mixed' ? mode
            : slot < 2 ? 'guard' : heroDef(id).skill.kind === 'heal' ? 'tech' : 'attack';
          if (!selectTalent(save,id,branch).ok) throw new Error('probe failed to select talent');
        }
      }
      const team = playerFormation(save);
      for (let i = 0; i < seeds; i++) {
        const won = runBattle(team, arenaEnemyFormation(opponent), mulberry32(60000 + 1000 * level + i)).win;
        if (won) wins[mode]++;
        const j = (level - levels[0]) * seeds + i;
        if (mode === 'none') baseline[j] = won;
        else if (won && !baseline[j]) flips[mode].newWin++;
        else if (!won && baseline[j]) flips[mode].lostWin++;
      }
    }
  }
  console.log(opponent.id, `${levels.length * seeds} pairs per mode`, wins, flips);
}
