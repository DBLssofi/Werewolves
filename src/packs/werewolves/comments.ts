/**
 * What DBLS, the guide, notices for the narrator: which remark fits the newest log entry, if any.
 * Only for the narrator's eyes, never read aloud. The remarks describe choices, not outcomes: a protection or a
 * later power can still change what happens. This file only reads the game; it never changes it.
 */
import { isWolf, living, type GameState, type Player } from '@/engine/state';
import type { NightAction } from './nightActions';
import { getRole } from './roles';
import { momentOf, type ActionResult, type Session } from './session';

export const COMMENTS = {
  loversCross: 'evil',
  loversWolves: 'laugh',
  loversSame: 'wink',
  infect: 'scared',
  packCat: 'laugh',
  packCursed: 'evil',
  packDiseased: 'laugh',
  packPrince: 'wink',
  packSeer: 'shock',
  girlCaught: 'sad',
  seerFound: 'proud',
  seerFooled: 'evil',
  seerLycan: 'sad',
  mysticFound: 'scared',
  poisonWolf: 'proud',
  poisonFriend: 'shock',
  strikeWolf: 'proud',
  strikeFriend: 'shock',
  loneBetrayal: 'evil',
  trapWolf: 'laugh',
  visitWolf: 'scared',
  paralyseSelf: 'evil',
  jailSeer: 'sad',
  faceWolf: 'shock',
  marryWolf: 'shock',
  fatherWolf: 'think',
  clientWolf: 'laugh',
  cultClose: 'scared',
  plagueClose: 'scared',
  villageWall: 'laugh',
  dawnNobody: 'wink',
  dawnMany: 'shock',
  lastWolf: 'think',
  wolvesClose: 'scared',
} as const;

export type CommentId = keyof typeof COMMENTS;

export interface Comment {
  id: CommentId;
  /** Seats for the {{actor}} and {{target}} names in the text. */
  actor?: number;
  target?: number;
  /** The log entry it is about, so that a remark is made once per game. */
  at: number;
}

type Remark = Omit<Comment, 'at'>;

/** A wolf in the narrator's eyes: also one whose team is now the Lovers. */
export const wolfish = (p: Player | undefined): boolean => !!p && (isWolf(p, getRole) || (p.team === 'lovers' && p.memory['loverTeam'] === 'werewolf'));
export const friend = (p: Player | undefined): boolean => !!p && !wolfish(p) && getRole(p.roleId).team === 'village';

function onAction(state: GameState, a: NightAction, r: ActionResult): Remark | null {
  if (r.failed) return null;
  const actor = 'seat' in a ? a.seat : undefined;
  const target = 'target' in a ? a.target : undefined;
  const t = target === undefined ? undefined : state.players[target];
  const say = (id: CommentId): Remark => ({ id, actor, target });
  switch (a.kind) {
    case 'bind': {
      const [x, y] = [state.players[a.a], state.players[a.b]];
      if (x?.team === 'lovers') return { id: 'loversCross', actor: a.a, target: a.b };
      if (wolfish(x) && wolfish(y)) return { id: 'loversWolves', actor: a.a, target: a.b };
      // Two neutral players each have their own goal: nothing to say about their team.
      return x?.team === 'village' ? { id: 'loversSame', actor: a.a, target: a.b } : null;
    }
    case 'packVictim':
      // Settled at once: about the player who really became a wolf (a swap or the Knight can move it).
      if (a.infect) return typeof r.told === 'number' ? { id: 'infect', target: r.told } : null;
      if (t?.abilitiesRemoved) return null;
      if (t?.roleId === 'cat') return say('packCat');
      if (t?.roleId === 'cursed') return say('packCursed');
      if (t?.roleId === 'diseased') return say('packDiseased');
      if (t?.roleId === 'prince') return say('packPrince');
      if (t?.roleId === 'seer') return say('packSeer');
      return null;
    case 'littleGirlCaught':
      return say('girlCaught');
    case 'seerCheck':
      if (wolfish(t)) return say(r.answer === 'thumbDown' ? 'seerFound' : 'seerFooled');
      return t?.roleId === 'lycan' && r.answer === 'thumbDown' ? say('seerLycan') : null;
    case 'mysticCheck':
      return r.answer === 'thumbUp' ? say('mysticFound') : null;
    case 'poison':
      return wolfish(t) ? say('poisonWolf') : friend(t) ? say('poisonFriend') : null;
    case 'heroStrike':
    case 'thugStrike':
    case 'swordStrike':
      // A sword can be in a wolf's hands: then there is nothing to cheer or regret.
      if (wolfish(actor === undefined ? undefined : state.players[actor])) return null;
      return wolfish(t) ? say('strikeWolf') : friend(t) ? say('strikeFriend') : null;
    case 'loneHunt':
      return wolfish(t) ? say('loneBetrayal') : null;
    case 'setTrap':
      return wolfish(t) ? say('trapWolf') : null;
    case 'guestVisit':
      return wolfish(t) ? say('visitWolf') : null;
    case 'paralyse':
      return actor === target ? say('paralyseSelf') : null;
    case 'jail':
      return t?.roleId === 'seer' ? say('jailSeer') : null;
    case 'takeFace':
      return actor !== undefined && wolfish(state.players[actor]) ? say('faceWolf') : null;
    case 'marry':
      // From an infected husband she gets the role without the infection (Compendium): only a wolf card counts.
      return t && wolfish(t) && getRole(t.roleId).wolfCard ? say('marryWolf') : null;
    case 'chooseFather':
      return wolfish(t) ? say('fatherWolf') : null;
    case 'chooseClients': {
      const wolf = [a.a, a.b].find((s) => wolfish(state.players[s]));
      return wolf === undefined ? null : { id: 'clientWolf', actor, target: wolf };
    }
    case 'recruit':
      return living(state).filter((p) => p.seat !== actor && !p.cult).length === 1 ? say('cultClose') : null;
    case 'plague':
      return living(state).filter((p) => p.seat !== actor && p.plagueNight === null).length === 1 ? say('plagueClose') : null;
    default:
      return null;
  }
}

/** The remark for the last choice of the night, if DBLS has one. */
export function nightComment(s: Session): Comment | null {
  const at = s.log.length - 1;
  const last = s.log[at]?.event;
  const remark = last?.kind === 'nightAction' ? onAction(s.state, last.action, last.result) : null;
  return remark && { ...remark, at };
}

/** The remark for this dawn, if DBLS has one. */
export function dawnComment(s: Session): Comment | null {
  const at = s.log.map((e) => e.event.kind).lastIndexOf('dawn');
  const remark = onDawn(s);
  return remark && { ...remark, at };
}

/**
 * After the vote: the village has just executed one of its own with a power (user, 2026-12-23). Only when the card
 * was turned over: with hidden cards the screen keeps the role a secret.
 */
export function dayComment(s: Session): Comment | null {
  const moment = momentOf(s);
  if (!('day' in moment) || s.state.settings.reveal !== 'revealed') return null;
  const day = moment.day;
  const at = s.log.findIndex((e) => e.event.kind === 'execution' && 'day' in e.at && e.at.day === day);
  const event = s.log[at]?.event;
  const target = event?.kind === 'execution' ? event.deaths[0]?.seat : undefined;
  const p = target === undefined ? undefined : s.state.players[target];
  return friend(p) && p && getRole(p.roleId).seenAs.auraAbility ? { id: 'villageWall', target, at } : null;
}

function onDawn(s: Session): Remark | null {
  if (s.state.phase.kind !== 'night') return null;
  const night = s.state.phase.night;
  const tonight = s.log.filter((e) => 'night' in e.at && e.at.night === night).map((e) => e.event);
  const dawn = tonight.find((e) => e.kind === 'dawn');
  if (dawn?.kind !== 'dawn') return null;
  if (dawn.deaths.length >= 3) return { id: 'dawnMany' };
  const alive = living(s.state);
  const wolves = alive.filter(wolfish);
  // A lonely wolf or cross-team Lovers alive: the wolves can't win yet, so no countdown.
  const others = alive.length - wolves.length;
  const teamsCanWin = !alive.some((p) => p.team === 'lovers' || p.roleId === 'lonely_wolf');
  if (teamsCanWin && dawn.deaths.length > 0 && wolves.length > 0 && others - wolves.length === 1) return { id: 'wolvesClose' };
  if (dawn.deaths.some((d) => wolfish(s.state.players[d.seat])) && wolves.length === 1) return { id: 'lastWolf', target: wolves[0]?.seat };
  const attacked = tonight.some((e) => e.kind === 'nightAction' && e.action.kind === 'packVictim' && !e.action.infect);
  return dawn.deaths.length === 0 && attacked ? { id: 'dawnNobody' } : null;
}
