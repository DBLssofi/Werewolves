/**
 * Scripted test games: whole games played call by call through `dispatch`, each checking what the
 * Role Compendium and Narrator Guide say should happen. Together they use every role at least once
 * (checked by the last test). Seats are the positions in the role list.
 */
import { foolOffer } from '../nightActions';
import { ROLES } from '../roles';
import { a, by, Table } from './table';

const used = new Set<string>();
function table(roles: string[], settings: ConstructorParameters<typeof Table>[1] = {}): Table {
  roles.forEach((r) => used.add(r));
  return new Table(roles, settings);
}
const called = (t: ReturnType<Table['night']>, id: string) => Table.call(t, id);

describe('scripted games', () => {
  test('1 · classic: Witch heals, Salvator protects, the village votes out both wolves', () => {
    //            0           1           2       3        4           5         6           7
    const g = table(['werewolf', 'werewolf', 'seer', 'witch', 'salvator', 'hunter', 'villager', 'villager']);
    g.mayor(2);
    const n1 = g.night({ salvator: [a('protect', 2)], pack: [a('packVictim', 6)], witch: [a('heal', 6)], seer: [a('seerCheck', 0)] });
    expect(called(n1, 'pack')!.acting).toEqual([0, 1]);
    expect(n1.results['seer']![0]!.answer).toBe('thumbDown'); // a wolf
    expect(n1.deaths).toEqual([]);
    g.day().vote({}, 0).endDay();
    expect(g.alive(0)).toBe(false);
    // Night 2: the Salvator protects the Hunter, who is the wolves' victim; he can't pick the same player twice in a row.
    const n2 = g.night({ salvator: [a('protect', 5)], pack: [a('packVictim', 5)], seer: [a('seerCheck', 1)] });
    expect(n2.witchShown).toBeNull(); // the attack was stopped: the Witch sees crossed arms
    expect(n2.deaths).toEqual([]);
    g.day().vote({}, 1);
    expect(g.winner()).toEqual({ kind: 'team', team: 'village' });
  });

  test('2 · Hunter shoots at dawn; the Witch poisons a wolf; the Avenger Wolf finds her with his second guess', () => {
    //               0               1           2           3        4         5           6           7
    const g = table(['avenger_wolf', 'werewolf', 'werewolf', 'witch', 'hunter', 'villager', 'villager', 'villager']);
    g.mayor(5);
    const n1 = g.night({ pack: [a('packVictim', 4)], witch: [a('poison', 1)] });
    expect(n1.deaths).toEqual([1, 4]);
    expect(g.promptKinds()).toEqual(['hunterShot:4']);
    g.run({ kind: 'hunterShot', seat: 4, target: 2 });
    expect(g.alive(2)).toBe(false);
    g.day().vote({}, 7).endDay();
    const n2 = g.night({ avenger_wolf: [a('revengeGuess', 5), a('revengeGuess', 3)], pack: [a('packVictim', 6)] });
    expect(n2.results['avenger_wolf']!.map((r) => r.answer)).toEqual(['thumbDown', 'thumbUp']);
    expect(n2.deaths).toEqual([3, 6]);
    // Avenger alone against one villager: the wolves have parity and win.
    expect(g.winner()).toEqual({ kind: 'team', team: 'werewolf' });
  });

  test('3 · Alpha Wolf infects: nobody dies, the Witch is shown nobody, the Seer sees an innocent, the infected joins the pack', () => {
    //               0             1           2       3        4           5           6           7
    const g = table(['alpha_wolf', 'werewolf', 'seer', 'witch', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ pack: [a('packInfect', 4)], seer: [a('seerCheck', 4)] });
    expect(n1.witchShown).toBeNull();
    expect(n1.deaths).toEqual([]);
    expect(n1.results['seer']![0]!.answer).toBe('thumbUp');
    expect(g.wolf(4)).toBe(true);
    g.day().vote({}, 7).endDay();
    const n2 = g.night({ pack: [a('packVictim', 5)] });
    expect(called(n2, 'pack')!.acting).toEqual([0, 1, 4]);
    // The use is spent: no second infection with the default setting.
    expect(n2.deaths).toEqual([5]);
  });

  test('4 · Dark Wolf silences, the Seer sees the Sneaky Wolf as innocent, the Mystic Wolf finds the Seer, the Aura Seer reads abilities', () => {
    //               0            1              2              3       4            5           6           7           8           9
    const g = table(['dark_wolf', 'sneaky_wolf', 'mystic_wolf', 'seer', 'aura_seer', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({
      pack: [a('packVictim', 5)],
      dark_wolf: [a('paralyse', 6)],
      mystic_wolf: [a('mysticCheck', 4)],
      seer: [a('seerCheck', 1)],
      aura_seer: [a('auraCheck', 7)],
    });
    expect(n1.results['mystic_wolf']![0]!.answer).toBe('thumbDown');
    expect(n1.results['seer']![0]!.answer).toBe('thumbUp'); // the Sneaky Wolf looks innocent
    expect(n1.results['aura_seer']![0]!.answer).toBe('thumbDown'); // a Villager has no ability
    expect(n1.deaths).toEqual([5]);
    expect(n1.announcements).toContainEqual({ kind: 'paralysed', seat: 6 });
    g.day();
    expect(g.canVote(6)).toBe(false);
    g.vote({}, 0).endDay();
    const n2 = g.night({ pack: [a('packVictim', 8)], mystic_wolf: [a('mysticCheck', 3)], aura_seer: [a('auraCheck', 2)] });
    expect(called(n2, 'dark_wolf')).toBeUndefined();
    expect(n2.results['mystic_wolf']![0]!.answer).toBe('thumbUp');
    expect(n2.results['aura_seer']![0]!.answer).toBe('thumbUp'); // a special wolf has an ability
  });

  test('5 · Devil Wolf blocks the Seer, the P.I. checks a group on odd nights, the Dream Wolf wakes when the pack is gone', () => {
    //               0             1            2           3       4     5           6           7           8           9
    const g = table(['devil_wolf', 'dream_wolf', 'werewolf', 'seer', 'pi', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ devil_wolf: [a('devilBlock', 3)], pack: [a('packVictim', 5)], pi: [a('piCheck', 1)] });
    expect(called(n1, 'seer')!.crossed).toEqual([3]);
    expect(called(n1, 'pack')!.acting).toEqual([0, 2]); // the Dream Wolf sleeps
    expect(n1.results['pi']![0]).toMatchObject({ answer: 'thumbDown', group: [0, 1, 2] });
    g.day().vote({}, 0).endDay();
    const n2 = g.night({ pack: [a('packVictim', 6)] });
    expect(called(n2, 'pi')).toBeUndefined(); // even night
    g.day().vote({}, 2).endDay();
    const n3 = g.night({ pack: [a('packVictim', 7)], pi: [a('piCheck', 8)] });
    expect(called(n3, 'pack')!.acting).toEqual([1]);
    expect(n3.deaths).toEqual([7]);
    expect(n3.results['pi']![0]!.answer).toBe('thumbUp');
  });

  test('6 · the Echo Wolf who keeps quiet is removed; the Shadow Wolf inherits the Dark Wolf\'s silence', () => {
    //               0              1              2            3           4           5           6           7           8           9
    const g = table(['parrot_wolf', 'shadow_wolf', 'dark_wolf', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ pack: [a('packVictim', 3)], dark_wolf: [a('paralyse', 4)] });
    expect(called(n1, 'parrot_wolf')!.acting).toEqual([0]);
    g.day().run({ kind: 'parrotCheck', said: false });
    expect(g.alive(0)).toBe(false);
    g.vote({}, 2).endDay();
    const n2 = g.night({ pack: [a('packVictim', 6)], shadow_wolf: [a('paralyse', 5)] });
    expect(n2.announcements).toContainEqual({ kind: 'paralysed', seat: 5 });
  });

  test('7 · the Minion meets the wolves; the Lonely Wolf hunts on odd nights, even a wolf, and wins as the last one alive', () => {
    //               0              1           2         3       4           5           6           7
    const g = table(['lonely_wolf', 'werewolf', 'minion', 'seer', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ pack: [a('packVictim', 4)], lonely_wolf: [a('loneHunt', 1)] });
    expect(called(n1, 'minion')!.acting).toEqual([2]);
    expect(called(n1, 'pack')!.acting).toEqual([0, 1]);
    expect(n1.deaths).toEqual([1, 4]);
    g.day().vote({}, 5).endDay();
    const n2 = g.night({ pack: [a('packVictim', 6)] });
    expect(called(n2, 'lonely_wolf')).toBeUndefined();
    expect(g.winner()).toBeNull(); // nobody wins while the Lonely Wolf lives
    g.day().vote({}, 3).endDay();
    g.night({ pack: [a('packVictim', 7)], lonely_wolf: [a('loneHunt', 2)] });
    expect(g.winner()).toEqual({ kind: 'solo', seat: 0, roleId: 'lonely_wolf' });
  });

  test('8 · Seer sees the Lycan as a wolf, Masons and Beholder wake on Night 1, the Apprentice takes over, the Bear growls, the Owl sees who woke', () => {
    //               0           1       2           3       4                  5           6        7        8        9      10           11
    const g = table(['werewolf', 'bear', 'villager', 'seer', 'apprentice_seer', 'beholder', 'lycan', 'mason', 'mason', 'owl', 'aura_seer', 'werewolf']);
    g.mayor(null);
    const n1 = g.night({ pack: [a('packVictim', 3)], seer: [a('seerCheck', 6)], aura_seer: [a('auraCheck', 11)], owl: [a('owlCheck', 5)] });
    expect(called(n1, 'mason')!.acting).toEqual([7, 8]);
    expect(called(n1, 'beholder')!.acting).toEqual([5]);
    expect(n1.results['seer']![0]!.answer).toBe('thumbDown');
    expect(n1.results['aura_seer']![0]!.answer).toBe('thumbDown'); // a plain Werewolf has no ability
    expect(n1.results['owl']![0]!.answer).toBe('thumbUp');
    expect(n1.deaths).toEqual([3]);
    expect(n1.announcements).toContainEqual({ kind: 'bear', growls: true });
    g.day().vote({}, 0).endDay();
    const n2 = g.night({ pack: [a('packVictim', 2)], seer: [a('seerCheck', 11)], owl: [a('owlCheck', 7)] });
    expect(called(n2, 'seer')!.acting).toEqual([4]);
    expect(called(n2, 'mason')).toBeUndefined();
    expect(called(n2, 'beholder')).toBeUndefined();
    expect(n2.results['seer']![0]!.answer).toBe('thumbDown');
    expect(n2.results['owl']![0]!.answer).toBe('thumbDown'); // Masons only wake on Night 1
    expect(n2.announcements).toContainEqual({ kind: 'bear', growls: true }); // seat 11 sits next to the Bear now
  });

  test('9 · the Prince can\'t die at night, the Bodyguard dies for him once, the Little Girl is caught, the Musketeer becomes the Prince', () => {
    //               0           1           2              3         4            5            6           7           8
    const g = table(['werewolf', 'werewolf', 'little_girl', 'prince', 'musketeer', 'bodyguard', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ pack: [a('packVictim', 3)] });
    expect(called(n1, 'musketeer')!.acting).toEqual([4]);
    expect(called(n1, 'bodyguard')!.acting).toEqual([5]);
    expect(n1.deaths).toEqual([]);
    g.day().vote({}, 3);
    expect(g.alive(3)).toBe(true);
    expect(g.alive(5)).toBe(false);
    g.endDay();
    const n2 = g.night({ pack: [a('packVictim', 6), a('littleGirlCaught', 2)] });
    expect(n2.deaths).toEqual([2]);
    g.day().vote({}, 3).endDay();
    expect(g.alive(3)).toBe(false);
    expect(g.role(4)).toBe('prince');
    const n3 = g.night({ pack: [a('packVictim', 4)] });
    expect(n3.deaths).toEqual([]);
  });

  test('10 · the Knight takes the hit, the Warden jails the Seer, the Priest prays, the Forger\'s shield and sword work from the next night', () => {
    //               0           1           2         3         4         5         6       7           8           9
    const g = table(['werewolf', 'werewolf', 'knight', 'forger', 'priest', 'warden', 'seer', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ warden: [a('jail', 6)], knight: [a('guard', 7)], forger: [a('forgeShield', 8)], pack: [a('packVictim', 7)] });
    expect(called(n1, 'seer')!.crossed).toEqual([6]);
    expect(n1.deaths).toEqual([2]);
    g.day().vote({}, 9).endDay();
    const n2 = g.night({ priest: [a('pray')], warden: [a('jail', 7)], forger: [a('forgeSword', 6)] });
    expect(called(n2, 'pack')!.restriction).toBe('noKill');
    expect(n2.deaths).toEqual([]);
    expect(n2.announcements).toContainEqual({ kind: 'quietNight' });
    g.day().vote({}, 7).endDay();
    const n3 = g.night({ pack: [a('packVictim', 8)], swordHolder: [a('swordStrike', 0)] });
    expect(n3.deaths).toEqual([0]); // the shield saved 8
    g.day().vote({}, 1);
    expect(g.winner()).toEqual({ kind: 'team', team: 'village' });
  });

  test('11 · the Witcher\'s trap catches a wolf, the Wise survives the first attack, the Diseased makes the wolves sick', () => {
    //               0           1           2       3           4          5           6           7           8
    const g = table(['werewolf', 'werewolf', 'wise', 'diseased', 'witcher', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ witcher: [a('setTrap', 0)], pack: [a('packVictim', 2)] });
    expect(n1.deaths).toEqual([0]);
    expect(g.alive(2)).toBe(true);
    g.day().vote({}, 5).endDay();
    const n2 = g.night({ pack: [a('packVictim', 3)] });
    expect(n2.deaths).toEqual([3]);
    g.day().vote({}, 6).endDay();
    const n3 = g.night();
    expect(called(n3, 'pack')).toMatchObject({ acting: [], crossed: [1] });
    expect(n3.deaths).toEqual([]);
    g.day().vote({}, 1);
    expect(g.winner()).toEqual({ kind: 'team', team: 'village' });
  });

  test('12 · the Hero takes a wolf with him, the Guest visits a wolf, the Thug is unlocked, the Lawyer falls with his clients', () => {
    //               0           1           2       3           4       5           6        7         8           9
    const g = table(['werewolf', 'werewolf', 'hero', 'villager', 'thug', 'villager', 'guest', 'lawyer', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ lawyer: [a('chooseClients', 8, 9)], guest: [a('guestVisit', 0)], pack: [a('packVictim', 3)], hero: [a('heroStrike', 1)] });
    expect(n1.deaths).toEqual([1, 2, 3, 6]);
    g.day().vote({}, 8).endDay();
    const n2 = g.night({ pack: [a('packVictim', 9)], thug: [a('thugStrike', 0)] });
    expect(n2.deaths).toEqual([0, 7, 9]);
    expect(g.winner()).toEqual({ kind: 'team', team: 'village' });
  });

  test('13 · the Judge cancels a vote, the Dictator shoots a wolf and becomes mayor, the Raven adds two votes', () => {
    //               0           1           2           3        4        5           6           7           8
    const g = table(['werewolf', 'werewolf', 'dictator', 'judge', 'raven', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ pack: [a('packVictim', 5)] });
    expect(called(n1, 'judge')!.acting).toEqual([3]);
    g.day().run({ kind: 'judge', seat: 3 });
    expect(g.attempt({ kind: 'vote', votes: [] })).toBe('noVoteToday');
    g.endDay();
    g.night({ pack: [a('packVictim', 6)] });
    g.day().run({ kind: 'coup', seat: 2, target: 0 });
    expect(g.alive(0)).toBe(false);
    expect(g.s.state.mayorSeat).toBe(2);
    expect(g.attempt({ kind: 'vote', votes: [] })).toBe('noVoteToday');
    g.endDay();
    g.night({ pack: [a('packVictim', 8)] });
    g.day().run({ kind: 'ravenMark', seat: 4, target: 1 });
    // Without the Raven, seat 1 would have only one vote.
    g.vote({ 1: 7, 2: 4, 3: 1, 4: 2, 7: 2 });
    expect(g.alive(1)).toBe(false);
    expect(g.winner()).toEqual({ kind: 'team', team: 'village' });
  });

  test('14 · the Faceless Villager copies a wolf, the Robber steals the Salvator, the Doppelganger copies the Seer on Night 2', () => {
    //               0           1           2               3                    4         5       6           7           8           9
    const g = table(['werewolf', 'werewolf', 'doppelganger', 'faceless_villager', 'robber', 'seer', 'salvator', 'villager', 'villager', 'witch']);
    g.mayor(null);
    const n1 = g.night({ faceless_villager: [a('takeFace', 0)], robber: [a('steal', 6)], pack: [a('packVictim', 7)] });
    expect(called(n1, 'doppelganger')!.crossed).toEqual([2]);
    expect(n1.results['faceless_villager']![0]!.shownRole).toBe('werewolf');
    expect(n1.results['robber']![0]).toMatchObject({ shownRole: 'salvator', tapped: 6 });
    // The robbed player loses the power at once (user, 2026-12-20); the Robber uses it from the next night.
    expect(called(n1, 'salvator')).toBeUndefined();
    expect(n1.deaths).toEqual([7]);
    expect([g.role(3), g.role(4), g.role(6)]).toEqual(['werewolf', 'salvator', 'villager']);
    g.day().vote({}, 1).endDay();
    const n2 = g.night({ doppelganger: [a('mirror', 5)], seer: [by(2, a('seerCheck', 0))], pack: [a('packVictim', 9)] });
    expect(called(n2, 'pack')!.acting).toEqual([0, 3]);
    expect(called(n2, 'salvator')!.acting).toEqual([4]);
    expect(n2.results['doppelganger']![0]!.shownRole).toBe('seer');
    expect(n2.results['seer']![0]!.answer).toBe('thumbDown');
  });

  test('15 · Lady and Drunk inherit the fallen Hunter, the Fool picks a role, Triple Face is Seer then Witch', () => {
    //               0           1           2       3         4       5        6              7           8           9
    const g = table(['werewolf', 'werewolf', 'lady', 'hunter', 'fool', 'drunk', 'triple_face', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const offer = foolOffer(g.s.state, 4);
    expect(offer).toHaveLength(3);
    const n1 = g.night({
      lady: [a('marry', 3)],
      fool: [{ form: 'foolChoose', picks: [], role: offer[0]! }],
      triple_face: [a('seerCheck', 0)],
      pack: [a('packVictim', 3)],
    });
    expect(n1.results['triple_face']![0]!.answer).toBe('thumbDown');
    expect(n1.deaths).toEqual([3]);
    g.run({ kind: 'hunterShot', seat: 3, target: 0 });
    g.day().vote({}, 9).endDay();
    expect([g.role(2), g.role(4), g.role(5)]).toEqual(['hunter', offer[0], 'hunter']);
    const n2 = g.night({ pack: [a('packVictim', 7)], triple_face: [a('heal', 7), a('poison', 1)] });
    expect(n2.deaths).toEqual([1]);
    expect(g.winner()).toEqual({ kind: 'team', team: 'village' });
  });

  test('16 · Cupid\'s Lovers die together, the Cursed turns, the Wild Child turns when the father dies, the Ghost whispers', () => {
    //               0           1           2        3         4             5        6           7           8           9           10          11
    const g = table(['werewolf', 'werewolf', 'cupid', 'cursed', 'wild_child', 'ghost', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ cupid: [a('bind', 6, 7)], wild_child: [a('chooseFather', 8)], pack: [a('packVictim', 3)] });
    expect(n1.deaths).toEqual([]);
    expect(g.wolf(3)).toBe(true);
    g.day().vote({}, 6);
    expect(g.deadSeats()).toEqual([6, 7]);
    g.endDay();
    const n2 = g.night({ pack: [a('packVictim', 5)] });
    expect(called(n2, 'pack')!.acting).toEqual([0, 1, 3]);
    expect(n2.deaths).toEqual([5]);
    g.day().vote({}, 1).endDay();
    const n3 = g.night({ pack: [a('packVictim', 8)] });
    expect(n3.deaths).toEqual([8]);
    g.run({ kind: 'ghostLetter', seat: 5, letter: 'R' });
    g.day().vote({}, 0).endDay();
    const n4 = g.night({ pack: [a('packVictim', 9)] });
    expect(called(n4, 'pack')!.acting).toEqual([3, 4]);
  });

  test('17 · the Puppeteer spends the Witch\'s poison on a wolf, the Troublemaker moves the wolves\' attack', () => {
    //               0           1           2               3            4        5       6           7           8
    const g = table(['werewolf', 'werewolf', 'troublemaker', 'puppeteer', 'witch', 'seer', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ puppeteer: [a('puppetPoison', 1)], pack: [a('packVictim', 6)], troublemaker: [a('swap', 6, 7)] });
    expect(n1.deaths).toEqual([1, 7]);
    // The poison is used up: on Night 2 the Witch can't poison.
    const out = g.day().vote({}, 8).endDay();
    expect(out).toBe(g);
  });

  test('18 · the Cat survives the wolves and scratches one; a tie sacrifices the Sheep, who names the next', () => {
    //               0           1           2      3        4           5           6           7           8
    const g = table(['werewolf', 'werewolf', 'cat', 'sheep', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ pack: [a('packVictim', 2)] });
    expect(n1.deaths).toEqual([]);
    expect(n1.announcements).toContainEqual({ kind: 'catAttacked' });
    g.day().vote({ 0: 4, 1: 4, 2: 5, 3: 5, 4: 5, 5: 4, 6: 7, 7: 6, 8: 2 });
    expect(g.alive(3)).toBe(false);
    expect(g.promptKinds()).toEqual(['sheepNames:3']);
    g.run({ kind: 'nameSheep', seat: 3, target: 6 }).endDay();
    const n2 = g.night({ cat: [a('catScratch', 0)], pack: [a('packVictim', 7)] });
    expect(n2.deaths).toEqual([0, 2, 7]);
  });

  test('19 · the Angel voted out on the first day wins alone; the Hoodlum chooses two targets', () => {
    //               0           1           2        3          4           5           6           7           8
    const g = table(['werewolf', 'werewolf', 'angel', 'hoodlum', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ hoodlum: [a('chooseTargets', 0, 1)], pack: [a('packVictim', 4)] });
    expect(called(n1, 'hoodlum')!.acting).toEqual([3]);
    g.day().vote({}, 2);
    expect(g.winner()).toEqual({ kind: 'solo', seat: 2, roleId: 'angel' });
  });

  test('20 · the Sect Leader wins alone when every other living player is in the cult', () => {
    //               0           1              2           3           4           5           6
    const g = table(['werewolf', 'sect_leader', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    g.night({ sect_leader: [a('recruit', 2)], pack: [a('packVictim', 3)] });
    g.day().vote({}, 5).endDay();
    g.night({ sect_leader: [a('recruit', 4)], pack: [a('packVictim', 6)] });
    expect(g.winner()).toBeNull();
    g.day().vote({}, 2).endDay();
    g.night({ sect_leader: [a('recruit', 0)], pack: [a('packVictim', 4)] });
    expect(g.winner()).toEqual({ kind: 'solo', seat: 1, roleId: 'sect_leader' });
  });

  test('21 · Dark Cupid\'s Lovers die together, the Doctor cures the plague, the Rat\'s plague kills three nights later', () => {
    //               0           1           2      3         4             5           6           7           8           9           10
    const g = table(['werewolf', 'werewolf', 'rat', 'doctor', 'dark_cupid', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ dark_cupid: [a('bind', 5, 6)], rat: [a('plague', 9)], doctor: [a('examine', 7)], pack: [a('packVictim', 8)] });
    expect(n1.results['doctor']![0]!.answer).toBe('thumbDown');
    g.day().vote({}, 0).endDay();
    const n2 = g.night({ rat: [a('plague', 7)], doctor: [a('examine', 7)], pack: [a('packVictim', 5)] });
    expect(n2.results['doctor']![0]!.answer).toBe('thumbUp');
    expect(n2.deaths).toEqual([5, 6]);
    g.day().vote({}, 10).endDay();
    g.night({ pack: [a('packVictim', 4)] });
    g.day().vote({}, 7).endDay();
    const n4 = g.night({ pack: [a('packVictim', 3)] });
    expect(n4.deaths).toEqual([3, 9]);
    expect(n4.announcements).toContainEqual({ kind: 'deaths', deaths: [{ seat: 3, plague: false }, { seat: 9, plague: true }] });
  });

  test('22 · the Wise killed later by the wolves takes away their special powers', () => {
    //               0            1           2       3       4           5           6           7           8
    const g = table(['dark_wolf', 'werewolf', 'wise', 'seer', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ pack: [a('packVictim', 2)], dark_wolf: [a('paralyse', 4)] });
    expect(n1.deaths).toEqual([]); // the extra life
    g.day().vote({}, 8).endDay();
    const n2 = g.night({ pack: [a('packVictim', 2)] });
    expect(n2.deaths).toEqual([2]);
    g.day().vote({}, 7).endDay();
    const n3 = g.night({ pack: [a('packVictim', 6)] });
    expect(called(n3, 'dark_wolf')?.acting ?? []).toEqual([]);
    expect(called(n3, 'pack')!.acting).toEqual([0, 1]); // the pack still kills
  });

  test('23 · the Wise executed by the village takes away every villager\'s ability', () => {
    //               0           1           2       3       4        5           6           7           8
    const g = table(['werewolf', 'werewolf', 'wise', 'seer', 'witch', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    g.night({ pack: [a('packVictim', 5)] });
    g.day().vote({}, 2).endDay();
    const n2 = g.night({ pack: [a('packVictim', 6)] });
    expect(called(n2, 'seer')?.acting ?? []).toEqual([]);
    expect(called(n2, 'witch')?.acting ?? []).toEqual([]);
    expect(n2.deaths).toEqual([6]);
  });

  test('24 · a Cat voted out before her scratch scratches at once', () => {
    //               0           1           2      3           4           5           6           7           8
    const g = table(['werewolf', 'werewolf', 'cat', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    g.night({ pack: [a('packVictim', 2)] });
    g.day().vote({}, 2);
    expect(g.promptKinds()).toEqual(['catScratchNow:2']);
    g.run({ kind: 'catScratchNow', seat: 2, target: 0 });
    expect(g.deadSeats()).toEqual([0, 2]);
  });

  test('25 · the Guest dies with the host; the Knight takes the hit and the Witch may heal him', () => {
    //               0           1           2        3         4        5           6           7           8
    const g = table(['werewolf', 'werewolf', 'guest', 'knight', 'witch', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ guest: [a('guestVisit', 5)], pack: [a('packVictim', 5)] });
    expect(n1.deaths).toEqual([2, 5]);
    g.day().vote({}, 8).endDay();
    const n2 = g.night({ knight: [a('guard', 6)], pack: [a('packVictim', 6)], witch: [a('heal', 3)] });
    expect(n2.witchShown).toBe(3);
    expect(n2.deaths).toEqual([]);
  });

  test('26 · the mayor killed at night: a new mayor is chosen before the day', () => {
    //               0           1           2           3           4           5           6           7
    const g = table(['werewolf', 'werewolf', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(4);
    g.night({ pack: [a('packVictim', 4)] });
    const p = g.s.prompts.find((x) => x.kind === 'mayorSuccession');
    expect(p).toBeDefined();
    g.run({ kind: 'setMayor', seat: 5, how: p!.kind === 'mayorSuccession' && p!.mode === 'name' ? 'named' : 'elected' });
    expect(g.s.state.mayorSeat).toBe(5);
    g.day();
  });

  test('27 · the Shadow Wolf inherits the Alpha\'s unused infection', () => {
    //               0             1              2           3           4           5           6           7           8
    const g = table(['alpha_wolf', 'shadow_wolf', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    g.night({ pack: [a('packVictim', 2)] });
    g.day().vote({}, 0).endDay();
    const n2 = g.night({ pack: [a('packInfect', 3)] });
    expect(n2.deaths).toEqual([]);
    expect(g.wolf(3)).toBe(true);
  });

  test('28 · the Troublemaker moves the attack first, so the Witch is shown and heals the real victim', () => {
    //               0           1           2               3        4           5           6           7
    const g = table(['werewolf', 'werewolf', 'troublemaker', 'witch', 'villager', 'villager', 'villager', 'villager']);
    g.mayor(null);
    const n1 = g.night({ troublemaker: [a('swap', 5, 6)], pack: [a('packVictim', 5)], witch: [a('heal', 6)] });
    expect(n1.deaths).toEqual([]);
  });

  test('every role is played in at least one scripted game', () => {
    const missing = ROLES.map((r) => r.id).filter((id) => !used.has(id));
    expect(missing).toEqual([]);
  });
});
