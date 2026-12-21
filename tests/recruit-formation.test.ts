import { beforeEach, describe, expect, it } from 'vitest';
import { collectionBonus } from '../src/core/collection';
import { powerOf } from '../src/core/progression';
import { confirmRecruitPlacement, previewRecruitPlacement } from '../src/core/recruit-formation';
import { newSave } from '../src/core/save';
import type { SaveData } from '../src/core/types';

const owned = (id: string) => ({ id, level: 1, shards: 0 });
let save: SaveData;
beforeEach(() => {
  save = newSave(1_800_000_000_000);
  for (const id of ['xuchu', 'simayi', 'lumeng']) save.heroes[id] = owned(id);
  save.formationPresetNames = ['主线', '竞技', '晚上换阵'];
  save.formationPresets[1] = ['xuchu', 'zhaoyun', 'xiaoqiao', null, null];
});

function quote(id: string, slot: number) {
  const r = previewRecruitPlacement(save, id, slot);
  if (!r.ok) throw new Error(r.reason);
  return r.quote;
}

describe('explicit recruit placement', () => {
  it('previews a back-row vacancy without changing saves, then updates only the live formation', () => {
    const original = structuredClone(save);
    const q = quote('simayi', 3);
    const bonus = collectionBonus(save);
    expect(q).toMatchObject({ replacedId: null, row: 'back', losesHealing: false });
    expect(q.after.formation).toEqual(['zhangfei', 'zhaoyun', 'xiaoqiao', 'simayi', null]);
    expect(q.after.power - q.before.power).toBe(powerOf(save.heroes.simayi, save.artifacts, bonus));
    expect(save).toEqual(original);
    const r = confirmRecruitPlacement(save, q);
    expect(r).toEqual({ ok: true, save: { ...original, formation: [...q.after.formation] } });
    expect(save).toEqual(original);
    if (r.ok) expect(r.save.formation).not.toBe(q.after.formation);
  });

  it('warns only when the sole healing skill is displaced', () => {
    save.formation = ['zhangfei', 'zhaoyun', 'xiaoqiao', 'xuchu', 'lumeng'];
    const r = quote('simayi', 2);
    expect(r).toMatchObject({ replacedId: 'xiaoqiao', before: { healers: ['xiaoqiao'] }, after: { healers: [] }, losesHealing: true });
    expect(quote('simayi', 0)).toMatchObject({ row: 'front', replacedId: 'zhangfei', losesHealing: false });
    const result = confirmRecruitPlacement(save, r);
    expect(result).toMatchObject({ ok: true, save: { formation: ['zhangfei', 'zhaoyun', 'simayi', 'xuchu', 'lumeng'] } });
  });

  it('does not warn when another healer still covers the team, or the replacement can also heal', () => {
    save.heroes.huatuo = owned('huatuo');
    save.formation[3] = 'huatuo';
    expect(quote('simayi', 2)).toMatchObject({ after: { healers: ['huatuo'] }, losesHealing: false });
    save.formation[3] = null;
    expect(quote('huatuo', 2)).toMatchObject({ after: { healers: ['huatuo'] }, losesHealing: false });
  });

  it('rejects an invalid slot, unknown or unowned hero, duplicate deployment and malformed formation', () => {
    for (const slot of [-1, 5, 2.5, NaN]) {
      expect(previewRecruitPlacement(save, 'simayi', slot)).toEqual({ ok: false, reason: 'invalid_slot' });
    }
    expect(previewRecruitPlacement(save, 'not-a-hero', 3)).toEqual({ ok: false, reason: 'not_owned' });
    expect(previewRecruitPlacement(save, 'lvbu', 3)).toEqual({ ok: false, reason: 'not_owned' });
    expect(previewRecruitPlacement(save, 'xiaoqiao', 3)).toEqual({ ok: false, reason: 'already_deployed' });
    save.formation[4] = 'xiaoqiao';
    expect(previewRecruitPlacement(save, 'simayi', 3)).toEqual({ ok: false, reason: 'invalid_formation' });
  });

  it('refuses a stale quote after another placement/upgrade and refuses a repeated confirmation', () => {
    const old = quote('simayi', 3);
    save.heroes.xiaoqiao.level++;
    expect(confirmRecruitPlacement(save, old)).toEqual({ ok: false, reason: 'stale_preview' });
    const current = quote('simayi', 3);
    const changedElsewhere = { ...save, formation: ['zhangfei', 'zhaoyun', 'xiaoqiao', null, 'xuchu'] };
    expect(confirmRecruitPlacement(changedElsewhere, current)).toEqual({ ok: false, reason: 'stale_preview' });
    const done = confirmRecruitPlacement(save, current);
    if (!done.ok) throw new Error(done.reason);
    expect(confirmRecruitPlacement(done.save, current)).toEqual({ ok: false, reason: 'stale_preview' });
  });

  it('does not erase unrelated live state since preview (including preset edits)', () => {
    const old = quote('simayi', 3);
    const renamed = { ...save, coins: save.coins + 1_000, formationPresetNames: ['新名字', '竞技', '推图'] };
    const done = confirmRecruitPlacement(renamed, old);
    expect(done).toEqual({ ok: true, save: { ...renamed, formation: [...old.after.formation] } });
  });
});
