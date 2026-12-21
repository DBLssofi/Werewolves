/** Decided by the user, 2026-12-21: the plague passes on by contact, and the Witch can't poison the player she is shown. */
import { NO_FACTS } from '@/engine/night';
import type { GameState } from '@/engine/state';
import { targetChoices } from '../callForms';
import { startNightRecord } from '../nightActions';
import { gameOf, withPlayer } from './fixtures';
import { act, playNight, refusal } from './helpers';

const CORE = ['werewolf', 'werewolf', 'seer', 'witch', 'villager', 'villager', 'villager', 'villager'];
const TABLE = ['werewolf', 'werewolf', 'witch', 'guest', 'rat', 'doctor', 'villager', 'villager', 'villager'];
const night = (n: number, g = gameOf(TABLE)) => ({ ...g, phase: { kind: 'night' as const, night: n } });
const attack = { kind: 'packVictim' as const, target: 6, infect: false };
const plague = (seat: number, s: GameState) => s.players[seat]?.plagueNight;

describe('the plague passes on by contact', () => {
  test('a Witch with the plague infects the player she heals, who dies three nights later', () => {
    const g = withPlayer(night(2), 2, { plagueNight: 1 });
    const n = act(g, startNightRecord(2, NO_FACTS), [attack, { kind: 'heal', seat: 2, target: 6 }]);
    expect(plague(6, n.state)).toBe(2);
    expect(n.results[1]?.spread).toBe(6);
    const due = playNight(withPlayer(g, 6, { plagueNight: 2 }), 5, []);
    expect(due.deaths).toContainEqual(expect.objectContaining({ seat: 6, cause: 'plague' }));
  });

  test('a healthy Witch infects nobody, and her poison never carries the plague', () => {
    const healthy = act(night(2), startNightRecord(2, NO_FACTS), [attack, { kind: 'heal', seat: 2, target: 6 }]);
    expect(plague(6, healthy.state)).toBeNull();
    expect(healthy.results[1]?.spread).toBeUndefined();
    const sick = withPlayer(night(2), 2, { plagueNight: 1 });
    const poison = act(sick, startNightRecord(2, NO_FACTS), [{ kind: 'poison', seat: 2, target: 7 }]);
    expect(plague(7, poison.state)).toBeNull();
  });

  test('a Guest with the plague infects the host', () => {
    const g = withPlayer(night(2), 3, { plagueNight: 1 });
    const n = act(g, startNightRecord(2, NO_FACTS), [{ kind: 'guestVisit', seat: 3, target: 7 }]);
    expect(plague(7, n.state)).toBe(2);
    expect(n.results[0]?.spread).toBe(7);
  });

  test('a healthy Guest catches it from a sick host', () => {
    const g = withPlayer(night(3), 7, { plagueNight: 1 });
    const n = act(g, startNightRecord(3, NO_FACTS), [{ kind: 'guestVisit', seat: 3, target: 7 }]);
    expect(plague(3, n.state)).toBe(3);
    expect(plague(7, n.state)).toBe(1);
    expect(n.results[0]?.spread).toBe(3);
    const healthy = act(night(2), startNightRecord(2, NO_FACTS), [{ kind: 'guestVisit', seat: 3, target: 7 }]);
    expect(plague(3, healthy.state)).toBeNull();
    expect(plague(7, healthy.state)).toBeNull();
  });

  test('a sick Salvator infects the player he blesses; blessing a sick player does nothing to him', () => {
    const table = night(2, gameOf([...TABLE, 'salvator']));
    const s = TABLE.length;
    const sick = act(withPlayer(table, s, { plagueNight: 1 }), startNightRecord(2, NO_FACTS), [{ kind: 'protect', seat: s, target: 7 }]);
    expect(plague(7, sick.state)).toBe(2);
    expect(sick.results[0]?.spread).toBe(7);
    const self = act(withPlayer(table, s, { plagueNight: 1 }), startNightRecord(2, NO_FACTS), [{ kind: 'protect', seat: s, target: s }]);
    expect(plague(s, self.state)).toBe(1);
    const healthy = act(withPlayer(table, 7, { plagueNight: 1 }), startNightRecord(2, NO_FACTS), [{ kind: 'protect', seat: s, target: 7 }]);
    expect(plague(s, healthy.state)).toBeNull();
  });

  test('someone who already has it keeps their own date, and the Rat never catches it', () => {
    const g = withPlayer(withPlayer(night(3), 3, { plagueNight: 1 }), 7, { plagueNight: 2 });
    const twice = act(g, startNightRecord(3, NO_FACTS), [{ kind: 'guestVisit', seat: 3, target: 7 }]);
    expect(plague(7, twice.state)).toBe(2);
    expect(twice.results[0]?.spread).toBeUndefined();
    const rat = act(g, startNightRecord(3, NO_FACTS), [{ kind: 'guestVisit', seat: 3, target: 4 }]);
    expect(plague(4, rat.state)).toBeNull();
  });

  test('the Doctor can cure it the same night', () => {
    const g = withPlayer(night(2), 3, { plagueNight: 1 });
    const n = act(g, startNightRecord(2, NO_FACTS), [
      { kind: 'guestVisit', seat: 3, target: 7 },
      { kind: 'examine', seat: 5, target: 7 },
    ]);
    expect(n.results[1]?.answer).toBe('thumbUp');
    expect(plague(7, n.state)).toBeNull();
  });
});

describe('the Witch and the player she is shown', () => {
  const shown = (g: GameState = night(2)) => act(g, startNightRecord(2, NO_FACTS), [attack]);

  test('she can heal that player but not poison them, even with no heal left', () => {
    const { state, record } = shown();
    expect(refusal(state, { kind: 'poison', seat: 2, target: 6 }, 2, record)).toBe('shownToWitch');
    expect(refusal(state, { kind: 'heal', seat: 2, target: 6 }, 2, record)).toBe('ok');
    expect(refusal(withPlayer(state, 2, { memory: { healUsed: true } }), { kind: 'poison', seat: 2, target: 6 }, 2, record)).toBe('shownToWitch');
  });

  test('the poison list leaves that player out', () => {
    const { state, record } = shown();
    const seats = targetChoices(state, record, { id: 'poison', input: 'one' }, 2).seats;
    expect(seats).not.toContain(6);
    expect(seats).toContain(7);
  });

  test('when she is shown nobody, she may poison anyone, so the refusal never gives a secret away', () => {
    const { state } = shown();
    const jailed = act(state, startNightRecord(2, { ...NO_FACTS, jailed: [6] }), [attack]);
    expect(refusal(jailed.state, { kind: 'poison', seat: 2, target: 6 }, 2, jailed.record)).toBe('ok');
  });

  test('the same goes for Triple Face on Night 2', () => {
    const g = night(2, gameOf([...CORE, 'triple_face']));
    const victim = g.players.find((p) => p.roleId === 'villager')!.seat;
    const n = act(g, startNightRecord(2, NO_FACTS), [{ ...attack, target: victim }]);
    expect(refusal(n.state, { kind: 'poison', seat: CORE.length, target: victim }, 2, n.record)).toBe('shownToWitch');
  });
});
