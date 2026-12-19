/**
 * Rules found different from the Role Compendium and Narrator Guide in the full check of 2026-12-19
 * (docs/role-compendium.md, docs/narrator-guide.md). One test per difference.
 */
import { NO_FACTS } from '@/engine/night';
import { hasKillingAbilityLeft } from '../memory';
import { planNight } from '../nightPlan';
import { startNightRecord } from '../nightActions';
import { dispatch, newSession } from '../session';
import { gameOf, withPlayer } from './fixtures';
import { playNight, refusal } from './helpers';

describe('Cat', () => {
  test('a Priest night skips her scratch, which waits a night', () => {
    const g = gameOf(['werewolf', 'werewolf', 'cat', 'priest', 'villager', 'villager', 'villager', 'villager']);
    const n1 = playNight(g, 1, [{ kind: 'packVictim', target: 2, infect: false }]);
    expect(n1.state.players[2]?.memory.scratchNight).toBe(2);
    const n2 = playNight(n1.state, 2, [{ kind: 'pray', seat: 3 }]);
    expect(n2.state.players[2]?.memory.scratchNight).toBe(3);
    const calls = planNight({ ...n2.state, phase: { kind: 'night', night: 3 } }, 3, NO_FACTS);
    expect(calls.find((c) => c.callId === 'cat')?.acting).toEqual([2]);
  });
});

describe('Little Girl', () => {
  const g = gameOf(['werewolf', 'werewolf', 'little_girl', 'priest', 'villager', 'villager', 'villager', 'villager']);
  const caught = { kind: 'littleGirlCaught', target: 2 } as const;

  test('jailed or blocked, she may not peek, so she cannot be caught', () => {
    expect(refusal(g, caught, 1, startNightRecord(1, { ...NO_FACTS, jailed: [2] }))).toBe('blocked');
    expect(refusal(g, caught, 1, startNightRecord(1, { ...NO_FACTS, devilBlocked: [2] }))).toBe('blocked');
    expect(refusal(g, caught, 1)).toBe('ok');
  });

  test('not on a night the wolves cannot kill (Priest night, after eating the Diseased)', () => {
    expect(refusal(g, caught, 2, startNightRecord(2, { ...NO_FACTS, prayed: true }))).toBe('notTonight');
    expect(refusal(g, caught, 2, startNightRecord(2, { ...NO_FACTS, wolvesSick: true }))).toBe('blocked');
  });
});

describe('Guest', () => {
  test('must visit when woken', () => {
    const s = newSession(gameOf(['werewolf', 'werewolf', 'guest', 'witch', 'villager', 'villager', 'villager', 'villager']));
    const chosen = dispatch(s, { kind: 'nightAction', action: { kind: 'packVictim', target: 7, infect: false } });
    if (typeof chosen === 'string') throw new Error(chosen);
    expect(dispatch(chosen, { kind: 'resolveDawn' })).toBe('mustAct');
    const visited = dispatch(chosen, { kind: 'nightAction', action: { kind: 'guestVisit', seat: 2, target: 5 } });
    if (typeof visited === 'string') throw new Error(visited);
    expect(typeof dispatch(visited, { kind: 'resolveDawn' })).toBe('object');
  });
});

describe('a permanent Devil Wolf block removes passive abilities too', () => {
  test('a Wise without abilities killed by the wolves takes no wolf powers', () => {
    const g = withPlayer(gameOf(['werewolf', 'dark_wolf', 'wise', 'villager', 'villager', 'villager', 'villager', 'villager']), 2, {
      abilitiesRemoved: true,
    });
    const r = playNight(g, 2, [{ kind: 'packVictim', target: 2, infect: false }]);
    expect(r.state.players[2]?.alive).toBe(false);
    expect(r.state.packState['wolfPowersLost']).toBeUndefined();
  });

  test('a Diseased without abilities eaten by the wolves does not make them sick', () => {
    const g = withPlayer(gameOf(['werewolf', 'werewolf', 'diseased', 'villager', 'villager', 'villager', 'villager', 'villager']), 2, {
      abilitiesRemoved: true,
    });
    const r = playNight(g, 2, [{ kind: 'packVictim', target: 2, infect: false }]);
    expect(r.state.packState['wolvesSickNight']).toBeUndefined();
  });

  test('a Bear without abilities is silent', () => {
    const g = withPlayer(gameOf(['werewolf', 'bear', 'werewolf', 'villager', 'villager', 'villager', 'villager', 'villager']), 1, {
      abilitiesRemoved: true,
    });
    const r = playNight(g, 2, [{ kind: 'packVictim', target: 5, infect: false }]);
    expect(r.announcements).toContainEqual({ kind: 'bear', growls: false });
  });
});

describe('killing abilities end with their window', () => {
  const day = (g: ReturnType<typeof gameOf>, d: number) => ({ ...g, phase: { kind: 'day' as const, day: d } });

  test('an unset Witcher trap is lost once Night 3 is over (Day 3)', () => {
    const g = gameOf(['werewolf', 'werewolf', 'witcher', 'villager', 'villager', 'villager', 'villager', 'villager']);
    expect(hasKillingAbilityLeft(day(g, 2).players[2]!, day(g, 2))).toBe(true);
    expect(hasKillingAbilityLeft(day(g, 3).players[2]!, day(g, 3))).toBe(false);
  });

  test('Triple Face’s unused poison vanishes after Night 2 (Day 2)', () => {
    const g = withPlayer(gameOf(['werewolf', 'werewolf', 'triple_face', 'villager', 'villager', 'villager', 'villager', 'villager']), 2, {
      memory: { shotUsed: true },
    });
    expect(hasKillingAbilityLeft(day(g, 1).players[2]!, day(g, 1))).toBe(true);
    expect(hasKillingAbilityLeft(day(g, 2).players[2]!, day(g, 2))).toBe(false);
  });
});

describe('Cat (confirmed by the user 2026-12-19)', () => {
  test('jail and blocks cannot stop her scratch: she is a special case', () => {
    const g = gameOf(['werewolf', 'werewolf', 'cat', 'warden', 'villager', 'villager', 'villager', 'villager']);
    const n1 = playNight(g, 1, [{ kind: 'packVictim', target: 2, infect: false }]);
    const night2 = { ...n1.state, phase: { kind: 'night' as const, night: 2 } };
    for (const facts of [{ jailed: [2] }, { devilBlocked: [2] }]) {
      const calls = planNight(night2, 2, { ...NO_FACTS, ...facts });
      expect(calls.find((c) => c.callId === 'cat')?.acting).toEqual([2]);
      expect(refusal(night2, { kind: 'catScratch', seat: 2, target: 0 }, 2, startNightRecord(2, { ...NO_FACTS, ...facts }))).toBe('ok');
    }
  });
});
