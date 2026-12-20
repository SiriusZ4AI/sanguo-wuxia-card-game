import { expect, it } from 'vitest';
import { applyFormationPreset, formationPresetsOf, isCurrentPreset, saveFormationPreset } from '../src/core/formation-presets';
import { exportSaveCode, importSaveCode, migrateSave, newSave } from '../src/core/save';

it('三套预设可存可切换，旧档迁移默认第一套为当前阵容', () => {
  const save = newSave(0);
  expect(formationPresetsOf(save)).toHaveLength(3);
  expect(isCurrentPreset(save, 0)).toBe(true);
  const stored = saveFormationPreset({ ...save, formation: ['zhaoyun', null, 'xiaoqiao', null, null] }, 1)!;
  const applied = applyFormationPreset({ ...stored, formation: [null, null, null, null, null] }, 1)!;
  expect(applied.applied).toBe(2);
  expect(applied.save.formation).toEqual(['zhaoyun', null, 'xiaoqiao', null, null]);
  expect(saveFormationPreset(save, 3)).toBeNull();
  expect(applyFormationPreset(save, -1)).toBeNull();
  const { formationPresets, ...old } = save;
  const migrated = migrateSave({ ...old, version: 11 });
  expect(migrated.version).toBe(12);
  expect(migrated.formationPresets[0]).toEqual(save.formation);
  expect(importSaveCode(exportSaveCode(stored)).formationPresets).toEqual(stored.formationPresets);
});

it('预设里的未拥有/重复武将启用时自动空出，不污染存档', () => {
  const save = newSave(0);
  save.formationPresets = [['guanyu', 'zhangfei', 'zhangfei', 'nobody', null], [], 'bad' as never];
  const out = applyFormationPreset(save, 0)!;
  expect(out.applied).toBe(1);
  expect(out.save.formation).toEqual([null, 'zhangfei', null, null, null]);
  expect(formationPresetsOf(save)[2]).toEqual([null, null, null, null, null]);
});
