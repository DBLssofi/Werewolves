/**
 * The Troublemaker wakes first (user, 2026-12-23). His swap moves attacks and also the Salvator's protection, the
 * Knight's guard, the Warden's jail and the Devil Wolf's block.
 */
import { a, Table } from './table';

//              0           1             2               3           4         5         6       7           8           9
const roles = ['werewolf', 'devil_wolf', 'troublemaker', 'salvator', 'knight', 'warden', 'seer', 'villager', 'villager', 'villager'];
const swap = { troublemaker: [a('swap', 7, 8)] };
const night = (plan: Record<string, ReturnType<typeof a>[]>, settings = {}) => {
  const g = new Table(roles, settings);
  return { g, n: g.night(plan) };
};
const pack = (seat: number) => [a('packVictim', seat)];

test('he is called before everyone else', () => {
  expect(night({ pack: pack(7) }).n.calls[0]?.callId).toBe('troublemaker');
});

test('a protection moves: the attack on 8 now hits 7, who has it', () => {
  // The Salvator chose 8: it lands on 7. The wolves chose 8: it lands on 7 too.
  expect(night({ ...swap, salvator: [a('protect', 8)], pack: pack(8) }).n.deaths).toEqual([]);
  // The Salvator chose 7: it lands on 8, and 7 is eaten.
  expect(night({ ...swap, salvator: [a('protect', 7)], pack: pack(8) }).n.deaths).toEqual([7]);
});

test('the guard moves with it', () => {
  expect(night({ ...swap, knight: [a('guard', 8)], pack: pack(8) }).n.deaths).toEqual([4]);
  expect(night({ ...swap, knight: [a('guard', 7)], pack: pack(8) }).n.deaths).toEqual([7]);
});

test('the block and the jail move: the other player is stopped tonight', () => {
  const seerCall = (plan: Record<string, ReturnType<typeof a>[]>) =>
    night({ troublemaker: [a('swap', 6, 7)], pack: pack(9), ...plan }).n.calls.find((c) => c.callId === 'seer');
  expect(seerCall({ devil_wolf: [a('devilBlock', 7)] })).toMatchObject({ acting: [], crossed: [6] });
  expect(seerCall({ devil_wolf: [a('devilBlock', 6)] })).toMatchObject({ acting: [6], crossed: [] });
  expect(seerCall({ warden: [a('jail', 7)] })).toMatchObject({ acting: [], crossed: [6] });
});

test('a permanent block moves too', () => {
  const { g } = night({ ...swap, devil_wolf: [a('devilBlock', 7)], pack: pack(9) }, { devilWolf: 'permanent' });
  expect(g.s.state.players.filter((p) => p.abilitiesRemoved).map((p) => p.seat)).toEqual([8]);
});

test('checks do not move: the Seer sees the player she pointed at', () => {
  const { n } = night({ troublemaker: [a('swap', 0, 7)], pack: pack(9), seer: [a('seerCheck', 0)] });
  expect(n.results['seer']![0]!.answer).toBe('thumbDown');
});
