/**
 * The infected player is told during the wolves' call and sees them at once (user, 2026-12-23). The Troublemaker has
 * already swapped by then, so the narrator learns who really is infected.
 */
import { infectedTonight } from '../nightActions';
import { gameOf } from './fixtures';
import { a, Table } from './table';

const roles = ['alpha_wolf', 'werewolf', 'salvator', 'knight', 'troublemaker', 'wise', 'cursed', 'cat', 'prince', 'villager', 'villager', 'villager'];
const infect = (target: number, plan = {}) => {
  const g = new Table(roles);
  const n = g.night({ pack: [a('packInfect', target)], ...plan });
  return { g, told: n.results['pack']![0]!.told, infected: g.s.state.players.filter((p) => p.infected).map((p) => p.seat) };
};

test('the narrator is told who to wake', () => {
  expect(infect(9)).toMatchObject({ told: 9, infected: [9] });
});

test('a stopped or absorbed infection wakes nobody', () => {
  expect(infect(9, { salvator: [a('protect', 9)] })).toMatchObject({ told: null, infected: [] });
  for (const seat of [5, 6, 7, 8]) expect(infect(seat)).toMatchObject({ told: null, infected: [] });
});

test('the Knight is woken in place of the player he guards', () => {
  expect(infect(9, { knight: [a('guard', 9)] })).toMatchObject({ told: 3, infected: [3] });
});

test('after a swap, the player really infected is told', () => {
  expect(infect(9, { troublemaker: [a('swap', 9, 10)] })).toMatchObject({ told: 10, infected: [10] });
  expect(infect(9, { troublemaker: [a('swap', 9, 0)] })).toMatchObject({ told: null, infected: [] });
});

test('a kill still moves, and tells nobody', () => {
  const g = new Table(roles);
  const n = g.night({ pack: [a('packVictim', 9)], troublemaker: [a('swap', 9, 10)] });
  expect(n.deaths).toEqual([10]);
  expect(n.results['pack']![0]).not.toHaveProperty('told');
});

test('the sign of infection: from the same night on, and not for a plain kill', () => {
  const g = new Table(roles);
  const record = { ...g.s.night!, pack: { target: 9, infect: true, by: 0 } };
  expect(infectedTonight(gameOf(roles), record)).toBe(9);
  expect(infectedTonight(gameOf(roles), { ...record, pack: { target: 9, infect: false } })).toBeNull();
});
