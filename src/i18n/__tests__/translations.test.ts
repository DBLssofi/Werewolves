/** Every translation file against en.json: no unknown texts, no lost {{placeholders}}, and French typography. */
import ar from '../ar.json';
import en from '../en.json';
import { initial } from '../direction';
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

describe('French', () => {
  test('has only texts that exist in English, with the same placeholders', () => {
    const wrong = [...french].filter(([path, text]) => {
      const original = source.get(path);
      return original === undefined || text.trim() === '' || String(placeholders(original)) !== String(placeholders(text));
    });
    expect(wrong).toEqual([]);
  });

  test('is complete: every English text has a French one', () => {
    expect([...source.keys()].filter((path) => !french.has(path))).toEqual([]);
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

describe('Arabic', () => {
  const arabic = leaves(ar);
  /** Sections translated so far: nothing may be missing in them. Add a section here when it is done. */
  const done = ['app', 'common', 'card', 'language', 'instructions', 'night', 'forms', 'calls', 'dawn', 'day', 'seats', 'parrotWords'];
  /** Arabic counts in six ways (none, one, two, few, many, other); "one vote" and "two votes" need no number. */
  const plural = /_(zero|one|two|few|many|other)$/;

  test('has only texts that exist in English, with the same placeholders', () => {
    const wrong = [...arabic].filter(([path, text]) => {
      const original = source.get(path.replace(plural, '_other')) ?? source.get(path);
      if (original === undefined || text.trim() === '') return true;
      if (/_(zero|one|two)$/.test(path)) return false;
      return String(placeholders(original)) !== String(placeholders(text));
    });
    expect(wrong).toEqual([]);
  });

  test('finished sections are complete, and every role has its name, quote and night lines', () => {
    const needed = [...source.keys()].filter((p) => done.includes(p.split('.')[0] as string) || /^roles\.\w+\.(name|quote|script|sleep)$/.test(p));
    expect(needed.filter((p) => !arabic.has(p))).toEqual([]);
  });

  test('every counted text has all six forms', () => {
    const counted = new Set([...arabic.keys()].filter((p) => plural.test(p)).map((p) => p.replace(plural, '')));
    for (const p of counted) for (const form of ['zero', 'one', 'two', 'few', 'many', 'other']) expect(arabic.has(`${p}_${form}`)).toBe(true);
  });

  test('role names are all different, and their seal letter is not the article', () => {
    const names = Object.values(ar.roles).map((r) => r.name);
    expect(new Set(names).size).toBe(names.length);
    expect(initial('القطة')).toBe('ق');
    expect(initial('كيوبيد')).toBe('ك');
    expect(initial('Seer')).toBe('S');
  });

  test('uses Arabic punctuation', () => {
    expect([...arabic].filter(([, text]) => /[?;,]/.test(text))).toEqual([]);
  });
});
