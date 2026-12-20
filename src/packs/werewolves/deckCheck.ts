/**
 * Warnings about a Custom deck that the setup screen shows but never enforces
 * (Rulebook, section 4: "The narrator has the final say and may pick any roles").
 */
import type { RoleCount } from '@/engine/types';
import { getRole } from './roles';

export type DeckWarning = 'noWolves' | 'onlyWolves';

/** A card that hunts with the pack: the werewolf team minus the Minion (who does not kill). */
const packWolf = (id: string) => getRole(id).team === 'werewolf' && id !== 'minion';

export function deckWarnings(roles: readonly RoleCount[]): DeckWarning[] {
  const dealt = roles.filter((r) => r.count > 0).map((r) => r.roleId);
  if (dealt.length === 0) return [];
  // No wolf and no Lonely Wolf: nothing stops the village win at the first dawn (Rulebook, section 2).
  if (!dealt.some((id) => packWolf(id) || id === 'lonely_wolf')) return ['noWolves'];
  // Only pack wolves: they already outnumber everyone else, so they win at the first dawn.
  if (dealt.every(packWolf)) return ['onlyWolves'];
  return [];
}
