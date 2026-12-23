/** DBLS's remarks for the narrator: the right one for each choice, and nothing the rules contradict. */
import { toAction, type FormId } from '../callForms';
import { COMMENTS, dawnComment, dayComment, nightComment } from '../comments';
import { dispatch, newSession, type Session } from '../session';
import dbls from '@/i18n/dbls/en.json';
import { gameOf, kill, withPlayer } from './fixtures';
import { a, Table } from './table';

const start = (...roles: string[]) => newSession(gameOf(roles));
const act = (s: Session, form: FormId, seat: number, ...picks: number[]): Session => {
  const out = dispatch(s, { kind: 'nightAction', action: toAction(form, seat, picks) });
  if (typeof out === 'string') throw new Error(out);
  return out;
};
const said = (s: Session) => nightComment(s)?.id ?? null;

describe('Lovers', () => {
  const s = start('cupid', 'werewolf', 'werewolf', 'villager', 'seer', 'angel', 'rat');
  const pair = (x: number, y: number) => nightComment(act(s, 'bind', 0, x, y));
  test('a wolf and a villager are a new team', () => expect(pair(1, 3)).toMatchObject({ id: 'loversCross', actor: 1, target: 3 }));
  test('two wolves, two villagers', () => {
    expect(pair(1, 2)?.id).toBe('loversWolves');
    expect(pair(3, 4)?.id).toBe('loversSame');
  });
  test('two neutral players: no remark about their team', () => expect(pair(5, 6)).toBeNull());
});

describe('checks and visits', () => {
  const s = start('seer', 'werewolf', 'sneaky_wolf', 'lycan', 'villager', 'guest', 'warden');
  test('the Seer finds, misses or misjudges', () => {
    expect(said(act(s, 'seerCheck', 0, 1))).toBe('seerFound');
    expect(said(act(s, 'seerCheck', 0, 2))).toBe('seerFooled');
    expect(said(act(s, 'seerCheck', 0, 3))).toBe('seerLycan');
    expect(said(act(s, 'seerCheck', 0, 4))).toBeNull();
  });
  test('the Guest at a wolf, the Seer in jail', () => {
    expect(said(act(s, 'guestVisit', 5, 1))).toBe('visitWolf');
    expect(said(act(s, 'guestVisit', 5, 4))).toBeNull();
    expect(said(act(s, 'jail', 6, 0))).toBe('jailSeer');
  });
});

describe('the Lady', () => {
  const s = start('lady', 'werewolf', 'villager');
  test('a wolf husband', () => expect(said(act(s, 'marry', 0, 1))).toBe('marryWolf'));
  test('an infected husband does not make her a wolf', () => {
    const infected = { ...s, state: withPlayer(s.state, 2, { infected: true, team: 'werewolf' }) };
    expect(said(act(infected, 'marry', 0, 2))).toBeNull();
  });
});

test('strikes: a wolf, a friend, and silence when a wolf holds the sword', () => {
  const s = start('hero', 'werewolf', 'villager', 'angel');
  expect(said(act(s, 'heroStrike', 0, 1))).toBe('strikeWolf');
  expect(said(act(s, 'heroStrike', 0, 2))).toBe('strikeFriend');
  expect(said(act(s, 'heroStrike', 0, 3))).toBeNull();
  const armed = { ...s, state: withPlayer(s.state, 1, { memory: { swords: 1 } }) };
  expect(said(act(armed, 'swordStrike', 1, 2))).toBeNull();
});

test('the Sect Leader: a warning when one player is left', () => {
  const s = start('sect_leader', 'werewolf', 'villager', 'villager');
  expect(said(act(s, 'recruit', 0, 1))).toBeNull();
  const close = { ...s, state: withPlayer(s.state, 1, { cult: true }) };
  expect(said(act(close, 'recruit', 0, 2))).toBe('cultClose');
});

describe('dawn', () => {
  test('attacked, but nobody died', () => {
    const g = new Table(['werewolf', 'salvator', 'villager', 'villager', 'villager']);
    g.night({ salvator: [a('protect', 2)], pack: [a('packVictim', 2)] });
    expect(dawnComment(g.s)?.id).toBe('dawnNobody');
  });
  test('one villager away from a wolf win, but not while cross-team Lovers live', () => {
    const roles = ['werewolf', 'villager', 'villager', 'villager'];
    const g = new Table(roles);
    g.night({ pack: [a('packVictim', 1)] });
    expect(dawnComment(g.s)).toMatchObject({ id: 'wolvesClose' });
    const lovers = { ...g.s, state: withPlayer(g.s.state, 2, { team: 'lovers' }) };
    expect(dawnComment(lovers)).toBeNull();
    // Someone else falls after the dawn: the count is taken again.
    expect(dawnComment({ ...g.s, state: kill(g.s.state, 2) })).toBeNull();
  });
});

test('every remark has its text, and names only players it knows', () => {
  expect(Object.keys(dbls.comments).sort()).toEqual(Object.keys(COMMENTS).sort());
  const names = Object.values(dbls.comments).flatMap((text) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]));
  expect(new Set(names)).toEqual(new Set(['actor', 'target']));
});

describe('the village executes one of its own', () => {
  const vote = (target: number, settings = {}) => {
    const g = new Table(['werewolf', 'seer', 'villager', 'villager', 'villager', 'villager', 'villager'], settings);
    g.night({ pack: [a('packVictim', 6)] });
    g.day().vote({}, target);
    return dayComment(g.s)?.id ?? null;
  };
  test('a village power: straight into a wall', () => expect(vote(1)).toBe('villageWall'));
  test('silent for a wolf, a plain villager, or hidden cards', () => {
    expect(vote(0)).toBeNull();
    expect(vote(2)).toBeNull();
    expect(vote(1, { reveal: 'anonymous' })).toBeNull();
  });
});
