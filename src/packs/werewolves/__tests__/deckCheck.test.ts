import { deckWarnings } from '../deckCheck';
import { Table } from './table';

const deck = (...ids: string[]) => [...new Set(ids)].map((roleId) => ({ roleId, count: ids.filter((x) => x === roleId).length }));

describe('Custom deck warnings (shown, never blocking)', () => {
  test('a deck without wolves is flagged, and that game really ends at the first dawn with a village win', () => {
    const roles = ['seer', 'witch', 'hunter', 'villager', 'villager', 'villager', 'mason', 'mason'];
    expect(deckWarnings(deck(...roles))).toEqual(['noWolves']);
    const t = new Table(roles).mayor(0);
    t.night({});
    expect(t.winner()).toEqual({ kind: 'team', team: 'village' });
  });

  test('the Minion alone is not a wolf; the Lonely Wolf keeps the game going', () => {
    expect(deckWarnings(deck('minion', 'seer', 'villager'))).toEqual(['noWolves']);
    expect(deckWarnings(deck('lonely_wolf', 'seer', 'villager'))).toEqual([]);
  });

  test('a deck of only wolves is flagged, and the wolves win at the first dawn', () => {
    const roles = ['werewolf', 'werewolf', 'werewolf', 'werewolf', 'werewolf', 'werewolf', 'alpha_wolf', 'dark_wolf'];
    expect(deckWarnings(deck(...roles))).toEqual(['onlyWolves']);
    const t = new Table(roles).mayor(0);
    t.night({});
    expect(t.winner()).toEqual({ kind: 'team', team: 'werewolf' });
  });

  test('a normal deck and an empty deck give no warning', () => {
    expect(deckWarnings(deck('werewolf', 'werewolf', 'seer', 'villager'))).toEqual([]);
    expect(deckWarnings([])).toEqual([]);
  });
});
