/** DBLS's speech bubbles and remarks, in every language: every role, known faces, short texts. */
import { ROLES } from '@/packs/werewolves/roles';
import { isDblsFace } from '@/ui/dblsPictures';
import i18n, { LANGUAGES } from '..';
import arRoles from '../ar.json';
import ar from '../dbls/ar.json';
import dz from '../dbls/dz.json';
import en from '../dbls/en.json';
import fr from '../dbls/fr.json';
import dzRoles from '../dz.json';
import frRoles from '../fr.json';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

type Bubbles = Record<string, { face: string; text: string }[]>;
type Texts = Record<string, string>;
interface Dbls {
  ui: Texts;
  says: Texts;
  comments: Texts;
  story: Texts;
  roles: Bubbles;
}

/** `most`: the longest bubble, in words. French needs more words, and its ? and ! count as one. */
const FILES: { language: string; dbls: Dbls; most: number; win: RegExp; never: RegExp }[] = [
  { language: 'en', dbls: en, most: 22, win: /\bwin\b/, never: /^One big rule: never say/ },
  { language: 'fr', dbls: fr, most: 28, win: /\bgagn/, never: /^Une règle d’or\s: ne dis jamais/ },
  { language: 'ar', dbls: ar, most: 22, win: /فوز|فزت/, never: /^قاعدة ذهبية: لا تق(ل|ولي) / },
  { language: 'ar-DZ', dbls: dz, most: 22, win: /ربح/, never: /^حاجة وحدة مهمة: ما تقول(ش|يش) / },
];

const texts = (d: Dbls) => [...Object.values(d.ui), ...Object.values(d.says), ...Object.values(d.comments), ...Object.values(d.story), ...Object.values(d.roles).flatMap((list) => list.map((b) => b.text))];
const placeholders = (text = '') => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

test('DBLS speaks every language on offer', () => {
  expect(FILES.map((f) => f.language).sort()).toEqual([...LANGUAGES].sort());
  expect(LANGUAGES.filter((l) => !i18n.hasResourceBundle(l, 'dbls'))).toEqual([]);
});

describe.each(FILES)('DBLS in $language', ({ dbls, most, win, never }) => {
  const roles = Object.entries(dbls.roles);

  test('explains every role, and only roles that exist', () => {
    expect(roles.map(([id]) => id).sort()).toEqual(ROLES.map((r) => r.id).sort());
  });

  test('every bubble has a known face and is short enough to read at a glance', () => {
    const wrong = roles.flatMap(([id, list]) => list.filter((b) => !isDblsFace(b.face) || b.text.trim() === '' || b.text.split(/\s+/).length > most).map((b) => `${id}: ${b.text}`));
    expect(wrong).toEqual([]);
    expect([...Object.values(dbls.says), ...Object.values(dbls.story)].filter((text) => text.split(/\s+/).length > most)).toEqual([]);
  });

  test('every role hears how to win, and never to say the role out loud', () => {
    expect(roles.filter(([, list]) => !list.some((b) => win.test(b.text))).map(([id]) => id)).toEqual([]);
    expect(roles.filter(([, list]) => !never.test(list[list.length - 1]?.text ?? '')).map(([id]) => id)).toEqual([]);
  });

  test('has the same bubbles, faces, remarks and {{names}} as in English', () => {
    const faces = (d: Dbls) => Object.fromEntries(Object.entries(d.roles).map(([id, list]) => [id, list.map((b) => b.face)]));
    expect(faces(dbls)).toEqual(faces(en));
    for (const part of ['ui', 'says', 'comments', 'story'] as const) {
      const source: Texts = en[part];
      expect(Object.keys(dbls[part]).sort()).toEqual(Object.keys(source).sort());
      expect(Object.keys(source).filter((id) => !dbls[part][id]?.trim() || String(placeholders(dbls[part][id])) !== String(placeholders(source[id])))).toEqual([]);
    }
  });
});

test('he calls each role by the name on its card', () => {
  const missing = (d: Dbls, names: Record<string, { name: string }>) =>
    Object.entries(d.roles).filter(([id, list]) => !list.some((b) => b.text.toLowerCase().includes((names[id]?.name ?? '?').replace(/^ال/, '').toLowerCase()))).map(([id]) => id);
  expect(missing(fr, frRoles.roles)).toEqual([]);
  expect(missing(ar, arRoles.roles)).toEqual([]);
  expect(missing(dz, dzRoles.roles)).toEqual([]);
});

test('French: ? ! : ; never start a new line, curly apostrophes, no "de" or "que" before a name', () => {
  expect(texts(fr).filter((text) => / [?!:;]|'|\b(de|que|le|la) \{\{/i.test(text))).toEqual([]);
});

test('Arabic punctuation', () => {
  expect([...texts(ar), ...texts(dz)].filter((text) => /[?;,]/.test(text))).toEqual([]);
});
