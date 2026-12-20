/**
 * The How to play chapters, in reading order, with their pictures.
 * For now each chapter borrows a role portrait; its own inked picture (same round-frame style) replaces it later.
 */
import type { ImageSourcePropType } from 'react-native';
import { rolePictures } from './rolePictures';

export const RULE_CHAPTERS = ['game', 'teams', 'night', 'day', 'mayor', 'table'] as const;
export type RuleChapter = (typeof RULE_CHAPTERS)[number];

export const rulePictures: Record<RuleChapter, ImageSourcePropType | undefined> = {
  game: rolePictures.villager,
  teams: rolePictures.werewolf,
  night: rolePictures.seer,
  day: rolePictures.hunter,
  mayor: rolePictures.salvator,
  table: rolePictures.witch,
};

/** One block of a chapter, as written in the translation file. */
export type RuleSection = {
  heading?: string;
  body?: string;
  points?: string[];
  /** The points are steps in order (numbered), not a plain list. */
  numbered?: boolean;
  signs?: { sign: string; meaning: string }[];
};
