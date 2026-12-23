import { momentOf } from '../session';
import { MOST_TWISTS, storyOf } from '../story';
import { a, Table } from './table';

//              0           1           2               3        4         5       6      7           8           9
const roles = ['werewolf', 'werewolf', 'troublemaker', 'witch', 'doctor', 'rat', 'seer', 'villager', 'villager', 'villager'];
const pack = (seat: number) => [a('packVictim', seat)];

test('a swap that sends the wolves to one of their own', () => {
  const g = new Table(roles);
  g.night({ troublemaker: [a('swap', 7, 1)], pack: pack(7) });
  expect(storyOf(g.s)).toEqual([{ id: 'swapWolf', at: { night: 1 }, actor: 2, target: 1, other: 7 }]);
});

test('a swap that sends them to someone else, and one that changes nothing', () => {
  const g = new Table(roles);
  g.night({ troublemaker: [a('swap', 7, 8)], pack: pack(7) });
  expect(storyOf(g.s)).toEqual([{ id: 'swapKill', at: { night: 1 }, actor: 2, target: 8, other: 7 }]);
  const h = new Table(roles);
  h.night({ troublemaker: [a('swap', 7, 8)], pack: pack(9) });
  expect(storyOf(h.s)).toEqual([]);
});

test('a healed victim did not die: the heal is told, not the swap', () => {
  const g = new Table(roles);
  g.night({ troublemaker: [a('swap', 7, 8)], pack: pack(7), witch: [a('heal', 8)] });
  expect(storyOf(g.s).map((t) => [t.id, t.actor, t.target])).toEqual([['healed', 3, 8]]);
});

test('poison: a wolf or one of the village, wherever it landed', () => {
  const wolf = new Table(roles);
  wolf.night({ pack: pack(7), witch: [a('poison', 0)] });
  expect(storyOf(wolf.s).map((t) => [t.id, t.target])).toEqual([['poisonWolf', 0]]);
  const moved = new Table(roles);
  moved.night({ troublemaker: [a('swap', 0, 8)], pack: pack(7), witch: [a('poison', 0)] });
  expect(storyOf(moved.s).map((t) => [t.id, t.target])).toEqual([['poisonFriend', 8]]);
});

test('a plague cured, an infection, and the Seer voted out', () => {
  const g = new Table(['alpha_wolf', ...roles.slice(1)]);
  g.night({ pack: [a('packInfect', 7)], rat: [a('plague', 9)], doctor: [a('examine', 9)] });
  g.day().vote({}, 6);
  expect(storyOf(g.s).map((t) => [t.id, t.target])).toEqual([['infected', 7], ['cured', 9], ['seerOut', 6]]);
  // Only the best are kept, still in the order they happened.
  expect(storyOf(g.s, 2).map((t) => t.id)).toEqual(['infected', 'seerOut']);
  expect(MOST_TWISTS).toBeLessThanOrEqual(6);
});

test('a finished game still knows the night or day it ended on, so its last news can be read', () => {
  const dawn = new Table(['werewolf', 'villager', 'villager']);
  dawn.night({ pack: pack(1) });
  expect(dawn.winner()).toEqual({ kind: 'team', team: 'werewolf' });
  expect(momentOf(dawn.s)).toEqual({ night: 1 });
  const day = new Table(['werewolf', 'villager', 'villager', 'villager', 'villager']);
  day.night({ pack: pack(1) });
  expect(momentOf(day.s)).toEqual({ night: 1 });
  day.day().vote({}, 0);
  expect(day.winner()).toEqual({ kind: 'team', team: 'village' });
  expect(momentOf(day.s)).toEqual({ day: 1 });
});
