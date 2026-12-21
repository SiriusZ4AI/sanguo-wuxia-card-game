import config from '../../config/gear-ascension.json';

export const GEAR_ASCENSION = config;
export const ascensionTiers = (quality: string): readonly { materials: number; bonusBp: number }[] =>
  quality === 'orange' || quality === 'red' ? config.tiers[quality] : [];
export function restoreGearTier(value: unknown, quality: string): number | undefined {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
    && value <= ascensionTiers(quality).length ? value : undefined;
}
export function gearTierRatio(quality: string, tier: number | undefined): number {
  return (ascensionTiers(quality)[(tier ?? 0) - 1]?.bonusBp ?? 0) / 10000;
}
