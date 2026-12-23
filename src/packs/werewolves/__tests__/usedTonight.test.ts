/**
 * A power used up tonight: its holder is still the one acting until they go back to sleep, so the screen shows the
 * result (the Robber's new card, the Lovers to tap) instead of crossed arms. Crossed arms start the next night.
 */
import { actsTonight, currentCalls, dispatch, newSession, type Session } from '../session';
import type { NightAction } from '../nightActions';
import { gameOf } from './fixtures';

const run = (s: Session, action: NightAction): Session => {
  const out = dispatch(s, { kind: 'nightAction', action });
  if (typeof out === 'string') throw new Error(out);
  return out;
};
const start = (roles: string[]): Session => newSession(gameOf(roles));
const callOf = (s: Session, id: string, seat: number) => {
  const call = currentCalls(s).find((c) => c.callId === id && [...c.acting, ...c.crossed].includes(seat));
  if (!call) throw new Error(`no ${id} call`);
  return call;
};
const REST = ['werewolf', 'seer', 'salvator', 'villager', 'villager', 'villager', 'villager'];

test.each<[string, NightAction]>([
  ['cupid', { kind: 'bind', seat: 0, a: 2, b: 4 }],
  ['dark_cupid', { kind: 'bind', seat: 0, a: 2, b: 4 }],
  ['robber', { kind: 'steal', seat: 0, target: 2 }],
  ['faceless_villager', { kind: 'takeFace', seat: 0, target: 2 }],
])('%s is still acting after using the power tonight', (roleId, action) => {
  const s = start([roleId, ...REST]);
  expect(actsTonight(s, callOf(s, roleId, 0), 0)).toBe(true);
  const after = run(s, action);
  expect(callOf(after, roleId, 0).acting).not.toContain(0);
  expect(actsTonight(after, callOf(after, roleId, 0), 0)).toBe(true);
});

test('a holder who was only shown crossed arms does not act', () => {
  const s = start(['priest', ...REST]);
  expect(actsTonight(s, callOf(s, 'priest', 0), 0)).toBe(false);
});
