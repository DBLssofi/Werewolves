/** Every translation file against en.json: no unknown texts, no lost {{placeholders}}, and French typography. */
import ar from '../ar.json';
import dz from '../dz.json';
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

  test('is complete: every English text has an Arabic one', () => {
    expect([...source.keys()].filter((path) => !arabic.has(path))).toEqual([]);
  });

  test('every counted text has all six forms', () => {
    const counted = new Set([...arabic.keys()].filter((p) => plural.test(p)).map((p) => p.replace(plural, '')));
    for (const p of counted) for (const form of ['zero', 'one', 'two', 'few', 'many', 'other']) expect(arabic.has(`${p}_${form}`)).toBe(true);
  });

  test('role names are all different, and their seal letter is not the article', () => {
    const names = Object.values(ar.roles).map((r) => r.name);
    expect(new Set(names).size).toBe(names.length);
    expect(initial('القطة')).toBe('ق');
    expect(initial('ملاك الحب')).toBe('م');
    expect(initial('Seer')).toBe('S');
  });

  test('uses Arabic punctuation', () => {
    expect([...arabic].filter(([, text]) => /[?;,]/.test(text))).toEqual([]);
  });
});

/** Algerian is written in parts: until it is complete, what is missing falls back to Arabic. */
describe('Algerian', () => {
  const algerian = leaves(dz);
  const known = new Set([...source.keys(), ...leaves(ar).keys()]);

  test('has only known texts, with the same placeholders', () => {
    const wrong = [...algerian].filter(([path, text]) => {
      if (!known.has(path) || text.trim() === '') return true;
      if (/_(zero|one|two)$/.test(path)) return false;
      const original = source.get(path) ?? source.get(path.replace(/_(few|many)$/, '_other')) ?? '';
      return String(placeholders(original)) !== String(placeholders(text));
    });
    expect(wrong).toEqual([]);
  });

  test('has every text', () => {
    const missing = [...source.keys()].filter((path) => !algerian.has(path));
    expect(missing).toEqual([]);
  });

  test('has a different name for each role, and a night line wherever English has one', () => {
    const names = Object.values(dz.roles).map((r) => r.name);
    expect(names.length).toBe(Object.keys(en.roles).length);
    expect(new Set(names).size).toBe(names.length);
    expect([...source.keys()].filter((path) => /^roles\..*\.(script|sleep)$/.test(path) && !algerian.has(path))).toEqual([]);
  });

  test('uses Arabic punctuation, and never a number right after a name (it would jump to the wrong side)', () => {
    expect([...algerian].filter(([, text]) => /[?;,]|\}\}[^\u0621-\u06ff]*\d/.test(text))).toEqual([]);
  });
});

test('night lines hold only words to say: what the narrator does is in "Your move", never in brackets', () => {
  const all = [source, french, leaves(ar), leaves(dz)].flatMap((texts) => [...texts]);
  expect(all.filter(([path, text]) => /\.(script\w*|sleep)$/.test(path) && /[[\]]/.test(text))).toEqual([]);
});
