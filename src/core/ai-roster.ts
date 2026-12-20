import bossConfig from '../../config/boss.json';

/** The original offline boss aliases are the canonical cast. Append, never reorder. */
export const AI_ROSTER = Object.freeze(bossConfig.ai.names.map((name, index) =>
  Object.freeze({ id: `wulin-${String(index + 1).padStart(2, '0')}`, name })));
