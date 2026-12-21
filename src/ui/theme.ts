/**
 * Design tokens. Mirrors the Figma file "Werewolf game" (collections Primitives / Color / Size,
 * and the text styles). Change a value here and in Figma together.
 *
 * Design pass 1 (2026-10-11), not yet copied to Figma:
 * - Cinzel is kept for titles, role names and the card mark only. Everything the narrator reads aloud
 *   or taps (options, names, announcements) is Inter, because Cinzel has no lowercase.
 * - "caps" became "label": sentence case, no wide letter spacing (easier to read, and Arabic letters
 *   must stay joined).
 * - New dusk400 for the secondary-button outline; disabled primary buttons use blood900.
 *
 * Ink-print pass (2026-12-20, chosen by the user, not yet copied to Figma): buttons look like the
 * printed engraving art. Blood-red or near-black face, black ink border with a "ledge" under it,
 * a thin gold line inside, and Cinzel labels (button labels are short, so Cinzel stays readable).
 * Long text the narrator reads aloud stays Inter.
 */
import { Platform, type TextStyle } from 'react-native';

const primitives = {
  /** Ink lines of the printed art: button borders and ledges. */
  ink1000: '#12030A',
  /** From the inked artwork: the wine of the night sky, and the brown ink of the engraving. */
  wine800: '#4A0A10',
  umber800: '#3A1D1C',
  umber500: '#6E4A38',
  ink950: '#12121A',
  ink900: '#161616',
  ink850: '#222233',
  ink800: '#2A2A2A',
  ink700: '#303030',
  blood900: '#4A111A',
  blood800: '#711A1F',
  blood700: '#931515',
  blood600: '#CB3530',
  dusk500: '#474B6B',
  dusk400: '#6E7299',
  sand500: '#B89B6D',
  sand200: '#E6D3A3',
  grey500: '#555555',
  grey300: '#9A9AA8',
  white: '#FFFFFF',
  /** Dawn and day skies (2026-12-20, option A chosen by the user): a sunrise, then warm brown daylight. */
  plum900: '#3A1424',
  ember700: '#7A2E2A',
  amber500: '#C2683A',
  dusk950: '#2A1A1E',
  dusk980: '#161114',
  bark700: '#5A3A26',
  bark800: '#3A2620',
  bark900: '#221814',
  bark950: '#1A1310',
  /** Boxes and player tiles under the dawn and day skies. */
  bark850: '#2A1C17',
  bark600: '#4A3328',
};

export const color = {
  bgApp: primitives.ink950,
  bgSurface: primitives.ink700,
  bgCard: primitives.dusk500,
  bgSecondary: primitives.ink900,
  bgSecondaryPressed: primitives.ink850,
  accent: primitives.blood600,
  accentPressed: primitives.blood700,
  accentDeep: primitives.blood800,
  accentDarkest: primitives.blood900,
  selected: primitives.sand500,
  dead: primitives.grey500,
  textPrimary: primitives.white,
  textMuted: primitives.grey300,
  textAccent: primitives.blood600,
  textGold: primitives.sand200,
  textOnAccent: primitives.white,
  textDisabled: primitives.grey500,
  border: primitives.ink800,
  /** Outline of secondary buttons (4.0:1 against bgApp). */
  borderStrong: primitives.dusk400,
  /** Primary button that cannot be pressed yet (label stays readable: textMuted on it is 5.4:1). */
  accentDisabled: primitives.blood900,
  /** Ink-print buttons: face, pressed face, ink border, inner gold line, secondary outline. */
  buttonFace: primitives.blood700,
  buttonFacePressed: primitives.blood800,
  buttonInk: primitives.ink1000,
  buttonGoldLine: primitives.sand500,
  buttonOutline: primitives.sand500,
  /** Role cards (2026-12-20): wine back with a gold frame; parchment face with brown ink and a team band. */
  cardBack: primitives.wine800,
  cardFrame: primitives.sand500,
  cardFace: primitives.sand200,
  cardInk: primitives.umber800,
  cardDots: primitives.umber500,
  teamWerewolf: primitives.blood700,
  teamVillage: primitives.umber800,
  teamNeutral: primitives.dusk500,
  /** The warm glow around the sun. */
  sunGlow: primitives.amber500,
  /** Under the dawn and day skies, boxes and player tiles are warm brown instead of the night's grey. */
  warmSurface: primitives.bark850,
  warmBorder: primitives.bark600,
  warmDeep: primitives.bark950,
};

/** Background of the dawn and day screens, top to bottom (offsets 0–1). Night stays color.bgApp. */
export const sky: Record<'dawn' | 'day', { offset: number; color: string }[]> = {
  dawn: [
    { offset: 0, color: primitives.plum900 },
    { offset: 0.1, color: primitives.ember700 },
    { offset: 0.2, color: primitives.amber500 },
    { offset: 0.42, color: primitives.dusk950 },
    { offset: 1, color: primitives.dusk980 },
  ],
  day: [
    { offset: 0, color: primitives.bark700 },
    { offset: 0.28, color: primitives.bark800 },
    { offset: 0.6, color: primitives.bark900 },
    { offset: 1, color: primitives.bark950 },
  ],
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, x2: 32 };
export const radius = { xs: 4, sm: 10, md: 16, full: 999 };

/**
 * The Arabic partner of each font (2026-12-21): Cinzel and Inter have no Arabic letters.
 * El Messiri for titles and names, IBM Plex Sans Arabic for everything read aloud.
 */
export const ARABIC_FONT: Record<string, string> = {
  Cinzel_700Bold: 'ElMessiri_700Bold',
  Cinzel_900Black: 'ElMessiri_700Bold',
  Inter_400Regular: 'IBMPlexSansArabic_400Regular',
  Inter_500Medium: 'IBMPlexSansArabic_500Medium',
  Inter_700Bold: 'IBMPlexSansArabic_700Bold',
};

/** Browsers take each letter from the first font that has it; native apps switch in AppText.tsx. */
const family = (name: string) => (Platform.OS === 'web' ? `${name}, ${ARABIC_FONT[name]}` : name);

/** Font family names as loaded in app/_layout.tsx. */
export const font = {
  display: family('Cinzel_700Bold'),
  /** The home screen's big title only. */
  displayBlack: family('Cinzel_900Black'),
  body: family('Inter_400Regular'),
  bodyMedium: family('Inter_500Medium'),
  bodyBold: family('Inter_700Bold'),
};

/** The Figma text styles. Letter spacing in Figma is a percentage of the font size. */
const ls = (percent: number, size: number) => (percent * size) / 100;

export const text: Record<
  'title' | 'heading' | 'option' | 'card' | 'label' | 'body' | 'small' | 'buttonLarge' | 'buttonMedium',
  TextStyle
> = {
  title: { fontFamily: font.display, fontSize: 40, letterSpacing: ls(-4, 40) },
  heading: { fontFamily: font.display, fontSize: 28, letterSpacing: ls(-2, 28) },
  option: { fontFamily: font.bodyMedium, fontSize: 18, lineHeight: 26 },
  card: { fontFamily: font.display, fontSize: 13, letterSpacing: ls(6, 13) },
  label: { fontFamily: font.bodyMedium, fontSize: 15, lineHeight: 22 },
  body: { fontFamily: font.body, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: font.body, fontSize: 14, lineHeight: 20 },
  buttonLarge: { fontFamily: font.display, fontSize: 19, letterSpacing: ls(5, 19) },
  buttonMedium: { fontFamily: font.display, fontSize: 16, letterSpacing: ls(5, 16) },
};

/** Minimum touch target (one-handed use in the dark). */
export const touch = 48;
