/**
 * Decks the narrator saves in Custom mode, kept on the phone only (AsyncStorage).
 * The list logic is plain functions so it can be tested without a phone.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import type { RoleCount } from '@/engine/types';

export const DECKS_KEY = 'bloodmoon.savedDecks';
export const MAX_NAME = 24;

export interface SavedDeck {
  name: string;
  roles: RoleCount[];
}

/** Read the stored list; anything damaged is dropped rather than crashing the screen. */
export function parseDecks(text: string | null): SavedDeck[] {
  if (!text) return [];
  try {
    const raw: unknown = JSON.parse(text);
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (d): d is SavedDeck =>
        !!d &&
        typeof d.name === 'string' &&
        d.name.trim() !== '' &&
        Array.isArray(d.roles) &&
        d.roles.every((r: RoleCount) => r && typeof r.roleId === 'string' && Number.isInteger(r.count) && r.count > 0),
    );
  } catch {
    return [];
  }
}

/** Add a deck; a deck with the same name (any case) is replaced. Newest first. */
export function addDeck(list: readonly SavedDeck[], name: string, roles: readonly RoleCount[]): SavedDeck[] {
  const clean = name.trim().slice(0, MAX_NAME);
  if (!clean) return [...list];
  const deck = { name: clean, roles: roles.filter((r) => r.count > 0).map((r) => ({ ...r })) };
  return [deck, ...list.filter((d) => d.name.toLowerCase() !== clean.toLowerCase())];
}

export function removeDeck(list: readonly SavedDeck[], name: string): SavedDeck[] {
  return list.filter((d) => d.name !== name);
}

/** The saved decks, loaded once, with save and delete that write straight back to the phone. */
export function useSavedDecks() {
  const [decks, setDecks] = useState<SavedDeck[]>([]);
  useEffect(() => {
    AsyncStorage.getItem(DECKS_KEY)
      .then((text) => setDecks(parseDecks(text)))
      .catch(() => undefined);
  }, []);
  const write = useCallback((next: SavedDeck[]) => {
    setDecks(next);
    AsyncStorage.setItem(DECKS_KEY, JSON.stringify(next)).catch(() => undefined);
  }, []);
  return {
    decks,
    save: (name: string, roles: readonly RoleCount[]) => write(addDeck(decks, name, roles)),
    remove: (name: string) => write(removeDeck(decks, name)),
  };
}
