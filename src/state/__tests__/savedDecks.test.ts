jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
import { addDeck, parseDecks, removeDeck } from '../savedDecks';

const ww = [{ roleId: 'werewolf', count: 2 }];

describe('saved decks', () => {
  test('a damaged or empty store gives an empty list', () => {
    expect(parseDecks(null)).toEqual([]);
    expect(parseDecks('not json')).toEqual([]);
    expect(parseDecks('{"a":1}')).toEqual([]);
    expect(parseDecks('[{"name":"x","roles":[{"roleId":"seer","count":"1"}]},{"name":"ok","roles":[]}]')).toEqual([{ name: 'ok', roles: [] }]);
  });

  test('saving puts the newest first, trims the name and replaces one with the same name', () => {
    let list = addDeck([], '  Friday  ', ww);
    list = addDeck(list, 'Big night', [{ roleId: 'seer', count: 1 }, { roleId: 'witch', count: 0 }]);
    expect(list.map((d) => d.name)).toEqual(['Big night', 'Friday']);
    expect(list[0]?.roles).toEqual([{ roleId: 'seer', count: 1 }]);
    list = addDeck(list, 'friday', [{ roleId: 'werewolf', count: 3 }]);
    expect(list.map((d) => d.name)).toEqual(['friday', 'Big night']);
    expect(parseDecks(JSON.stringify(list))).toEqual(list);
  });

  test('a blank name saves nothing; delete removes by name', () => {
    expect(addDeck([], '   ', ww)).toEqual([]);
    expect(removeDeck(addDeck([], 'A', ww), 'A')).toEqual([]);
  });
});
