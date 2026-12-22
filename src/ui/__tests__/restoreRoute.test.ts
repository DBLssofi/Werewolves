import { createGame, startDeal, confirmCard, type Deal } from '@/engine/deal';
import { DEFAULT_SETTINGS } from '@/engine/types';
import { classicRoles } from '@/packs/werewolves/classic';
import { getRole } from '@/packs/werewolves/roles';
import { dispatch, loadSession, newSession, saveSession, PACK_ID, type Command, type Session } from '@/packs/werewolves/session';
import { restoreRoute } from '../restoreRoute';

/** A page was reloaded: nothing is in memory any more, only the saved game (once it has been read). */
const reloaded = { savedRead: true, session: null, saved: null, deal: null };

function dealt(): Deal {
  let deal = startDeal(classicRoles(8), 1);
  for (let i = 0; i < 8; i++) {
    const next = confirmCard(deal, i, `P${i}`);
    if (typeof next === 'string') throw new Error(next);
    deal = next;
  }
  return deal;
}

const newGame = () => newSession(createGame(dealt(), DEFAULT_SETTINGS, PACK_ID, getRole));

function run(s: Session, c: Command): Session {
  const next = dispatch(s, c);
  if (typeof next === 'string') throw new Error(next);
  return next;
}

/** What comes back from the phone's storage. */
function stored(s: Session): Session {
  const loaded = loadSession(saveSession(s));
  if (typeof loaded === 'string') throw new Error(loaded);
  return loaded;
}

const beforeMayor = newGame();
const night = run(beforeMayor, { kind: 'setMayor', seat: 0, how: 'elected' });
const wolf = night.state.players.find((p) => p.team === 'werewolf')!.seat;
const victim = night.state.players.find((p) => p.roleId === 'villager')!.seat;
const dawn = run(run(night, { kind: 'nightAction', action: { kind: 'packVictim', seat: wolf, target: victim } as never }), { kind: 'resolveDawn' });
const day = run(dawn, { kind: 'startDay' });

describe('reloading a page that needs a game', () => {
  it('waits until the saved game has been read', () => {
    expect(restoreRoute('/game/night', { ...reloaded, savedRead: false })).toBeNull();
    expect(restoreRoute('/review', { ...reloaded, savedRead: false })).toBeNull();
  });

  it.each([
    ['mayor election', beforeMayor, '/game/mayor'],
    ['night', night, '/game/night'],
    ['dawn', dawn, '/game/dawn'],
    ['day', day, '/game/day'],
  ])('resumes the saved game on the right screen: %s', (_, game, to) => {
    const saved = stored(game);
    for (const page of ['mayor', 'instructions', 'night', 'dawn', 'day', 'over', 'seats']) {
      expect(restoreRoute(`/game/${page}`, { ...reloaded, saved })).toEqual({ resume: true, to });
    }
  });

  it('goes to the start screen when there is no saved game', () => {
    expect(restoreRoute('/game/night', reloaded)).toEqual({ resume: false, to: '/' });
  });

  it('goes to the start screen when the deal is lost, even with an older saved game', () => {
    for (const page of ['/deal', '/review']) {
      expect(restoreRoute(page, reloaded)).toEqual({ resume: false, to: '/' });
      expect(restoreRoute(page, { ...reloaded, saved: stored(night) })).toEqual({ resume: false, to: '/' });
    }
  });

  it('leaves everything else alone', () => {
    expect(restoreRoute('/game/seats', { ...reloaded, session: night })).toBeNull();
    expect(restoreRoute('/review', { ...reloaded, deal: dealt() })).toBeNull();
    for (const page of ['/', '/setup/players', '/rules', '/language']) {
      expect(restoreRoute(page, { ...reloaded, saved: stored(night) })).toBeNull();
    }
  });
});
