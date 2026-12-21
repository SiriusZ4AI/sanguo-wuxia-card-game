import { BALANCE, STAGES } from '../src/core/data';
import { EQUIPMENT, enhanceCostFor, type QualityId } from '../src/core/equipment';

// Normalized repeatable output only: no first clears, paid/VIP multiplier, idle or gifts.
const dailyRuns = BALANCE.simAssumptions.dailyStageRuns;
const repeatable = [2, 4, 6].map(chapter => {
  const stage = STAGES.filter(s => s.chapter === chapter).at(-1)!;
  return { stage: stage.id, dailyCopper: stage.rewards.coins * dailyRuns };
});
const costs = EQUIPMENT.qualities.map(q => {
  const prices = Array.from({ length: q.maxLevel }, (_, level) => enhanceCostFor({
    quality: q.id as QualityId, level, setId: EQUIPMENT.sets[0].id, nameIdx: 0,
  })!);
  const total = prices.reduce((a, b) => a + b, 0);
  return { id: q.id, max: q.maxLevel, first: prices[0], last: prices.at(-1), total,
    equivalentDays: repeatable.map(x => +(total / x.dailyCopper).toFixed(2)) };
});
console.log(JSON.stringify({ dailyRuns, repeatable, costs }, null, 2));
