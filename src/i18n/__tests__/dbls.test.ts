/** DBLS's speech bubbles: every role, known faces, short texts. */
import { ROLES } from '@/packs/werewolves/roles';
import { isDblsFace } from '@/ui/dblsPictures';
import dbls from '../dbls/en.json';

const roles = Object.entries(dbls.roles);

test('DBLS explains every role, and only roles that exist', () => {
  expect(roles.map(([id]) => id).sort()).toEqual(ROLES.map((r) => r.id).sort());
});

test('every bubble has a known face and is short enough to read at a glance', () => {
  const wrong = roles.flatMap(([id, list]) => list.filter((b) => !isDblsFace(b.face) || b.text.trim() === '' || b.text.split(/\s+/).length > 22).map((b) => `${id}: ${b.text}`));
  expect(wrong).toEqual([]);
});

test('every role hears how to win, and never to say the role out loud', () => {
  expect(roles.filter(([, list]) => !list.some((b) => /\bwin\b/.test(b.text))).map(([id]) => id)).toEqual([]);
  expect(roles.filter(([, list]) => !/^One big rule: never say/.test(list[list.length - 1]?.text ?? '')).map(([id]) => id)).toEqual([]);
});
