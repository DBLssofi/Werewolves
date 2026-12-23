import { createRng } from '@/engine/setup';
import { drawCandidates, drawOne, electionResult, electors, votingOrder } from '../election';
import { gameOf, kill } from './fixtures';

const table = () => gameOf(['werewolf', 'seer', 'witch', 'villager', 'villager', 'villager']);

describe('the mayor election (Rulebook §7)', () => {
  test('every living player is asked once, candidates too, in a random order', () => {
    const order = votingOrder(table(), createRng(7));
    expect([...order].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    expect(votingOrder(table(), createRng(8))).not.toEqual(order);
  });

  test('the dead and a paralysed player neither run nor vote', () => {
    const g = { ...kill(table(), 1), packState: { paralysedSeat: 3 } };
    expect(electors(g)).toEqual([0, 2, 4, 5]);
  });

  test('more than three volunteers: three different ones are drawn', () => {
    const drawn = drawCandidates([0, 1, 2, 3, 4], createRng(3));
    expect(new Set(drawn).size).toBe(3);
    expect(drawCandidates([4, 2], createRng(3)).sort()).toEqual([2, 4]);
  });

  test('most votes wins', () => {
    expect(electionResult([1, 2, 3], { 0: 1, 1: 1, 2: 2, 3: 3, 4: 1 }, false)).toEqual({ kind: 'elected', seat: 1 });
  });

  test('a tie is voted again between the tied candidates only', () => {
    expect(electionResult([1, 2, 3], { 0: 1, 1: 1, 2: 2, 3: 3, 4: 2 }, false)).toEqual({ kind: 'revote', tied: [1, 2] });
  });

  test('still tied: one of them is drawn', () => {
    expect(electionResult([1, 2], { 0: 1, 1: 2 }, true)).toEqual({ kind: 'draw', tied: [1, 2] });
    expect([1, 2]).toContain(drawOne([1, 2], createRng(5)));
  });
});
