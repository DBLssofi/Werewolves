/** DBLS, the guide: one inked picture per mood (2026-12-22). `idle` is the one on his round button. */
import type { ImageSourcePropType } from 'react-native';

export const dblsPictures = {
  wave: require('../../assets/images/dbls/wave.webp') as ImageSourcePropType,
  point: require('../../assets/images/dbls/point.webp') as ImageSourcePropType,
  open: require('../../assets/images/dbls/open.webp') as ImageSourcePropType,
  think: require('../../assets/images/dbls/think.webp') as ImageSourcePropType,
  wink: require('../../assets/images/dbls/wink.webp') as ImageSourcePropType,
  stop: require('../../assets/images/dbls/stop.webp') as ImageSourcePropType,
  evil: require('../../assets/images/dbls/evil.webp') as ImageSourcePropType,
  calm: require('../../assets/images/dbls/calm.webp') as ImageSourcePropType,
  shy: require('../../assets/images/dbls/shy.webp') as ImageSourcePropType,
  whisper: require('../../assets/images/dbls/whisper.webp') as ImageSourcePropType,
  shout: require('../../assets/images/dbls/shout.webp') as ImageSourcePropType,
  laugh: require('../../assets/images/dbls/laugh.webp') as ImageSourcePropType,
  shock: require('../../assets/images/dbls/shock.webp') as ImageSourcePropType,
  sad: require('../../assets/images/dbls/sad.webp') as ImageSourcePropType,
  proud: require('../../assets/images/dbls/proud.webp') as ImageSourcePropType,
  scared: require('../../assets/images/dbls/scared.webp') as ImageSourcePropType,
  idle: require('../../assets/images/dbls/idle.webp') as ImageSourcePropType,
};

/** DBLS making the silent signs the narrator needs at night (2026-12-23), and holding up the mayor's crown. */
export const signPictures = {
  claw: require('../../assets/images/dbls/claw.webp') as ImageSourcePropType,
  bite: require('../../assets/images/dbls/bite.webp') as ImageSourcePropType,
  thumbUp: require('../../assets/images/dbls/thumbUp.webp') as ImageSourcePropType,
  thumbDown: require('../../assets/images/dbls/thumbDown.webp') as ImageSourcePropType,
  crossed: require('../../assets/images/dbls/crossed.webp') as ImageSourcePropType,
  palm: require('../../assets/images/dbls/palm.webp') as ImageSourcePropType,
  fist: require('../../assets/images/dbls/fist.webp') as ImageSourcePropType,
};
export type Sign = keyof typeof signPictures;
export const crownPicture = require('../../assets/images/dbls/crown.webp') as ImageSourcePropType;

export type DblsFace = keyof typeof dblsPictures;

export const isDblsFace = (x: string): x is DblsFace => x in dblsPictures;

/** Where the hair starts in each picture (0 = top edge), so that his head sits the same way in the round frame. */
export const HEAD_TOP: Record<DblsFace, number> = {
  wave: 0.144,
  point: 0.144,
  open: 0.144,
  think: 0.146,
  wink: 0.143,
  stop: 0.090,
  evil: 0.095,
  calm: 0.092,
  shy: 0.100,
  whisper: 0.144,
  shout: 0.129,
  laugh: 0.098,
  shock: 0.097,
  sad: 0.099,
  proud: 0.067,
  scared: 0.092,
  idle: 0.062,
};
