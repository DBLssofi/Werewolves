import { NO_FACTS } from '@/engine/night';
import { callSpec, targetChoices, toAction, type CallForm } from '../callForms';
import { applyNightAction, startNightRecord } from '../nightActions';
import { NIGHT_ORDER } from '../nightPlan';
import { gameOf, withPlayer } from './fixtures';
import { act } from './helpers';

describe('call forms', () => {
  test('every call in the night order has a form or something to show', () => {
    for (const { callIds } of NIGHT_ORDER) {
      for (const id of callIds) {
        const spec = callSpec(id);
        expect(spec.forms.length + (spec.info ? 1 : 0)).toBeGreaterThan(0);
      }
    }
  });

  test('forms turn into actions the engine accepts', () => {
    const g = gameOf(['werewolf', 'alpha_wolf', 'seer', 'witch', 'salvator', 'cupid', 'troublemaker', 'forger', 'villager', 'villager']);
    const r = startNightRecord(1, NO_FACTS);
    const ok = (a: ReturnType<typeof toAction>) => expect(typeof applyNightAction(g, r, a)).toBe('object');
    ok(toAction('protect', 4, [8]));
    ok(toAction('seerCheck', 2, [0]));
    ok(toAction('bind', 5, [8, 9]));
    ok(toAction('swap', 6, [8, 9]));
    ok(toAction('forgeShield', 7, [8]));
    ok(toAction('packVictim', -1, [8]));
    ok(toAction('packInfect', -1, [8]));
  });

  test('the pack offers the infection only with an Alpha; Triple Face changes face by night', () => {
    const plain = gameOf(['werewolf', 'werewolf', 'seer', 'witch', 'villager', 'villager', 'villager', 'villager']);
    expect(callSpec('pack', { state: plain, night: 1, step: 16 }).forms.map((f) => f.id)).toEqual(['packVictim']);
    const tf = gameOf(['werewolf', 'werewolf', 'triple_face', 'witch', 'villager', 'villager', 'villager', 'villager']);
    expect(callSpec('triple_face', { state: tf, night: 1, step: 26 }).forms.map((f) => f.id)).toEqual(['seerCheck']);
    expect(callSpec('triple_face', { state: tf, night: 2, step: 25 }).forms.map((f) => f.id)).toEqual(['heal', 'poison']);
  });

  test('the Shadow Wolf is offered only the powers he gained, each in its own slot', () => {
    const g = gameOf(['shadow_wolf', 'werewolf', 'seer', 'witch', 'villager', 'villager', 'villager', 'villager']);
    const s = { ...g, players: g.players.map((p) => (p.seat === 0 ? { ...p, memory: { shadowPowers: 'devil_wolf,dark_wolf' } } : p)) };
    expect(callSpec('shadow_wolf', { state: s, night: 2, step: 2, seat: 0 }).forms.map((f) => f.id)).toEqual(['devilBlock']);
    expect(callSpec('shadow_wolf', { state: s, night: 2, step: 20, seat: 0 }).forms.map((f) => f.id)).toEqual(['paralyse']);
  });
});

describe('who the screen offers', () => {
  // 0-1 wolves, 2 Seer, 3 Witch, 4 Knight, 5-7 villagers.
  const g = { ...gameOf(['werewolf', 'werewolf', 'seer', 'witch', 'knight', 'villager', 'villager', 'villager']), phase: { kind: 'night' as const, night: 1 } };
  const one = (id: CallForm['id']): CallForm => ({ id, input: 'one' });
  const night = () => startNightRecord(1, NO_FACTS);

  test('the Seer is offered everyone alive except herself', () => {
    expect(targetChoices(g, night(), one('seerCheck'), 2)).toEqual({ seats: [0, 1, 3, 4, 5, 6, 7], reason: null });
  });

  test('the pack is offered nobody from the pack', () => {
    expect(targetChoices(g, night(), one('packVictim'), -1).seats).toEqual([2, 3, 4, 5, 6, 7]);
  });

  test('the Witch is offered exactly the player shown to her to heal, and nobody else', () => {
    const attacked = act(g, night(), [{ kind: 'packVictim', target: 6, infect: false }]);
    expect(targetChoices(attacked.state, attacked.record, one('heal'), 3).seats).toEqual([6]);
    const guarded = act(g, night(), [
      { kind: 'guard', seat: 4, target: 6 },
      { kind: 'packVictim', target: 6, infect: false },
    ]);
    expect(targetChoices(guarded.state, guarded.record, one('heal'), 3).seats).toEqual([4]);
    // Nobody attacked: nothing to heal.
    expect(targetChoices(g, night(), one('heal'), 3).seats).toEqual([]);
  });

  test('a used-up potion offers nobody and says why', () => {
    const used = withPlayer(g, 3, { memory: { poisonUsed: true } });
    expect(targetChoices(used, night(), one('poison'), 3)).toEqual({ seats: [], reason: 'used' });
  });
});
