import { DAILY, HERO_BY_ID, STAGES } from './data';
import { todayKey } from './day-key';
import { levelUpCost } from './progression';
import { heroLevelCap } from './hero-level';
import { staminaStatus } from './stamina';
import type { SaveData } from './types';

const firstChapter = STAGES.filter((stage) => stage.chapter === 1);
const lastFirstStage = firstChapter.at(-1)?.id;
const laterStageIds = new Set(STAGES.filter((stage) => stage.chapter > 1).map((stage) => stage.id));

type FocusBase = { stageId: string; deployed: number; available: number; retry: boolean };
type RewardSource = { source: 'sign_in'; coins: number } | { source: 'daily_task'; taskId: string; coins: number };
export type FirstChapterFocus =
  | { kind: 'normal'; reason: 'chapter_complete' | 'no_open_stage' }
  | (FocusBase & { kind: 'formation'; reason: 'vacancy_with_bench' })
  | (FocusBase & { kind: 'reward'; reason: 'affords_upgrade'; reward: RewardSource; upgradeHeroId: string; shortBy: number })
  | (FocusBase & { kind: 'stage'; reason: 'continue' | 'retry' | 'stamina_short'; stamina: number; staminaCost: number });

/** Return exactly one first-chapter action. Read-only; no daily reset, wallet or save writes. */
export function firstChapterFocus(save: SaveData, now = Date.now(), pendingStageId?: string | null): FirstChapterFocus {
  const cleared = new Set(save.clearedStages);
  if ((lastFirstStage && cleared.has(lastFirstStage)) || save.clearedStages.some((id) => laterStageIds.has(id))) {
    return { kind: 'normal', reason: 'chapter_complete' };
  }
  const stage = firstChapter.find((candidate, index) =>
    !cleared.has(candidate.id) && (index === 0 || cleared.has(firstChapter[index - 1]!.id)));
  if (!stage) return { kind: 'normal', reason: 'no_open_stage' };
  const valid = (id: string | null): id is string => id !== null && HERO_BY_ID.has(id) && Object.hasOwn(save.heroes, id);
  const active = new Set(save.formation.slice(0, 5).filter(valid));
  const deployed = active.size;
  const available = Object.keys(save.heroes).filter((id) => valid(id) && !active.has(id)).length;
  const retry = pendingStageId === stage.id;
  const meta = { stageId: stage.id, deployed, available, retry };
  if (deployed < 5 && available > 0) return { ...meta, kind: 'formation', reason: 'vacancy_with_bench' };

  const stamina = staminaStatus(save, now).total;
  const staminaCost = DAILY.stamina.stageCost;
  if (stamina < staminaCost) return { ...meta, kind: 'stage', reason: 'stamina_short', stamina, staminaCost };

  // Whitelist existing free, copper-paying actions. Do not call taskProgress here:
  // it can replace yesterday's daily ledger while rendering.
  const upgradable = [...active].map((id) => save.heroes[id]!).filter((hero) => hero.level < heroLevelCap(save))
    .sort((a, b) => levelUpCost(a.level) - levelUpCost(b.level))[0];
  if (upgradable) {
    const shortBy = levelUpCost(upgradable.level) - save.coins;
    if (shortBy > 0) {
      const date = todayKey(now);
      const ready: RewardSource[] = [];
      if (save.signIn.lastDate < date) {
        const reward = DAILY.signInRewards[save.signIn.totalDays % DAILY.signInRewards.length] as { coins?: number };
        if ((reward.coins ?? 0) >= shortBy) ready.push({ source: 'sign_in', coins: reward.coins! });
      }
      if (save.daily.date === date) {
        for (const task of DAILY.dailyTasks) {
          const reward = task.reward as { coins?: number };
          const stages = task.id.startsWith('stage') ? save.daily.stages : 0;
          if ((reward.coins ?? 0) >= shortBy && stages >= task.target && !save.daily.claimed.includes(task.id)) {
            ready.push({ source: 'daily_task', taskId: task.id, coins: reward.coins! });
          }
        }
      }
      // More helpful means enough for the chosen training, not the largest red dot.
      // Prefer the task over sign-in when both are ready, so the action has a clear cause.
      const reward = ready.find((entry) => entry.source === 'daily_task') ?? ready[0];
      if (reward) return { ...meta, kind: 'reward', reason: 'affords_upgrade', reward, upgradeHeroId: upgradable.id, shortBy };
    }
  }
  return { ...meta, kind: 'stage', reason: retry ? 'retry' : 'continue', stamina, staminaCost };
}
