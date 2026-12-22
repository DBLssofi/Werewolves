/**
 * Where to go when a page was opened without what it needs: a reload, or an address opened directly, empties
 * the app's memory. A game is still saved on the phone; an unfinished deal is not.
 */
import type { Href } from 'expo-router';
import type { Deal } from '@/engine/deal';
import type { Session } from '@/packs/werewolves/session';
import { routeFor } from './routeFor';

interface Memory {
  /** The phone's storage has been read, so `saved` can be trusted. */
  savedRead: boolean;
  session: Session | null;
  saved: Session | null;
  deal: Deal | null;
}

/** The screen to go to (resuming the saved game first or not), or null to stay on this page. */
export function restoreRoute(path: string, { savedRead, session, saved, deal }: Memory): { resume: boolean; to: Href } | null {
  if (!savedRead) return null;
  if (path.startsWith('/game/') && !session) return saved ? { resume: true, to: routeFor(saved) } : { resume: false, to: '/' };
  if ((path === '/deal' || path === '/review') && !deal) return { resume: false, to: '/' };
  return null;
}
