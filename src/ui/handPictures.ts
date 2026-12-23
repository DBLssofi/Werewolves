/** Close-ups of the narrator's hand signs, in DBLS's red sleeve (user, 2026-12-23). `card` holds the game's own card back. */
import type { ImageSourcePropType } from 'react-native';

export const handPictures = {
  claw: require('../../assets/images/hands/claw.webp'),
  thumbUp: require('../../assets/images/hands/thumbUp.webp'),
  thumbDown: require('../../assets/images/hands/thumbDown.webp'),
  point: require('../../assets/images/hands/point.webp'),
  crossed: require('../../assets/images/hands/crossed.webp'),
  card: require('../../assets/images/hands/card.webp'),
  tap: require('../../assets/images/hands/tap.webp'),
} satisfies Record<string, ImageSourcePropType>;

export type Hand = keyof typeof handPictures;
