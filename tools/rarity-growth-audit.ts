import { BALANCE, HEROES } from '../src/core/data';
import { newSave } from '../src/core/save';
import { powerOf } from '../src/core/progression';

// Same build profiles on both revisions. Character-dependent effects and rounding stay real.
const rows = HEROES.flatMap(({ id, rarity }) => [1, 5, 15, BALANCE.maxLevel].flatMap(level => {
  const save = newSave(0);
  return [0, 1].map(profile => {
    const hero = profile
      ? { ...save.heroes[id], id, level, shards: 25, star: 3, awakening: 2, skillLevel: 3 }
      : { id, level, shards: 0 };
    return { id, rarity, level, profile, power: powerOf(hero, save.artifacts) };
  });
}));
console.log(JSON.stringify(rows));
