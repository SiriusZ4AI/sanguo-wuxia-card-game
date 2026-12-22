import { afterEach, describe, expect, it } from 'vitest';
import { BATTLE_RAGE } from '../src/core/battle';
import { setSimulationHitGain } from '../tools/rage-hit-gain-study';

const shipped = BATTLE_RAGE.hitGain;
afterEach(() => { BATTLE_RAGE.hitGain = shipped; });

describe('offline rage study CLI', () => {
  it('leaves the normal simulator on the shipped config without a flag', () => {
    expect(setSimulationHitGain([], false, false)).toBeUndefined();
    expect(BATTLE_RAGE.hitGain).toBe(shipped);
  });

  it.each([5, 10, 13])('accepts the explicit +%i comparison arm', gain => {
    expect(setSimulationHitGain([`--rage-hit-gain=${gain}`], true, false)).toBe(gain);
    expect(BATTLE_RAGE.hitGain).toBe(gain);
  });

  it('rejects a missing value, unsupported gain, duplicate, unpaired or fixed-round comparison', () => {
    expect(() => setSimulationHitGain(['--rage-hit-gain'], true, false)).toThrow();
    expect(() => setSimulationHitGain(['--rage-hit-gain=6'], true, false)).toThrow();
    expect(() => setSimulationHitGain(['--rage-hit-gain=5', '--rage-hit-gain=10'], true, false)).toThrow();
    expect(() => setSimulationHitGain(['--rage-hit-gain=10'], false, false)).toThrow();
    expect(() => setSimulationHitGain(['--rage-hit-gain=10'], true, true)).toThrow();
    expect(BATTLE_RAGE.hitGain).toBe(shipped);
  });
});
