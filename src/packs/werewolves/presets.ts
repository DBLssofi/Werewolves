/**
 * Ready-made Custom decks (chosen by the user, 2026-12-21). Each one passes the setup rules
 * (`validateSetup`); names and descriptions are in the translation files under `presets.<id>`.
 */
import type { RoleCount } from '@/engine/types';

export interface Preset {
  id: string;
  roles: RoleCount[];
  /** Many tricky roles and few clues for the village: its tile says so. */
  expert?: boolean;
}

const deck = (spec: Record<string, number>): RoleCount[] => Object.entries(spec).map(([roleId, count]) => ({ roleId, count }));

export const PRESETS: readonly Preset[] = [
  { id: 'first_blood', roles: deck({ werewolf: 2, seer: 1, hunter: 1, lycan: 1, villager: 3 }) },
  { id: 'whispers', roles: deck({ mystic_wolf: 1, sneaky_wolf: 1, seer: 1, aura_seer: 1, pi: 1, lycan: 1, villager: 4 }) },
  { id: 'blood_bonds', roles: deck({ werewolf: 3, cupid: 1, wild_child: 1, cursed: 1, ghost: 1, seer: 1, witch: 1, hunter: 1, villager: 2 }) },
  { id: 'pack_rises', roles: deck({ alpha_wolf: 1, dark_wolf: 1, werewolf: 1, seer: 1, witch: 1, salvator: 1, hunter: 1, knight: 1, villager: 4 }) },
  {
    id: 'court',
    roles: deck({ werewolf: 2, devil_wolf: 1, prince: 1, bodyguard: 1, musketeer: 1, dictator: 1, judge: 1, lawyer: 1, seer: 1, villager: 4 }),
  },
  {
    id: 'madness',
    expert: true,
    roles: deck({
      werewolf: 2, shadow_wolf: 1, avenger_wolf: 1, rat: 1, angel: 1, seer: 1, witch: 1, doctor: 1,
      troublemaker: 1, drunk: 1, robber: 1, cat: 1, bear: 1, villager: 2,
    }),
  },
];

/** Number of cards in a deck, which is also its number of players. */
export const deckSize = (roles: readonly RoleCount[]): number => roles.reduce((s, r) => s + r.count, 0);

/** Same cards in the same numbers, in any order. */
export function sameDeck(a: readonly RoleCount[], b: readonly RoleCount[]): boolean {
  const key = (rs: readonly RoleCount[]) =>
    rs.filter((r) => r.count > 0).map((r) => `${r.roleId}:${r.count}`).sort().join(',');
  return key(a) === key(b);
}
