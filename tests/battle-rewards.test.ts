import { describe, expect, it } from 'vitest';
import { findBattleDrop, previewBattleDropEquip } from '../src/core/battle-rewards';
import { collectionBonus } from '../src/core/collection';
import { EQUIPMENT, addToBag, dismantle, equipBonuses, equipFromBag, rollPiece } from '../src/core/equipment';
import { awardStageLoot } from '../src/core/loot';
import { powerOf } from '../src/core/progression';
import { actionRng, mulberry32 } from '../src/core/rng';
import { newSave } from '../src/core/save';
import { chapterStarProgress, claimChapterStarChest } from '../src/core/stage-stars';

describe('battle reward follow-through', () => {
  it('opens the exact 10001 / 1-4 purple weapon by bag UID even if sorted or a second copy exists', () => {
    const save = newSave(0);
    const drops = Array.from({ length: 4 }, (_, i) =>
      awardStageLoot(save, 1, true, actionRng(10_001 + i * 101, 'loot')).drop);
    expect(drops.slice(0, 3)).toEqual([null, null, null]);
    const drop = drops[3]!;
    expect(drop).toMatchObject({ uid: 'eq1', quality: 'purple', slot: 'weapon' });
    const copy = addToBag(save, drop);
    save.equipment.bag.reverse();
    const before = structuredClone(save);
    expect(findBattleDrop(save, drop.uid)).toEqual({ ok: true, item: drop, packEntryId: 'bag:eq1' });
    expect(findBattleDrop(save, copy.uid)).toMatchObject({ ok: true, item: { uid: 'eq2' } });
    expect(save).toEqual(before);
  });

  it('never guesses a match if the piece was equipped, dismantled or the UID is ambiguous', () => {
    const save = newSave(0);
    const item = addToBag(save, rollPiece(mulberry32(20), 'purple', 'weapon'));
    const copy = addToBag(save, item);
    expect(equipFromBag(save, 'zhaoyun', item.uid)).toBe(true);
    expect(findBattleDrop(save, item.uid)).toEqual({ ok: false, reason: 'not_in_bag' });
    expect(dismantle(save, copy.uid)).toBeGreaterThan(0);
    expect(findBattleDrop(save, copy.uid)).toEqual({ ok: false, reason: 'not_in_bag' });
    expect(findBattleDrop(save, '')).toEqual({ ok: false, reason: 'invalid_uid' });
    save.equipment.bag = [item, { ...item }];
    expect(findBattleDrop(save, item.uid)).toEqual({ ok: false, reason: 'ambiguous_uid' });
  });

  it('shows real set/stat/power changes for the chosen hero without equipping in the preview', () => {
    const save = newSave(0);
    const hero = save.heroes.zhaoyun;
    const item = addToBag(save, { ...hero.equip!.weapon, uid: '', slot: 'weapon', quality: 'purple',
      setId: EQUIPMENT.sets.find((s) => s.id !== hero.equip!.weapon.setId)!.id });
    const before = structuredClone(save);
    const preview = previewBattleDropEquip(save, item.uid, 'zhaoyun');
    if (!preview.ok) throw new Error(preview.reason);
    expect(preview.current?.piece).toEqual(hero.equip!.weapon);
    expect(preview.before.sets.some((set) => set.active4)).toBe(true);
    expect(preview.after.sets.some((set) => set.active4)).toBe(false);
    expect(preview.before.power).toBe(powerOf(hero, save.artifacts, collectionBonus(save)));
    expect(save).toEqual(before);
    expect(equipFromBag(save, 'zhaoyun', item.uid)).toBe(true);
    expect(preview.after.bonuses).toEqual(equipBonuses(hero.equip));
    expect(preview.after.power).toBe(powerOf(hero, save.artifacts, collectionBonus(save)));
  });

  it('handles newly recruited heroes and refuses protected slots', () => {
    const save = newSave(0);
    save.heroes.lvbu = { id: 'lvbu', level: 1, shards: 0 };
    const item = addToBag(save, rollPiece(mulberry32(17), 'purple', 'weapon'));
    const selected = previewBattleDropEquip(save, item.uid, 'lvbu');
    expect(selected).toMatchObject({ ok: true, current: null, addsStarterGear: true });
    expect(previewBattleDropEquip(save, item.uid, 'huatuo')).toEqual({ ok: false, reason: 'hero_not_owned' });
    save.heroes.zhaoyun.equip!.weapon.locked = true;
    expect(previewBattleDropEquip(save, item.uid, 'zhaoyun')).toEqual({ ok: false, reason: 'worn_locked' });
    expect(equipFromBag(save, 'lvbu', item.uid)).toBe(true);
    if (!selected.ok) throw new Error(selected.reason);
    expect(selected.after.bonuses).toEqual(equipBonuses(save.heroes.lvbu.equip));
    expect(selected.after.power).toBe(powerOf(save.heroes.lvbu, save.artifacts, collectionBonus(save)));
  });

  it('does not offer a shortcut that silently replaces or wears a pending refinement', () => {
    const save = newSave(0);
    const item = addToBag(save, rollPiece(mulberry32(29), 'purple', 'weapon'));
    const pending = { rollsTowardGuarantee: 1, pending: { id: 1, affix: { stat: 'hp' as const, bp: 350 }, guaranteed: false } };
    save.heroes.zhaoyun.equip!.weapon.refinement = pending;
    expect(previewBattleDropEquip(save, item.uid, 'zhaoyun')).toEqual({ ok: false, reason: 'pending_refinement' });
    delete save.heroes.zhaoyun.equip!.weapon.refinement;
    item.refinement = pending;
    const before = structuredClone(save);
    expect(previewBattleDropEquip(save, item.uid, 'zhaoyun')).toEqual({ ok: false, reason: 'pending_refinement' });
    expect(save).toEqual(before);
  });

  it('shares the chapter chest ledger between a single claim and the existing claim-all iteration', () => {
    const save = newSave(0);
    for (const [i, n] of [3, 3, 2].entries()) {
      const id = `1-${i + 1}`;
      save.clearedStages.push(id);
      save.stageStars.best[id] = n as 2 | 3;
    }
    const ready = () => chapterStarProgress(save, 1).chests.filter((c) => c.claimable).map((c) => c.id);
    const claimAllChapter = () => ready().map((id) => claimChapterStarChest(save, 1, id));
    expect(ready()).toEqual(['bronze']);
    expect(claimChapterStarChest(save, 1, 'silver')).toBeNull();
    expect(claimChapterStarChest(save, 1, 'bronze')).toEqual({ artifactShards: 2 });
    expect(claimAllChapter()).toEqual([]);
    expect(save.artifactShards).toBe(2);
    for (const [i, n] of [3, 3, 2].entries()) {
      const id = `1-${i + 4}`;
      save.clearedStages.push(id);
      save.stageStars.best[id] = n as 2 | 3;
    }
    const ingots = save.ingots;
    expect(chapterStarProgress(save, 1).stars).toBe(16);
    expect(claimAllChapter()).toEqual([{ ingots: 40, shardChoice: 2 }]);
    expect(claimChapterStarChest(save, 1, 'silver')).toBeNull();
    expect(save.ingots).toBe(ingots + 40);
    expect(save.shardChoice).toBe(2);
    expect(save.stageStars.claimedChests).toEqual(['1:bronze', '1:silver']);
  });
});
