/**
 * A test table: plays a scripted game through `dispatch`, call by call, the way the screens do.
 * Seats are the positions in the role list. Each night takes a plan: for each call (role ID, "pack" or
 * "swordHolder"), the choices to enter. A planned choice the game refuses, or a call that never comes,
 * fails the test, so a script also proves who was woken and who was offered a choice.
 */
import { isWolf, type WinResult } from '@/engine/state';
import { DEFAULT_SETTINGS, type GameSettings } from '@/engine/types';
import type { Announcement } from '../dawn';
import { toAction, type FormId } from '../callForms';
import { voters } from '../day';
import { getRole } from '../roles';
import { callKey, currentCalls, dispatch, newSession, type ActionResult, type Command, type Session } from '../session';
import { witchSees } from '../nightActions';
import { gameOf } from './fixtures';

export interface Act {
  form: FormId;
  picks: number[];
  role?: string;
  /** Only for this holder (when two players answer the same call, e.g. a Doppelganger's copy). */
  by?: number;
}

/** One choice: a form and its targets. */
export const a = (form: FormId, ...picks: number[]): Act => ({ form, picks });
/** The same, entered only for one holder of the call. */
export const by = (seat: number, act: Act): Act => ({ ...act, by: seat });

export interface CallSeen {
  callId: string;
  acting: number[];
  crossed: number[];
  restriction?: string;
}

export interface NightReport {
  night: number;
  calls: CallSeen[];
  /** The answers shown, by call ID, in order. */
  results: Record<string, ActionResult[]>;
  /** Who the Witch was shown before dawn (null = crossed arms). */
  witchShown: number | null;
  deaths: number[];
  announcements: Announcement[];
}

export class Table {
  s: Session;

  constructor(roles: string[], settings: Partial<GameSettings> = {}) {
    this.s = newSession({ ...gameOf(roles), settings: { ...DEFAULT_SETTINGS, ...settings } });
  }

  /** Run a command; a refusal fails the test. */
  run(c: Command): this {
    const out = dispatch(this.s, c);
    if (typeof out === 'string') throw new Error(`${c.kind} refused: ${out} (${JSON.stringify(c)})`);
    this.s = out;
    return this;
  }

  /** Run a command and return the refusal reason, or "ok". */
  attempt(c: Command): string {
    const out = dispatch(this.s, c);
    if (typeof out === 'string') return out;
    this.s = out;
    return 'ok';
  }

  mayor(seat: number | null): this {
    return this.run({ kind: 'setMayor', seat, how: 'elected' });
  }

  night(plan: Record<string, Act[]> = {}): NightReport {
    const left = new Map(Object.entries(plan).map(([k, v]) => [k, [...v]]));
    const night = this.s.night!.night;
    const seen = new Map<string, CallSeen>();
    const reachedIds = new Set<string>();
    const results: Record<string, ActionResult[]> = {};
    for (let guard = 0; guard < 300; guard++) {
      const todo: { key: string; callId: string; seat: number | undefined; acting: boolean; woken: number[]; restriction?: string }[] = [];
      const now = currentCalls(this.s);
      // A call that is gone before the narrator reaches it (its holder was robbed, blocked for good...) never woke anyone.
      for (const [id] of seen) if (!reachedIds.has(id) && !now.some((c) => `${c.step}:${c.callId}` === id)) seen.delete(id);
      for (const call of now) {
        // Who the call wakes, as it stands when the narrator reaches it (earlier calls tonight can block or move roles).
        const id = `${call.step}:${call.callId}`;
        const reached = [callKey(call), ...[...call.acting, ...call.crossed].map((x) => callKey(call, x))].some((k) => this.s.nightDone.includes(k));
        if (reached) reachedIds.add(id);
        else seen.set(id, { callId: call.callId, acting: [...call.acting], crossed: [...call.crossed], restriction: call.restriction });
        if (call.aloudOnly) todo.push({ key: callKey(call), callId: call.callId, seat: undefined, acting: false, woken: [] });
        else if (call.callId === 'pack')
          todo.push({ key: callKey(call), callId: 'pack', seat: call.acting[0], acting: call.acting.length > 0, woken: [...call.acting, ...call.crossed], restriction: call.restriction });
        else {
          for (const seat of call.acting) todo.push({ key: callKey(call, seat), callId: call.callId, seat, acting: true, woken: [seat] });
          for (const seat of call.crossed) todo.push({ key: callKey(call, seat), callId: call.callId, seat, acting: false, woken: [seat] });
        }
      }
      const item = todo.find((t) => !this.s.nightDone.includes(t.key));
      if (!item) break;
      const mine = (left.get(item.callId) ?? []).filter((x) => x.by === undefined || x.by === item.seat);
      if (mine.length > 0 && (!item.acting || item.restriction === 'noKill'))
        throw new Error(`night ${night}: ${item.callId} (P${item.seat}) is woken with crossed arms, but the script has ${mine.map((m) => m.form)}`);
      if (item.acting && item.seat !== undefined) {
        for (const act of mine) {
          this.run({ kind: 'nightAction', action: toAction(act.form, item.seat, act.picks, act.role) });
          const last = this.s.log[this.s.log.length - 1]!.event;
          if (last.kind === 'nightAction') (results[item.callId] ??= []).push(last.result);
          const list = left.get(item.callId)!;
          list.splice(list.indexOf(act), 1);
        }
      }
      this.run({ kind: 'callDone', key: item.key, woken: item.woken });
    }
    const unused = [...left.entries()].filter(([, v]) => v.length > 0);
    if (unused.length) throw new Error(`night ${night}: never offered: ${unused.map(([k, v]) => `${k}:${v.map((x) => x.form)}`).join(', ')}`);
    const witchShown = witchSees(this.s.state, this.s.night!);
    this.run({ kind: 'resolveDawn' });
    const dawn = [...this.s.log].reverse().find((e) => e.event.kind === 'dawn')!.event as { deaths: { seat: number }[]; announcements: Announcement[] };
    return {
      night,
      calls: [...seen.values()],
      results,
      witchShown,
      deaths: dawn.deaths.map((d) => d.seat).sort((x, y) => x - y),
      announcements: dawn.announcements,
    };
  }

  /** Start the day (after any dawn questions are answered). */
  day(): this {
    return this.run({ kind: 'startDay' });
  }

  /** Everyone able to vote votes as given ({voter: target}); voters left out vote for `rest`. */
  vote(votes: Record<number, number>, rest?: number): this {
    const list = Object.entries(votes).map(([v, t]) => ({ voter: Number(v), target: t }));
    if (rest !== undefined) {
      const tied = this.s.revote ?? [];
      for (const p of this.s.state.players)
        if (p.alive && !tied.includes(p.seat) && !(p.seat in votes) && p.seat !== rest && this.canVote(p.seat)) list.push({ voter: p.seat, target: rest });
      // The accused votes too: for the first other living player.
      if (!(rest in votes) && this.canVote(rest)) {
        const other = this.s.state.players.find((p) => p.alive && p.seat !== rest)!.seat;
        list.push({ voter: rest, target: other });
      }
    }
    return this.run({ kind: 'vote', votes: list });
  }

  canVote(seat: number): boolean {
    return voters(this.s.state, this.s.revote ?? []).includes(seat);
  }

  endDay(): this {
    return this.run({ kind: 'endDay' });
  }

  alive(seat: number): boolean {
    return this.s.state.players[seat]!.alive;
  }

  deadSeats(): number[] {
    return this.s.state.players.filter((p) => !p.alive).map((p) => p.seat);
  }

  role(seat: number): string {
    return this.s.state.players[seat]!.roleId;
  }

  wolf(seat: number): boolean {
    return isWolf(this.s.state.players[seat]!, getRole);
  }

  winner(): WinResult | null {
    return this.s.state.phase.kind === 'over' ? this.s.state.phase.result : null;
  }

  promptKinds(): string[] {
    return this.s.prompts.map((p) => `${p.kind}:${p.seat}`);
  }

  /** Was this call woken tonight, and who acted / was shown crossed arms. */
  static call(r: NightReport, callId: string): CallSeen | undefined {
    return r.calls.find((c) => c.callId === callId);
  }
}
