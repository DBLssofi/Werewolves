/** Every translation file against en.json: no unknown texts, no lost {{placeholders}}, and French typography. */
import en from '../en.json';
import fr from '../fr.json';

type Leaves = Map<string, string>;

function leaves(node: unknown, path = '', out: Leaves = new Map()): Leaves {
  if (typeof node === 'string') out.set(path, node);
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) leaves(v, path ? `${path}.${k}` : k, out);
  return out;
}

const placeholders = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();
const source = leaves(en);
const french = leaves(fr);

/** Sections translated so far: nothing may be missing in them. Add a section here when it is done. */
const DONE_FR = ['app', 'common', 'card', 'instructions', 'night', 'forms', 'calls', 'dawn', 'day', 'seats', 'parrotWords'];

describe('French', () => {
  test('has only texts that exist in English, with the same placeholders', () => {
    const wrong = [...french].filter(([path, text]) => {
      const original = source.get(path);
      return original === undefined || text.trim() === '' || String(placeholders(original)) !== String(placeholders(text));
    });
    expect(wrong).toEqual([]);
  });

  test('finished sections are complete, and every role has its name, quote and night lines', () => {
    const needed = [...source.keys()].filter((p) => DONE_FR.includes(p.split('.')[0] as string) || /^roles\.\w+\.(name|quote|script|sleep)$/.test(p));
    expect(needed.filter((p) => !french.has(p))).toEqual([]);
  });

  test('role names are all different', () => {
    const names = Object.values(fr.roles).map((r) => r.name);
    expect(new Set(names).size).toBe(names.length);
  });

  test('? ! : ; never start a new line, and apostrophes are curly', () => {
    expect([...french].filter(([, text]) => / [?!:;]|'/.test(text))).toEqual([]);
  });

  test('a player name never follows "de" or "que", which would break before a vowel (de Adam)', () => {
    expect([...french].filter(([, text]) => /\b(de|que|le|la) \{\{(name|names|saved)\}\}/i.test(text))).toEqual([]);
  });
});
