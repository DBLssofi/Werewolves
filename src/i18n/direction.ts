/** Right-to-left languages, and texts whose shape depends on the language. */
import i18n from 'i18next';

export const isRtl = (language: string | undefined = i18n.language) => language === 'ar' || language === 'ar-DZ';

/**
 * Names in a row: "Adam, Bella". In Arabic each name is kept apart (Unicode isolates), so that names in Latin
 * letters still follow each other from right to left.
 */
export function joinNames(names: string[]): string {
  const apart = isRtl() ? names.map((n) => `\u2068${n}\u2069`) : names;
  return apart.join(i18n.t('common.listSeparator'));
}

/** A balance score with its sign in front: "+7". In Arabic the sign would otherwise jump behind the number. */
export function signed(score: number): string {
  const s = score > 0 ? `+${score}` : String(score);
  return isRtl() ? `\u2066${s}\u2069` : s;
}

/** The letter a role without a picture shows in its seal. Arabic names skip the article: every one starts with it. */
export function initial(name: string): string {
  return name.replace(/^ال(?=[\u0600-\u06FF]{2})/, '').charAt(0);
}
