import type { SaveData } from './types';

export const PRESET_COUNT = 3;
export const PRESET_NAMES = ['阵容一', '阵容二', '阵容三'];
export type FormationPreset = (string | null)[];

const emptyPreset = (): FormationPreset => [null, null, null, null, null];

function sanitizePreset(value: unknown): FormationPreset {
  if (!Array.isArray(value)) return emptyPreset();
  const seen = new Set<string>();
  return Array.from({ length: 5 }, (_, i) => {
    const id = value[i];
    if (typeof id !== 'string' || !id || seen.has(id)) return null;
    seen.add(id);
    return id;
  });
}

/** 新档/旧档迁移：第一套预设默认就是当前阵容，另外两套空着等玩家存。 */
export function newFormationPresets(formation: readonly (string | null)[]): FormationPreset[] {
  return [sanitizePreset([...formation]), emptyPreset(), emptyPreset()];
}

export function restoreFormationPresets(value: unknown, formation: readonly (string | null)[]): FormationPreset[] {
  if (!Array.isArray(value)) return newFormationPresets(formation);
  return Array.from({ length: PRESET_COUNT }, (_, i) => sanitizePreset(value[i]));
}

export function formationPresetsOf(save: Pick<SaveData, 'formation' | 'formationPresets'>): FormationPreset[] {
  return restoreFormationPresets(save.formationPresets, save.formation);
}

/** 把当前阵容存进第 index 套预设（覆盖）。 */
export function saveFormationPreset(save: SaveData, index: number): SaveData | null {
  if (!Number.isInteger(index) || index < 0 || index >= PRESET_COUNT) return null;
  const presets = formationPresetsOf(save);
  presets[index] = sanitizePreset([...save.formation]);
  return { ...save, formationPresets: presets };
}

/** 启用第 index 套预设：未拥有的武将自动空出该槽位，重复只保留第一个。 */
export function applyFormationPreset(save: SaveData, index: number): { save: SaveData; applied: number } | null {
  if (!Number.isInteger(index) || index < 0 || index >= PRESET_COUNT) return null;
  const preset = formationPresetsOf(save)[index];
  const seen = new Set<string>();
  const formation = preset.map((id) => {
    if (!id || seen.has(id) || !Object.hasOwn(save.heroes, id)) return null;
    seen.add(id);
    return id;
  });
  return { save: { ...save, formation }, applied: seen.size };
}

export function isCurrentPreset(save: Pick<SaveData, 'formation' | 'formationPresets'>, index: number): boolean {
  const preset = formationPresetsOf(save)[index];
  return !!preset && preset.every((id, i) => id === (save.formation[i] ?? null));
}
