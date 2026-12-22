import { BATTLE_RAGE } from '../src/core/battle';

export const hitGainArms = [5, 10, 13] as const;

/** CLI only. Changes the imported config in this simulation process, never the file or live game. */
export function setSimulationHitGain(argv: string[], paired: boolean, fixedRounds: boolean) {
  const selected = argv.filter(arg => arg === '--rage-hit-gain' || arg.startsWith('--rage-hit-gain='));
  if (!selected.length) return undefined;
  const gain = hitGainArms.find(value => selected.length === 1 && selected[0] === `--rage-hit-gain=${value}`);
  if (gain === undefined || !paired || fixedRounds) {
    throw new Error('Use one --rage-hit-gain=5|10|13 with --paired-economy and without --fixed-round-skills.');
  }
  if (BATTLE_RAGE.hitGain !== 5) throw new Error('This study uses the v1.8.4 +5 baseline.');
  BATTLE_RAGE.hitGain = gain;
  return gain;
}
