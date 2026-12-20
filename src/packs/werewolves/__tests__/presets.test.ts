import { validateSetup } from '@/engine/setup';
import en from '@/i18n/en.json';
import { deckWarnings } from '../deckCheck';
import { deckSize, PRESETS, sameDeck } from '../presets';
import { ROLES } from '../roles';

const lookup = (id: string) => ROLES.find((r) => r.id === id);
const texts = (en as { presets: { decks: Record<string, { name: string; pitch: string; about: string }> } }).presets.decks;

describe('ready-made decks', () => {
  test.each(PRESETS.map((p) => [p.id, p] as const))('%s passes the setup rules and needs no warning', (_id, p) => {
    expect(validateSetup(deckSize(p.roles), p.roles, lookup)).toEqual([]);
    expect(deckWarnings(p.roles)).toEqual([]);
    expect(texts[p.id]?.name).toBeTruthy();
    expect(texts[p.id]?.pitch).toBeTruthy();
    expect(texts[p.id]?.about).toBeTruthy();
  });

  test('ids are unique', () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
  });

  test('sameDeck ignores order and empty entries', () => {
    expect(sameDeck([{ roleId: 'seer', count: 1 }, { roleId: 'werewolf', count: 2 }], [{ roleId: 'werewolf', count: 2 }, { roleId: 'witch', count: 0 }, { roleId: 'seer', count: 1 }])).toBe(true);
    expect(sameDeck([{ roleId: 'werewolf', count: 2 }], [{ roleId: 'werewolf', count: 3 }])).toBe(false);
  });
});
