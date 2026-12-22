/**
 * Translations. English is the source language; every screen text lives in en.json.
 * French, Arabic and Algerian are complete (fr.json, ar.json, dz.json); German is still to come.
 * Algerian (ar-DZ) is only ever chosen by hand: an Algerian phone in Arabic starts in Arabic. A text it lacks falls back to Arabic.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import ar from './ar.json';
import dblsAr from './dbls/ar.json';
import dblsDz from './dbls/dz.json';
import dblsEn from './dbls/en.json';
import dblsFr from './dbls/fr.json';
import dz from './dz.json';
import en from './en.json';
import fr from './fr.json';

export type Language = 'en' | 'fr' | 'ar' | 'ar-DZ';

/**
 * The languages players can choose. A phone set to one of them gets it by itself (deviceLanguage).
 */
export const LANGUAGES: readonly Language[] = ['en', 'fr', 'ar', 'ar-DZ'];

/**
 * The languages on the Language screen, each written in its own language (so not translated).
 * Only those in LANGUAGES can be chosen; the others are shown as coming soon. `night` is "Good night", on the card.
 */
export const LANGUAGE_CHOICES: { code: string; name: string; night: string }[] = [
  { code: 'en', name: 'English', night: 'Good night' },
  { code: 'fr', name: 'Français', night: 'Bonne nuit' },
  { code: 'de', name: 'Deutsch', night: 'Gute Nacht' },
  { code: 'ar', name: 'العربية', night: 'ليلة سعيدة' },
  { code: 'ar-DZ', name: 'الدزيرية', night: 'تصبحو على خير' },
];

export function isAvailable(code: string): code is Language {
  return (LANGUAGES as readonly string[]).includes(code);
}

const LANGUAGE_KEY = 'blood-moon.language';

/** The phone's language if we have it, otherwise English. */
function deviceLanguage(): Language {
  for (const locale of getLocales()) {
    const code = locale.languageCode;
    if (code && isAvailable(code)) return code;
  }
  return 'en';
}

void i18n.use(initReactI18next).init({
  // DBLS, the guide, has his own file (namespace "dbls"). He only appears in the languages that have one.
  resources: { en: { translation: en, dbls: dblsEn }, fr: { translation: fr, dbls: dblsFr }, ar: { translation: ar, dbls: dblsAr }, 'ar-DZ': { translation: dz, dbls: dblsDz } },
  lng: deviceLanguage(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  initAsync: false,
  returnObjects: false,
});

/** A language chosen on the Language screen wins over the phone's language. */
export async function loadSavedLanguage(): Promise<void> {
  const saved = await AsyncStorage.getItem(LANGUAGE_KEY).catch(() => null);
  if (saved && isAvailable(saved) && saved !== i18n.language) await i18n.changeLanguage(saved);
}

export async function chooseLanguage(code: Language): Promise<void> {
  await i18n.changeLanguage(code);
  await AsyncStorage.setItem(LANGUAGE_KEY, code).catch(() => undefined);
}

export default i18n;
