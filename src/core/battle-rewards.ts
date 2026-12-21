import { collectionBonus } from './collection';
import { HERO_BY_ID } from './data';
import { EQUIPMENT, equipBonuses, pieceName, setStatus, starterEquip, type BagItem, type EquipPiece } from './equipment';
import { powerOf } from './progression';
import type { SaveData } from './types';

export type BattleDropReason =
  'invalid_uid' | 'not_in_bag' | 'ambiguous_uid' | 'hero_not_owned' | 'worn_locked' | 'pending_refinement';
type Rejected = { ok: false; reason: BattleDropReason };
const reject = (reason: BattleDropReason): Rejected => ({ ok: false, reason });

/** UID is assigned when looted, and only identifies a piece while it is in the bag. */
export function findBattleDrop(save: SaveData, uid: string): Rejected | { ok: true; item: Readonly<BagItem>; packEntryId: string } {
  if (typeof uid !== 'string' || !uid.trim()) return reject('invalid_uid');
  const matches = save.equipment?.bag?.filter((item) => item.uid === uid) ?? [];
  if (matches.length === 0) return reject('not_in_bag');
  if (matches.length !== 1) return reject('ambiguous_uid');
  return { ok: true, item: structuredClone(matches[0]!), packEntryId: `bag:${uid}` };
}

const summarizeGear = (gear: Record<string, EquipPiece> | undefined) => ({
  bonuses: equipBonuses(gear),
  sets: setStatus(gear).filter((s) => s.active2).map((s) => ({
    id: s.set.id, name: s.set.name, active2: s.active2, active4: s.active4,
  })),
});

/** Preview the existing manual equip action without committing or spending anything. */
export function previewBattleDropEquip(save: SaveData, uid: string, heroId: string) {
  const drop = findBattleDrop(save, uid);
  if (!drop.ok) return drop;
  if (!HERO_BY_ID.has(heroId) || !Object.hasOwn(save.heroes, heroId)) return reject('hero_not_owned');
  const hero = save.heroes[heroId]!;
  const { uid: _, slot, ...proposedPiece } = drop.item;
  const worn = hero.equip?.[slot];
  // This shortcut does not implicitly replace protected gear or resolve pending affixes.
  if (worn?.locked) return reject('worn_locked');
  if (worn?.refinement?.pending || proposedPiece.refinement?.pending) return reject('pending_refinement');

  const equip = { ...(hero.equip ?? starterEquip(heroId)), [slot]: proposedPiece };
  const collection = collectionBonus(save);
  const beforePower = powerOf(hero, save.artifacts, collection);
  const afterPower = powerOf({ ...hero, equip }, save.artifacts, collection);
  return {
    ok: true, heroId, slot, stat: EQUIPMENT.slots.find((x) => x.id === slot)!.stat,
    item: drop.item,
    current: worn ? { name: pieceName(slot, worn), piece: structuredClone(worn) } : null,
    proposedName: pieceName(slot, proposedPiece),
    addsStarterGear: hero.equip === undefined,
    before: { power: beforePower, ...summarizeGear(hero.equip) },
    after: { power: afterPower, ...summarizeGear(equip) },
  } as const;
}
