/**
 * What really happened at night: the hidden turns of a finished game, for DBLS to tell on the Game over screen
 * (2026-12-23, after a test game whose players only learned at the end that the wolves had killed their own packmate).
 * Read from the log alone; it never changes the game.
 */
import { friend, wolfish } from './comments';
import type { LogTime, Session } from './session';

export const TWISTS = ['swapWolf', 'swapKill', 'infected', 'seerOut', 'healed', 'poisonWolf', 'poisonFriend', 'cured'] as const;
export type TwistId = (typeof TWISTS)[number];

export interface Twist {
  id: TwistId;
  at: LogTime;
  /** Seats for the {{actor}}, {{target}} and {{other}} names in the text. */
  actor?: number;
  target: number;
  other?: number;
}

/** More would be a lecture: the best ones are kept, in the order of `TWISTS`. */
export const MOST_TWISTS = 6;

export function storyOf(s: Session, most = MOST_TWISTS): Twist[] {
  const found: Twist[] = [];
  s.log.forEach((entry, i) => {
    const { at, event } = entry;
    if (event.kind === 'execution') {
      const target = event.deaths[0]?.seat;
      const p = target === undefined ? undefined : s.state.players[target];
      if (target !== undefined && p?.roleId === 'seer' && friend(p)) found.push({ id: 'seerOut', at, target });
    }
    if (event.kind !== 'dawn' || !('night' in at)) return;
    const actions = s.log.slice(0, i).flatMap((e) => ('night' in e.at && e.at.night === at.night && e.event.kind === 'nightAction' ? [e.event] : []));
    const died = (seat: number, cause?: string) => event.deaths.some((d) => d.seat === seat && (!cause || d.cause === cause));
    const swap = actions.flatMap(({ action: a, result }) => (a.kind === 'swap' && !result.failed ? [a] : [])).at(-1);
    for (const { action: a, result } of actions) {
      if (result.failed) continue;
      if (a.kind === 'packVictim') {
        if (typeof result.told === 'number') found.push({ id: 'infected', at, target: result.told });
        const moved = swap && (a.target === swap.a ? swap.b : a.target === swap.b ? swap.a : undefined);
        if (!a.infect && swap && moved !== undefined && died(moved, 'pack')) {
          found.push({ id: wolfish(s.state.players[moved]) ? 'swapWolf' : 'swapKill', at, actor: swap.seat, target: moved, other: a.target });
        }
      }
      if (a.kind === 'heal' && !died(a.target)) found.push({ id: 'healed', at, actor: a.seat, target: a.target });
      if (a.kind === 'poison') {
        const target = event.deaths.find((d) => d.cause === 'poison')?.seat;
        const p = target === undefined ? undefined : s.state.players[target];
        if (target !== undefined && wolfish(p)) found.push({ id: 'poisonWolf', at, actor: a.seat, target });
        else if (target !== undefined && friend(p)) found.push({ id: 'poisonFriend', at, actor: a.seat, target });
      }
      if (a.kind === 'examine' && a.seat !== a.target && result.answer === 'thumbUp') found.push({ id: 'cured', at, actor: a.seat, target: a.target });
    }
  });
  const kept = new Set([...found].sort((x, y) => TWISTS.indexOf(x.id) - TWISTS.indexOf(y.id)).slice(0, most));
  return found.filter((t) => kept.has(t));
}
