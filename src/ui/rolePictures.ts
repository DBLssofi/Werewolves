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
  avenger_wolf: require('../../assets/images/roles/avenger_wolf.webp'),
  devil_wolf: require('../../assets/images/roles/devil_wolf.webp'),
  dream_wolf: require('../../assets/images/roles/dream_wolf.webp'),
  mystic_wolf: require('../../assets/images/roles/mystic_wolf.webp'),
  parrot_wolf: require('../../assets/images/roles/parrot_wolf.webp'), // the Echo Wolf
  shadow_wolf: require('../../assets/images/roles/shadow_wolf.webp'),
  sneaky_wolf: require('../../assets/images/roles/sneaky_wolf.webp'),
  lonely_wolf: require('../../assets/images/roles/lonely_wolf.webp'),
  minion: require('../../assets/images/roles/minion.webp'),
  apprentice_seer: require('../../assets/images/roles/apprentice_seer.webp'),
  beholder: require('../../assets/images/roles/beholder.webp'),
  aura_seer: require('../../assets/images/roles/aura_seer.webp'),
  pi: require('../../assets/images/roles/pi.webp'),
  lycan: require('../../assets/images/roles/lycan.webp'),
  mason: require('../../assets/images/roles/mason.webp'),
  little_girl: require('../../assets/images/roles/little_girl.webp'),
  bear: require('../../assets/images/roles/bear.webp'),
  owl: require('../../assets/images/roles/owl.webp'),
  prince: require('../../assets/images/roles/prince.webp'),
  musketeer: require('../../assets/images/roles/musketeer.webp'),
  bodyguard: require('../../assets/images/roles/bodyguard.webp'),
  knight: require('../../assets/images/roles/knight.webp'),
  forger: require('../../assets/images/roles/forger.webp'),
  priest: require('../../assets/images/roles/priest.webp'),
  warden: require('../../assets/images/roles/warden.webp'),
  wise: require('../../assets/images/roles/wise.webp'),
  diseased: require('../../assets/images/roles/diseased.webp'),
  hero: require('../../assets/images/roles/hero.webp'),
  thug: require('../../assets/images/roles/thug.webp'),
  witcher: require('../../assets/images/roles/witcher.webp'),
  dictator: require('../../assets/images/roles/dictator.webp'),
  guest: require('../../assets/images/roles/guest.webp'),
  lawyer: require('../../assets/images/roles/lawyer.webp'),
  raven: require('../../assets/images/roles/raven.webp'),
  judge: require('../../assets/images/roles/judge.webp'),
  robber: require('../../assets/images/roles/robber.webp'),
  ghost: require('../../assets/images/roles/ghost.webp'),
  triple_face: require('../../assets/images/roles/triple_face.webp'),
  drunk: require('../../assets/images/roles/drunk.webp'),
  fool: require('../../assets/images/roles/fool.webp'),
  lady: require('../../assets/images/roles/lady.webp'),
  faceless_villager: require('../../assets/images/roles/faceless_villager.webp'),
  doppelganger: require('../../assets/images/roles/doppelganger.webp'),
  rat: require('../../assets/images/roles/rat.webp'),
  cat: require('../../assets/images/roles/cat.webp'),
  sheep: require('../../assets/images/roles/sheep.webp'),
};

/** How much bigger the whole picture is than its round frame. */
export const PICTURE_TO_FRAME = 1.3;
