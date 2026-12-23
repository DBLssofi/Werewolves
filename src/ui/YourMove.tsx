/**
 * "Your move" (user, 2026-12-23): under the words the narrator reads aloud, what their hands do. One big hand per sign,
 * with what it means: two signs side by side (the answer comes after the tap), or one beside its line.
 */
import { Image, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { FormId } from '@/packs/werewolves/callForms';
import { handPictures, type Hand } from './handPictures';
import { Txt } from './kit';
import { color, radius, space, text } from './theme';

export interface Move {
  hand: Hand;
  label: string;
}

/** The signs that go with a choice: both answers of a check, a card to show, the Thug's "now". */
export function movesFor(form: FormId | undefined, t: (key: string) => string): Move[] {
  switch (form) {
    case 'seerCheck':
      return [
        { hand: 'claw', label: t('moves.seerCheck.thumbDown') },
        { hand: 'thumbUp', label: t('moves.seerCheck.thumbUp') },
      ];
    case 'auraCheck':
    case 'piCheck':
    case 'mysticCheck':
    case 'owlCheck':
    case 'examine':
    case 'revengeGuess':
      return [
        { hand: 'thumbUp', label: t(`moves.${form}.thumbUp`) },
        { hand: 'thumbDown', label: t(`moves.${form}.thumbDown`) },
      ];
    case 'thugStrike':
      return [{ hand: 'thumbUp', label: t('moves.strike') }];
    case 'mirror':
    case 'takeFace':
      return [{ hand: 'card', label: t('moves.card') }];
    case 'steal':
      return [
        { hand: 'card', label: t('moves.stolen') },
        { hand: 'crossed', label: t('moves.stolenNot') },
      ];
    case 'foolChoose':
      return [{ hand: 'card', label: t('moves.three') }];
    default:
      return [];
  }
}

export function YourMove({ moves }: { moves: Move[] }) {
  const { t } = useTranslation();
  if (moves.length === 0) return null;
  const alone = moves.length === 1;
  return (
    <View
      style={{
        borderRadius: radius.xs,
        borderWidth: 1.5,
        borderColor: color.selected,
        backgroundColor: color.bgSecondary,
        padding: space.md,
        gap: space.sm,
      }}
    >
      <Txt style={[text.card, { fontSize: 12 }]} tone="gold">
        {t('moves.title').toUpperCase()}
      </Txt>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        {moves.map((m) => (
          <View
            key={m.hand}
            style={{
              flex: 1,
              flexDirection: alone ? 'row' : 'column',
              alignItems: 'center',
              gap: alone ? space.md : space.xs,
              borderRadius: radius.sm,
              backgroundColor: color.bgSurface,
              paddingHorizontal: space.sm,
              paddingVertical: space.sm,
            }}
          >
            <Image source={handPictures[m.hand]} style={{ width: 92, height: 92 }} resizeMode="contain" accessibilityElementsHidden importantForAccessibility="no" />
            <Txt variant={alone ? 'option' : 'small'} tone="gold" center={!alone} style={alone ? { flex: 1 } : undefined}>
              {m.label}
            </Txt>
          </View>
        ))}
      </View>
    </View>
  );
}
