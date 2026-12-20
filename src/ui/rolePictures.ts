/**
 * Inked role portraits for the card seal (2026-12-20): each is the role's portrait in its own themed frame,
 * with one part breaking out of the frame. Drawn with Gemini, framed and cut out in this project.
 * Each picture is a square: the round frame takes the middle 1/1.3 of it, the rest is room for the break.
 * Roles without a picture show the first letter of their name instead.
 */
import type { ImageSourcePropType } from 'react-native';

export const rolePictures: Partial<Record<string, ImageSourcePropType>> = {
  villager: require('../../assets/images/roles/villager.webp'),
  werewolf: require('../../assets/images/roles/werewolf.webp'),
  alpha_wolf: require('../../assets/images/roles/alpha_wolf.webp'),
  dark_wolf: require('../../assets/images/roles/dark_wolf.webp'),
  seer: require('../../assets/images/roles/seer.webp'),
  witch: require('../../assets/images/roles/witch.webp'),
  salvator: require('../../assets/images/roles/salvator.webp'),
  hunter: require('../../assets/images/roles/hunter.webp'),
};

/** How much bigger the whole picture is than its round frame. */
export const PICTURE_TO_FRAME = 1.3;
