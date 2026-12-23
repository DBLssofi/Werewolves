/**
 * An election poster nailed to the village wall (user, 2026-12-23): "Vote for", the candidate's name, the crown.
 * `votes` is stamped on it as the voters choose.
 */
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Txt } from './kit';
import { MayorBadge } from './MayorBadge';
import { color, font, radius, space } from './theme';

export function Poster(props: { name: string; index: number; votes?: number; picked?: boolean; onPress?: () => void }) {
  const { t } = useTranslation();
  const { name, index, votes = 0, picked, onPress } = props;
  // Hung by hand: each one a little crooked.
  const tilt = ['-1.6deg', '1.3deg', '-0.8deg'][index % 3] as string;
  const size = Math.max(18, Math.min(32, 260 / Math.max(name.length, 1)));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!picked }}
      accessibilityLabel={votes > 0 ? `${name}, ${t('day.voteCount', { count: votes })}` : name}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        transform: [{ rotate: tilt }, { translateY: pressed ? 2 : 0 }],
        backgroundColor: color.cardFace,
        borderRadius: radius.xs,
        borderWidth: 2,
        borderBottomWidth: pressed ? 2 : 5,
        borderColor: picked ? color.accent : color.buttonInk,
        paddingHorizontal: space.lg,
        paddingVertical: space.xl,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
      })}
    >
      <View pointerEvents="none" style={{ position: 'absolute', top: 4, bottom: 4, start: 4, end: 4, borderRadius: 2, borderWidth: 1, borderColor: color.cardDots }} />
      {/* The nail. */}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', top: -6, left: '50%', marginLeft: -6, width: 12, height: 12, borderRadius: 6, backgroundColor: color.accentDeep, borderWidth: 2, borderColor: color.buttonInk }}
      />
      <MayorBadge size={60} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt style={{ fontFamily: font.display, fontSize: 13, lineHeight: 20, color: color.cardDots }}>{t('mayor.voteFor').toUpperCase()}</Txt>
        <Txt numberOfLines={1} style={{ fontFamily: font.displayBlack, fontSize: size, lineHeight: size * 1.35, color: color.cardInk }}>
          {name}
        </Txt>
      </View>
      {votes > 0 && (
        <View
          style={{
            minWidth: 40,
            height: 40,
            paddingHorizontal: 6,
            borderRadius: 20,
            borderWidth: 2,
            borderColor: color.buttonInk,
            backgroundColor: color.buttonFace,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Txt style={{ fontFamily: font.displayBlack, fontSize: 18, lineHeight: 24, color: color.textGold }}>{votes}</Txt>
        </View>
      )}
    </Pressable>
  );
}
