/**
 * The mayor's election (Rulebook §7; flow chosen by the user, 2026-12-23): two or three candidates, then the voters are
 * asked one by one in a random order. Most votes wins; a tie is voted again between the tied candidates; still tied,
 * one of them is drawn at random. One volunteer is mayor without a vote, and with no volunteer anyone may be drawn.
 */
import { shuffle } from '@/engine/setup';
import { living, type GameState } from '@/engine/state';
import { isParalysed } from './day';

export const MAX_CANDIDATES = 3;

/** Who may run and who may vote: every living player who can speak today (candidates vote too). */
export function electors(state: GameState): number[] {
  return living(state)
    .map((p) => p.seat)
    .filter((seat) => !isParalysed(state, seat));
}

/** The voters, in the random order they are asked. */
export const votingOrder = (state: GameState, rng: () => number = Math.random): number[] => shuffle(electors(state), rng);

/** More than three volunteers: three of them are drawn. */
export const drawCandidates = (volunteers: readonly number[], rng: () => number = Math.random): number[] =>
  shuffle(volunteers, rng).slice(0, MAX_CANDIDATES);

export const drawOne = (seats: readonly number[], rng: () => number = Math.random): number | undefined => shuffle(seats, rng)[0];

export type ElectionResult =
  | { kind: 'elected'; seat: number }
  /** First tie: vote again between these candidates only. */
  | { kind: 'revote'; tied: number[] }
  /** Tied again: one of these is drawn. */
  | { kind: 'draw'; tied: number[] };

/** `votes`: voter to candidate. Nobody's vote counts twice here: there is no mayor yet. */
export function electionResult(candidates: readonly number[], votes: Readonly<Record<number, number>>, secondRound: boolean): ElectionResult {
  const count = new Map<number, number>(candidates.map((c) => [c, 0]));
  for (const target of Object.values(votes)) if (count.has(target)) count.set(target, (count.get(target) as number) + 1);
  const most = Math.max(...count.values());
  const leaders = candidates.filter((c) => count.get(c) === most);
  if (leaders.length === 1) return { kind: 'elected', seat: leaders[0] as number };
  return { kind: secondRound ? 'draw' : 'revote', tied: leaders };
}
