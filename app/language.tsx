import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Animated, Platform, Pressable, StyleSheet, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { chooseLanguage, isAvailable, LANGUAGE_CHOICES } from '@/i18n';
import { RoleCard, Screen, TopBar, Txt, useEntrance } from '@/ui/kit';
import { color, font, radius, space, text } from '@/ui/theme';

/** Whose portrait is on each language's card. */
const PORTRAIT: Record<string, string> = { en: 'knight', fr: 'musketeer', de: 'forger', ar: 'seer' };
/** Algerian is a gift to the friends the game was first played with: DBLS himself, making a heart with his hands. */
const PICTURE: Record<string, ImageSourcePropType> = { 'ar-DZ': require('../assets/images/dbls/heart-card.webp') };

/** Language: one card per language, dealt on the table. Finished languages lie face up, the coming ones face down. */
export default function LanguageScreen() {
  const { t, i18n } = useTranslation();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(180, Math.floor((width - 2 * space.lg - space.lg) / 2) - 6);
  return (
    <Screen top={<TopBar title={t('language.title')} backLabel={t('common.back')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <Txt style={[text.card, { fontSize: 15 }]} tone="gold" center>
        {t('language.heading').toUpperCase()}
      </Txt>
      <View
        accessibilityRole="radiogroup"
        style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.lg, maxWidth: 2 * (cardWidth + 6) + space.lg, alignSelf: 'center' }}
      >
        {LANGUAGE_CHOICES.map(({ code, name, night }, i) => (
          <LanguageCard
            key={code}
            index={i}
            width={cardWidth}
            name={name}
            night={night}
            roleId={PORTRAIT[code]}
            picture={PICTURE[code]}
            ready={isAvailable(code)}
            selected={i18n.language === code}
            onPress={() => {
              if (isAvailable(code)) void chooseLanguage(code);
            }}
          />
        ))}
      </View>
      <Txt variant="small" tone="muted" center>
        {t('language.hint')}
      </Txt>
    </Screen>
  );
}

function LanguageCard(props: {
  index: number;
  width: number;
  name: string;
  night: string;
  roleId?: string;
  picture?: ImageSourcePropType;
  ready: boolean;
  selected: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { ready, selected, name, width } = props;
  const k = width / 210;
  const state = t(!ready ? 'language.soon' : selected ? 'language.current' : 'language.choose');
  // Dealt one after the other from above, each landing with a small turn.
  const dealt = useEntrance(420, props.index * 110);
  const tilt = props.index % 2 ? '9deg' : '-9deg';
  return (
    <Animated.View
      style={{
        opacity: dealt,
        transform: [
          { translateY: dealt.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) },
          { rotate: dealt.interpolate({ inputRange: [0, 1], outputRange: [tilt, '0deg'] }) },
        ],
      }}
    >
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={`${name}. ${state}`}
        aria-checked={selected}
        disabled={!ready}
        onPress={props.onPress}
        style={({ pressed }) => ({ alignItems: 'center', gap: space.xs, transform: [{ translateY: pressed ? 3 : 0 }] })}
      >
        <View style={[styles.frame, selected && styles.frameSelected]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={!ready && { opacity: 0.6 }}>
            {ready ? (
              <RoleCard face="revealed" width={width} roleId={props.roleId} picture={props.picture} roleName={name.toUpperCase()} team="werewolf" footer={props.night} />
            ) : (
              <>
                <RoleCard face="back" width={width} />
                {/* The name on a parchment band, over the card mark. Inter: Cinzel has no Arabic letters. */}
                <View style={[styles.band, { left: 9 * k + 2, right: 9 * k + 2, bottom: 26 * k, height: 40 * k }]}>
                  <Txt numberOfLines={1} style={{ fontFamily: font.bodyBold, fontSize: 19, color: color.cardInk }}>
                    {name}
                  </Txt>
                </View>
              </>
            )}
          </View>
          {selected && (
            <View style={styles.badge}>
              <Txt style={{ fontFamily: font.bodyBold, fontSize: 15, lineHeight: 18, color: color.cardInk }}>✓</Txt>
            </View>
          )}
        </View>
        <Txt variant="small" tone={selected ? 'gold' : 'muted'} center>
          {state}
        </Txt>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { padding: 1, borderWidth: 2, borderColor: 'transparent', borderRadius: radius.sm },
  frameSelected: {
    borderColor: color.selected,
    ...Platform.select({
      web: { boxShadow: `0 0 22px ${color.selected}66` },
      default: { shadowColor: color.selected, shadowOpacity: 0.5, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
    }),
  },
  band: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.cardFace,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: color.buttonInk,
  },
  badge: {
    position: 'absolute',
    top: -9,
    end: -9,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.selected,
    borderWidth: 2,
    borderColor: color.buttonInk,
  },
});
