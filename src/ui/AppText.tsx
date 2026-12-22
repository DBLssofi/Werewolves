/**
 * React Native's Text, fit for every language. In Arabic, letters are joined: no letter spacing and no slant.
 * The web app finds the Arabic letters by itself, because every font in theme.ts names an Arabic one after it;
 * native apps can't mix fonts in one text, so there the Arabic font takes over.
 * The text runs in the language's direction, not in that of its first letter ("Adam ..." in an Arabic sentence).
 */
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, Text as NativeText, type TextProps, type TextStyle } from 'react-native';
import { isRtl } from '@/i18n/direction';
import { ARABIC_FONT } from './theme';

/** El Messiri has no Algerian "ga" (qaf with three dots): a title with that letter is written in the bold reading font. */
const needsReadingFont = (node: ReactNode): boolean =>
  typeof node === 'string' ? node.includes('\u06A8') : Array.isArray(node) && node.some(needsReadingFont);
const readingFont = (family: string) => family.replace('ElMessiri_700Bold', 'IBMPlexSansArabic_700Bold');

export function Text(props: TextProps) {
  const { i18n } = useTranslation();
  if (!isRtl(i18n.language)) return <NativeText {...props} />;
  const style: TextStyle = { ...StyleSheet.flatten(props.style), letterSpacing: 0, fontStyle: 'normal' };
  const swap = needsReadingFont(props.children) ? readingFont : (family: string) => family;
  // Browsers would otherwise follow the first letter, and push a name in Latin letters to the left edge.
  if (Platform.OS === 'web') {
    if (style.fontFamily) style.fontFamily = swap(style.fontFamily);
    return <NativeText {...props} {...{ dir: 'rtl' }} style={style} />;
  }
  style.writingDirection = 'rtl';
  if (style.fontFamily) style.fontFamily = swap(ARABIC_FONT[style.fontFamily] ?? style.fontFamily);
  return <NativeText {...props} style={style} />;
}
