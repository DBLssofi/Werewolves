/**
 * Random whole games, played the way the screens play them (dispatch + targetChoices),
 * looking for contradictions: crashes, stuck games, dead players acting or coming back,
 * offered choices the rules then refuse, wrong win results.
 */
import { createRng, validateSetup } from '@/engine/setup';
import { isWolf, newPlayer, type GameState } from '@/engine/state';
import { DEFAULT_SETTINGS } from '@/engine/types';
import { callSpec, targetChoices, toAction } from '../callForms';
import { foolOffer, witchSees } from '../nightActions';
import { getRole, ROLES } from '../roles';
import { dawnComment, nightComment } from '../comments';
import { callKey, currentCalls, dispatch, loadSession, newSession, saveSession, type Command, type Session } from '../session';
import { voters } from '../day';

const GAMES = Number(process.env.SIM_GAMES ?? 200);
/** What the engine allowed, for comparing with the role cards by eye (printed with SIM_REPORT). */
const stats = { selfOffered: new Set<string>(), maxUses: new Map<string, number>(), results: new Map<string, number>(), rounds: [] as number[] };

type Rng = () => number;
const pick = <T,>(rng: Rng, xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)] as T;

function randomRoles(rng: Rng, n: number): string[] {
  const wolves = ROLES.filter((r) => r.team === 'werewolf' && r.id !== 'minion');
  const others = ROLES.filter((r) => r.team !== 'werewolf' || r.id === 'minion');
  const list: string[] = [];
  const add = (id: string) => {
    const r = getRole(id);
    const have = list.filter((x) => x === id).length;
    if (r.copies !== 'unlimited' && have >= r.copies) return false;
    list.push(id);
    return true;
  };
  const wolfCount = Math.max(1, Math.floor(n / 4));
  while (list.length < wolfCount) add(rng() < 0.4 ? 'werewolf' : pick(rng, wolves).id);
  let guard = 0;
  while (list.length < n && guard++ < 500) {
    const r = pick(rng, others);
    if (r.minCopies && r.minCopies > 1) {
      if (list.length + r.minCopies <= n && !list.includes(r.id)) for (let i = 0; i < r.minCopies; i++) add(r.id);
      continue;
    }
    add(r.id);
  }
  while (list.length < n) list.push('villager');
  // Partners (Beholder needs Seer, Musketeer needs Prince…): swap a villager-ish card in.
  for (const id of [...list]) {
    for (const need of getRole(id).requires ?? []) {
      if (list.includes(need)) continue;
      const i = list.findIndex((x) => x !== id && getRole(x).team !== 'werewolf' && !getRole(x).requires && !getRole(x).minCopies);
      if (i >= 0) list[i] = need;
    }
  }
  return list.filter((id) => (getRole(id).requires ?? []).every((need) => list.includes(need))).length === n
    ? list
    : list.map((id) => ((getRole(id).requires ?? []).every((need) => list.includes(need)) ? id : 'villager'));
}

function gameOf(roles: string[], seed: number, rng: Rng): GameState {
  return {
    version: 1,
    packId: 'werewolves',
    seed,
    settings: {
      ...DEFAULT_SETTINGS,
      reveal: rng() < 0.5 ? 'revealed' : 'anonymous',
      voting: rng() < 0.5 ? 'open' : 'anonymous',
      day1Tie: rng() < 0.5 ? 'noExecution' : 'revote',
      devilWolf: rng() < 0.5 ? 'nightly' : 'permanent',
      alphaInfections: Math.floor(rng() * 3),
      forgerShields: Math.floor(rng() * 3),
      forgerSwords: Math.floor(rng() * 3),
    },
    players: roles.map((id, seat) => newPlayer(seat, `P${seat}`, id, getRole)),
    mayorSeat: null,
    phase: { kind: 'night', night: 1 },
    packState: {},
  };
}

interface Finding {
  kind: string;
  detail: string;
  seed: number;
}

/**
 * Custom mode: any deck the setup screen accepts, however lopsided (no wolves, only wolves,
 * mostly Neutrals, up to 50 players). Retries until `validateSetup` finds no problem.
 */
function customRoles(rng: Rng, n: number): string[] {
  for (;;) {
    const shape = rng();
    const wolfCount = shape < 0.15 ? 0 : shape < 0.25 ? n : shape < 0.35 ? n - 1 : Math.floor(rng() * (n + 1));
    const wolves = ROLES.filter((r) => r.team === 'werewolf');
    const others = ROLES.filter((r) => r.team !== 'werewolf');
    const neutralHeavy = rng() < 0.3;
    const list: string[] = [];
    const add = (id: string) => {
      const r = getRole(id);
      if (r.copies !== 'unlimited' && list.filter((x) => x === id).length >= r.copies) return;
      const k = Math.max(1, list.includes(id) ? 1 : (r.minCopies ?? 1));
      if (list.length + k > n) return;
      for (let i = 0; i < k; i++) list.push(id);
    };
    let guard = 0;
    while (list.length < wolfCount && guard++ < 300) add(pick(rng, wolves).id);
    while (list.length < wolfCount) list.push('werewolf');
    guard = 0;
    const pool = neutralHeavy ? others.filter((r) => r.team === 'neutral') : others;
    while (list.length < n && guard++ < 600) add(pick(rng, pool.length > 0 && rng() < 0.8 ? pool : others).id);
    while (list.length < n) list.push(wolfCount === n ? 'werewolf' : 'villager');
    const counts = [...new Set(list)].map((roleId) => ({ roleId, count: list.filter((x) => x === roleId).length }));
    if (validateSetup(n, counts, (id) => ROLES.find((r) => r.id === id)).length === 0) return list;
  }
}

function play(seed: number, findings: Finding[], custom = false): { over: boolean; days: number } {
  const rng = createRng(seed);
  const n = custom ? 8 + Math.floor(rng() * 43) : 8 + Math.floor(rng() * 13);
  const roles = custom ? customRoles(rng, n) : randomRoles(rng, n);
  let s = newSession(gameOf(roles, seed, rng));
  const isOver = () => s.state.phase.kind === 'over';
  const note = (kind: string, detail: string) => findings.push({ kind, detail: `${detail} [roles: ${roles.join(',')}]`, seed });

  const run = (c: Command): Session | string => {
    let out: Session | string;
    try {
      out = dispatch(s, c);
    } catch (e) {
      note('crash', `${c.kind}: ${(e as Error).message}`);
      throw e;
    }
    if (typeof out !== 'string') {
      // Dead stay dead.
      for (const p of out.state.players) if (p.alive && !s.state.players[p.seat]!.alive) note('revived', `P${p.seat} ${p.roleId} after ${c.kind}`);
      // Save and load gives the same game.
      const back = loadSession(saveSession(out));
      if (typeof back === 'string' || JSON.stringify({ ...back, past: [] }) !== JSON.stringify({ ...out, past: [] })) note('save', `after ${c.kind}`);
      // DBLS's remarks only name players of this game.
      for (const r of [nightComment(out), dawnComment(out)])
        if (r && [r.actor, r.target].some((x) => x !== undefined && !out.state.players[x])) note('remark', `${r.id} names nobody`);
      s = out;
    }
    return out;
  };

  const answerPrompts = () => {
    for (let i = 0; i < 20 && s.prompts.length > 0 && s.state.phase.kind !== 'over'; i++) {
      const p = s.prompts[0]!;
      const living = s.state.players.filter((x) => x.alive && x.seat !== p.seat).map((x) => x.seat);
      let out: Session | string = 'none';
      if (p.kind === 'hunterShot' && living.length) out = run({ kind: 'hunterShot', seat: p.seat, target: pick(rng, living) });
      else if (p.kind === 'catScratchNow') {
        const wolves = living.filter((x) => isWolf(s.state.players[x]!, getRole));
        for (const t of wolves.length ? wolves : living) if (typeof (out = run({ kind: 'catScratchNow', seat: p.seat, target: t })) !== 'string') break;
      } else if (p.kind === 'sheepNames' && living.length) {
        for (const t of living) if (typeof (out = run({ kind: 'nameSheep', seat: p.seat, target: t })) !== 'string') break;
      } else if (p.kind === 'mayorSuccession') {
        const all = s.state.players.filter((x) => x.alive).map((x) => x.seat);
        out = run({ kind: 'setMayor', seat: all.length ? pick(rng, all) : null, how: p.mode === 'name' ? 'named' : 'elected' });
      }
      if (typeof out === 'string') {
        note('stuckPrompt', `${p.kind} for P${p.seat} (${s.state.players[p.seat]?.roleId}): ${out}`);
        return false;
      }
    }
    return true;
  };

  run({ kind: 'setMayor', seat: Math.floor(rng() * n), how: 'elected' });

  for (let round = 0; round < 40; round++) {
    if (isOver()) break;
    // ── night ──
    const night = s.night!.night;
    for (let guard = 0; guard < 200; guard++) {
      const calls = currentCalls(s);
      const todo: { key: string; callId: string; seat: number | undefined; acting: boolean; woken: number[]; step: number; restriction?: string }[] = [];
      for (const call of calls) {
        if (call.aloudOnly) todo.push({ key: callKey(call), callId: call.callId, seat: undefined, acting: false, woken: [], step: call.step });
        else if (call.callId === 'pack') todo.push({ key: callKey(call), callId: 'pack', seat: call.acting[0], acting: call.acting.length > 0, woken: [...call.acting, ...call.crossed], step: call.step, restriction: call.restriction });
        else {
          for (const seat of call.acting) todo.push({ key: callKey(call, seat), callId: call.callId, seat, acting: true, woken: [seat], step: call.step });
          for (const seat of call.crossed) todo.push({ key: callKey(call, seat), callId: call.callId, seat, acting: false, woken: [seat], step: call.step });
        }
        for (const seat of call.acting) if (!s.state.players[seat]!.alive) note('deadActs', `night ${night}: P${seat} (${s.state.players[seat]!.roleId}) wakes for ${call.callId}`);
      }
      const item = todo.find((t) => !s.nightDone.includes(t.key));
      if (!item) break;
      if (item.acting && item.seat !== undefined) {
        const spec = callSpec(item.callId, { state: s.state, night, step: item.step, seat: item.seat });
        const forms = item.restriction === 'noKill' ? [] : spec.forms;
        // Must-act calls always choose; others act 80% of the time, sometimes with two forms (Witch).
        const must = item.callId === 'pack' || item.callId === 'cat' || item.callId === 'guest';
        for (const form of forms) {
          if (!must && rng() < 0.3) continue;
          if (form.input === 'none') {
            const out = run({ kind: 'nightAction', action: toAction(form.id, item.seat, []) });
            if (typeof out === 'string' && out !== 'used' && out !== 'notTonight') note('refusedOffered', `${form.id} by ${item.callId}: ${out}`);
            continue;
          }
          if (form.input === 'role') {
            const offer = foolOffer(s.state, item.seat);
            if (offer.length) {
              const out = run({ kind: 'nightAction', action: toAction(form.id, item.seat, [], pick(rng, offer)) });
              if (typeof out === 'string') note('refusedOffered', `fool: ${out}`);
            }
            continue;
          }
          const choice = targetChoices(s.state, s.night!, form, item.seat);
          if (choice.seats.includes(item.seat) && item.callId !== 'pack') stats.selfOffered.add(`${item.callId}:${form.id}`);
          if (choice.seats.length === 0) continue;
          // Offered seats must all be alive; wolves never offered to the pack's kill.
          for (const t of choice.seats) {
            const tp = s.state.players[t]!;
            if (!tp.alive) note('offeredDead', `${form.id}: P${t}`);
            if (form.id === 'packVictim' && isWolf(tp, getRole) && tp.roleId !== 'lonely_wolf') note('packOfferedWolf', `P${t} ${tp.roleId}`);
          }
          let picks: number[];
          if (form.input === 'one') picks = [pick(rng, choice.seats)];
          else {
            const a = pick(rng, choice.seats);
            const partners = s.state.players.filter((p) => p.alive && p.seat !== a).map((p) => p.seat);
            const ok = partners.filter((b) => {
              const probe = dispatch(s, { kind: 'nightAction', action: toAction(form.id, item.seat!, [a, b]) });
              return typeof probe !== 'string';
            });
            if (!ok.length) {
              note('twoNoPartner', `${form.id}: P${a} offered but no partner works`);
              continue;
            }
            picks = [a, pick(rng, ok)];
          }
          const out = run({ kind: 'nightAction', action: toAction(form.id, item.seat, picks) });
          if (typeof out === 'string') {
            // Two forms in one call can rule each other out (one potion a night): that is fine.
            if (out !== 'onePotionPerNight' && out !== 'alreadyAttacked') note('refusedOffered', `${form.id} by ${item.callId} on ${picks}: ${out}`);
          } else if (form.repeatable && rng() < 0.5) {
            const again = targetChoices(s.state, s.night!, form, item.seat);
            if (again.seats.length) run({ kind: 'nightAction', action: toAction(form.id, item.seat, [pick(rng, again.seats)]) });
          }
        }
      }
      run({ kind: 'callDone', key: item.key, woken: item.woken });
    }
    // Before dawn: who the Witch would be shown must die if nothing else saves them.
    const shown = witchSees(s.state, s.night!);
    const healed = s.night!.heal.length > 0 ? true : null;
    const before = s;
    const dawn = run({ kind: 'resolveDawn' });
    if (typeof dawn === 'string') {
      note('stuckDawn', `night ${night}: ${dawn}; alive ${s.state.players.filter((p) => p.alive).map((p) => `P${p.seat}:${p.roleId}/${p.team}`).join(' ')}; pack choices ${JSON.stringify(targetChoices(s.state, s.night!, { id: 'packVictim', input: 'one' }, 0))}; calls ${currentCalls(s).map((c) => `${c.callId}[${c.acting}]${c.restriction ?? ''}`).join(' ')}`);
      return { over: false, days: round };
    }
    const dawnEvent = s.log.filter((e) => e.event.kind === 'dawn').pop()!.event as { deaths: { seat: number }[] };
    if (shown !== null && healed === null && before.night!.swap.length === 0 && !dawnEvent.deaths.some((d) => d.seat === shown)) {
      note('witchShownSurvives', `night ${night}: Witch shown P${shown} (${before.state.players[shown]!.roleId}) who did not die; record ${JSON.stringify({ pack: before.night!.pack, protect: before.night!.protect, guest: before.night!.guest, swap: before.night!.swap, puppet: before.night!.puppet, forged: before.night!.forged, guard: before.night!.guard, trap: before.night!.trap, lone: before.night!.loneHunt })} dawn ${JSON.stringify(s.log.filter((e) => e.event.kind === "dawn").pop()!.event)}`);
    }
    if (!answerPrompts()) return { over: false, days: round };
    if (isOver()) break;
    // ── day ──
    if (typeof run({ kind: 'startDay' }) === 'string') {
      note('stuckDay', `startDay refused; prompts ${JSON.stringify(s.prompts)}`);
      return { over: false, days: round };
    }
    for (const p of s.state.players.filter((x) => x.alive)) {
      if (p.roleId === 'raven' && rng() < 0.7) {
        const t = pick(rng, s.state.players.filter((x) => x.alive).map((x) => x.seat));
        run({ kind: 'ravenMark', seat: p.seat, target: t });
      }
      if (p.roleId === 'dictator' && rng() < 0.15) {
        const t = pick(rng, s.state.players.filter((x) => x.alive && x.seat !== p.seat).map((x) => x.seat));
        run({ kind: 'coup', seat: p.seat, target: t });
        answerPrompts();
      }
    }
    if (isOver()) break;
    for (let v = 0; v < 6 && !isOver(); v++) {
      const tied = s.revote ?? [];
      const who = voters(s.state, tied);
      const targets = tied.length ? tied : s.state.players.filter((x) => x.alive).map((x) => x.seat);
      const votes = who.map((voter) => ({ voter, target: pick(rng, targets.filter((t) => t !== voter).length ? targets.filter((t) => t !== voter) : targets) }));
      const out = run({ kind: 'vote', votes });
      if (out === 'noVoteToday' || out === 'alreadyVoted') break;
      if (typeof out === 'string') {
        note('voteRefused', `day ${round + 1}: ${out} (voters ${who}, targets ${targets})`);
        break;
      }
      if (!s.revote) break;
    }
    if (!answerPrompts()) return { over: false, days: round };
    if (isOver()) break;
    const end = run({ kind: 'endDay' });
    if (typeof end === 'string') {
      note('stuckEndDay', end);
      return { over: false, days: round };
    }
  }

  if (s.state.phase.kind !== 'over') {
    const alive = s.state.players.filter((p) => p.alive);
    note('neverEnds', `40 rounds; alive: ${alive.map((p) => `${p.roleId}/${p.team}`).join(' ')}`);
    return { over: false, days: 40 };
  }
  const uses = new Map<string, number>();
  for (const e of s.log) {
    if (e.event.kind === 'nightAction') {
      const a = e.event.action as { kind: string; seat?: number; infect?: boolean; item?: string; mode?: string };
      const who = a.seat ?? -1;
      const key = `${roles[who] ?? 'pack'}:${a.kind}${a.infect ? '+infect' : ''}${a.item ? `:${a.item}` : ''}${a.mode ? `:${a.mode}` : ''}#${who}`;
      uses.set(key, (uses.get(key) ?? 0) + 1);
    }
    if (e.event.kind === 'hunterShot' || e.event.kind === 'coup' || e.event.kind === 'catScratch') {
      const key = `${roles[e.event.seat]}:${e.event.kind}#${e.event.seat}`;
      uses.set(key, (uses.get(key) ?? 0) + 1);
    }
  }
  for (const [k, v] of uses) {
    const base = k.split('#')[0]!;
    stats.maxUses.set(base, Math.max(stats.maxUses.get(base) ?? 0, v));
  }
  const res = s.state.phase.result;
  const label = res.kind === 'team' ? res.team : res.kind === 'solo' ? res.roleId : res.kind;
  stats.results.set(label, (stats.results.get(label) ?? 0) + 1);
  stats.rounds.push(s.log.filter((e) => e.event.kind === 'nightStart').length);
  // ── win sanity ──
  const result = s.state.phase.result;
  const alive = s.state.players.filter((p) => p.alive);
  if (result.kind === 'team' && result.team === 'village' && alive.some((p) => isWolf(p, getRole))) note('winWrong', `village won with a wolf alive: ${alive.map((p) => p.roleId)}`);
  if (result.kind === 'team' && result.team === 'werewolf' && !alive.some((p) => isWolf(p, getRole))) note('winWrong', 'wolves won with no wolf alive');
  // Nothing accepted after the end.
  if (typeof dispatch(s, { kind: 'endDay' }) !== 'string') note('afterOver', 'a command was accepted after game over');
  return { over: true, days: 0 };
}

function runGames(custom: boolean, games: number) {
  const findings: Finding[] = [];
  let crashes = 0;
  for (let seed = 1; seed <= games; seed++) {
    try {
      play(custom ? 100000 + seed : seed, findings, custom);
    } catch {
      crashes++;
    }
  }
  return { findings, crashes };
}

test.each([
  ['random games', false, GAMES],
  ['Custom-mode games (lopsided decks, up to 50 players)', true, Math.ceil(GAMES / 2)],
] as const)('%s show no contradictions', (_name, custom, games) => {
  const { findings, crashes } = runGames(custom, games);
  const byKind = new Map<string, Finding[]>();
  for (const f of findings) byKind.set(f.kind, [...(byKind.get(f.kind) ?? []), f]);
  const report = [...byKind.entries()]
    .map(([k, fs]) => `${k}: ${fs.length}\n${[...new Set(fs.map((f) => `  seed ${f.seed}: ${f.detail}`))].slice(0, 6).join('\n')}`)
    .join('\n');
  if (process.env.SIM_REPORT) {
    const nights = stats.rounds.sort((a, b) => a - b);
    console.log(
      `games ${games}, crashes ${crashes}\n${report}\n` +
        `results ${JSON.stringify(Object.fromEntries(stats.results))}\nnights: median ${nights[nights.length >> 1]}, max ${nights[nights.length - 1]}\n` +
        `self offered: ${[...stats.selfOffered].sort().join(' ')}\n` +
        `most uses in one game: ${[...stats.maxUses].sort().map(([k, v]) => `${k}=${v}`).join(' ')}`,
    );
  }
  expect(report).toBe('');
});
