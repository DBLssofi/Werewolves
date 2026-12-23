/** Who speaks and votes when: the mayor picks the first speaker and the direction, and goes last (Rulebook, day). */
import { speakingOrder, voters } from '../day';
import { dispatch, loadSession, saveSession, undo } from '../session';
import { gameOf, kill } from './fixtures';
import { Table } from './table';

const roles = ['werewolf', 'villager', 'villager', 'villager', 'villager', 'seer'];
const g0 = { ...gameOf(roles), mayorSeat: 2, phase: { kind: 'day' as const, day: 1 } };

test('goes round the table from the first speaker, the mayor last', () => {
  expect(speakingOrder(g0, { first: 4, step: 1 })).toEqual([4, 5, 0, 1, 3, 2]);
  expect(speakingOrder(g0, { first: 4, step: -1 })).toEqual([4, 3, 1, 0, 5, 2]);
});
test('nothing chosen yet: by seat, the mayor still last', () => {
  expect(speakingOrder(g0, null)).toEqual([0, 1, 3, 4, 5, 2]);
  expect(speakingOrder({ ...g0, mayorSeat: null }, null)).toEqual([0, 1, 2, 3, 4, 5]);
});
test('skips the dead, also when the first speaker fell during the day', () => {
  expect(speakingOrder(kill(g0, 0), { first: 4, step: 1 })).toEqual([4, 5, 1, 3, 2]);
  expect(speakingOrder(kill(g0, 4), { first: 4, step: 1 })).toEqual([5, 0, 1, 3, 2]);
});
test('a paralysed player neither speaks nor votes', () => {
  const s = { ...g0, packState: { paralysedSeat: 4 } };
  expect(speakingOrder(s, { first: 5, step: 1 })).toEqual([5, 0, 1, 3, 2]);
});
test('everyone votes in the order they spoke; in a revote the tied players sit out', () => {
  expect(voters(g0, [], { first: 4, step: 1 })).toEqual([4, 5, 0, 1, 3, 2]);
  expect(voters(g0, [5, 2], { first: 4, step: 1 })).toEqual([4, 0, 1, 3]);
});

describe('in the game', () => {
  const day = () => {
    const g = new Table(roles);
    g.mayor(2);
    g.night({ pack: [{ form: 'packVictim', picks: [1] }] });
    return g.day();
  };
  test('is kept through a save and an undo, and only for its day', () => {
    const g = day();
    g.run({ kind: 'speakingOrder', first: 4, step: -1 });
    expect(g.s.speaking).toEqual({ first: 4, step: -1 });
    const loaded = loadSession(saveSession(g.s));
    expect(typeof loaded === 'string' ? loaded : loaded.speaking).toEqual({ first: 4, step: -1 });
    expect(undo(g.s).speaking ?? null).toBeNull();
    g.vote({}, 3).endDay();
    expect(g.s.speaking).toBeNull();
  });
  test('a game saved before this existed still loads', () => {
    const old = JSON.parse(saveSession(day().s));
    const strip = (o: Record<string, unknown>) => {
      delete o['speaking'];
      for (const v of Object.values(o)) if (v && typeof v === 'object' && !Array.isArray(v)) strip(v as Record<string, unknown>);
    };
    strip(old);
    expect(typeof loadSession(JSON.stringify(old))).toBe('object');
  });
  test('refuses the mayor, the dead and the night', () => {
    const g = day();
    expect(dispatch(g.s, { kind: 'speakingOrder', first: 2, step: 1 })).toBe('mayorSpeaksLast');
    expect(dispatch(g.s, { kind: 'speakingOrder', first: 1, step: 1 })).toBe('dead');
    expect(dispatch(new Table(roles).s, { kind: 'speakingOrder', first: 4, step: 1 })).toBe('wrongPhase');
  });
});
