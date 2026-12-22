/**
 * A role card in the inked style (approved mockup "A: parchment", 2026-12-20).
 * Back: wine red with printed dots, a double gold frame, the blood moon and the card mark. All backs are identical.
 * Face: an old printed playing card: parchment, brown ink frames, a round seal, and the role's name on a band
 * coloured by the card's team, with the team written underneath.
 * The seal shows the role's inked portrait in its own frame (`rolePictures`), part of it breaking out of the frame;
 * roles without a picture yet show the name's first letter in a plain seal.
 * Everything is drawn on a 210-wide grid and scaled, so both sizes look the same.
 */
import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { Team } from '@/engine/types';
import { initial, isRtl } from '@/i18n/direction';
import { Text } from './AppText';
import { Halftone } from './Halftone';
import { PICTURE_TO_FRAME, rolePictures } from './rolePictures';
import { color, font } from './theme';

const moonImage = require('../../assets/images/moon.png');

const SIZES = { small: { w: 100, h: 136 }, large: { w: 220, h: 300 } };
const GRID = 210;
const band: Record<Team, string> = { werewolf: color.teamWerewolf, village: color.teamVillage, neutral: color.teamNeutral };
/** Dots on the back: the night sky's darkest ink. Artwork colour, not an interface token. */
const backDots = '#1A0306';

export function RoleCard(props: {
  face: 'back' | 'revealed';
  /** The role's id, for its picture. */
  roleId?: string;
  /** A picture instead of the role's portrait, framed and cut out in the same way (rolePictures.ts). */
  picture?: ImageSourcePropType;
  roleName?: string;
  team?: Team;
  onPress?: () => void;
  size?: 'small' | 'large';
  /** A width of its own instead of a size (the language cards). */
  width?: number;
  /** The line under the name, instead of the team. */
  footer?: string;
  label?: string;
}) {
  const { w, h } = props.width ? { w: props.width, h: Math.round((props.width * 300) / 220) } : SIZES[props.size ?? 'small'];
  const k = w / GRID;
  const shell: ViewStyle = {
    width: w,
    height: h,
    borderRadius: Math.max(4, 6 * k),
    borderWidth: 2,
    borderColor: color.buttonInk,
    overflow: 'hidden',
    backgroundColor: props.face === 'back' ? color.cardBack : color.cardFace,
  };
  const body = props.face === 'back' ? <Back k={k} /> : <Face k={k} name={props.roleName ?? ''} team={props.team} roleId={props.roleId} picture={props.picture} footer={props.footer} />;

  if (!props.onPress) {
    return (
      <View style={[shell, { borderBottomWidth: 5 }]} accessible={props.face === 'revealed'} accessibilityLabel={props.roleName}>
        {body}
      </View>
    );
  }
  // Like the buttons: the card rests on an ink ledge and sinks onto it when pressed.
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={({ pressed }) => [shell, { borderBottomWidth: pressed ? 2 : 5 }, pressed && { transform: [{ translateY: 3 }] }]}
    >
      {body}
    </Pressable>
  );
}

function Back({ k }: { k: number }) {
  const { t } = useTranslation();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const moon = GRID * 0.52 * k;
  const glow = moon * 1.5;
  const inset = Math.max(4, 9 * k);
  return (
    <>
      <Halftone color={backDots} opacity={0.6} cell={3.4} radius={0.9} />
      <View style={[styles.fill, { margin: inset, borderWidth: 1.5, borderColor: color.cardFrame, borderRadius: 3 }]}>
        <View style={[styles.fill, { margin: 2.5, borderWidth: 1, borderColor: color.cardFrame, borderRadius: 2, opacity: 0.55 }]} />
      </View>
      <View style={[styles.fill, { alignItems: 'center', top: '44%', marginTop: -glow / 2 }]} pointerEvents="none">
        <View style={{ width: glow, height: glow, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={glow} height={glow} style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id={`g${uid}`} cx="50%" cy="50%" r="50%">
                <Stop offset="0.6" stopColor={color.accent} stopOpacity={0.4} />
                <Stop offset="1" stopColor={color.cardBack} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx="50%" cy="50%" r="50%" fill={`url(#g${uid})`} />
          </Svg>
          <Image source={moonImage} style={{ width: moon, height: moon }} resizeMode="contain" />
        </View>
      </View>
      <Text
        numberOfLines={1}
        style={[styles.mark, { bottom: '12%', fontSize: Math.max(7.5, 14 * k), letterSpacing: Math.max(1.2, 3 * k), color: color.cardFace }]}
      >
        {t('app.cardMark')}
      </Text>
    </>
  );
}

function Face({ k, name, team, roleId, footer, ...props }: { k: number; name: string; team?: Team; roleId?: string; picture?: ImageSourcePropType; footer?: string }) {
  const { t } = useTranslation();
  // Arabic letters are lower than Cinzel's capitals, with dots and tails below the line: larger, and never clipped.
  const arabic = isRtl();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const seal = 104 * k;
  const picture = props.picture ?? (roleId ? rolePictures[roleId] : undefined);
  /** The portrait's round frame is drawn larger than the plain seal (approved mockup: 84% of the card's width). */
  const pictureSize = 175 * k * PICTURE_TO_FRAME;
  // Long names ("FACELESS VILLAGER", "TROUBLEMAKER") shrink to fit the band: the name is measured once,
  // unseen, at full size, then drawn at the size that fits (letters differ too much in width to estimate).
  const fullSize = (arabic ? 22 : 19) * k;
  const bandWidth = (GRID - 24 - 12) * k;
  const [fullWidth, setFullWidth] = useState<number | null>(null);
  useEffect(() => setFullWidth(null), [name, k]);
  const nameSize = fullWidth ? Math.min(fullSize, (fullSize * bandWidth) / fullWidth) : fullSize;
  const nameStyle = { fontFamily: font.displayBlack, letterSpacing: nameSize / 19, color: color.cardFace };
  return (
    <>
      {/* Aged paper: darker towards the edges. */}
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={`p${uid}`} cx="50%" cy="40%" rx="70%" ry="70%">
            <Stop offset="0.5" stopColor={color.cardFrame} stopOpacity={0} />
            <Stop offset="1" stopColor={color.cardFrame} stopOpacity={0.55} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#p${uid})`} />
      </Svg>
      <View style={[styles.fill, { margin: 8 * k, borderWidth: 2, borderColor: color.cardInk, borderRadius: 3 }]} />
      <View style={[styles.fill, { margin: 12 * k, borderWidth: 1, borderColor: color.cardInk, borderRadius: 2, opacity: 0.6 }]} />
      {picture ? (
        <View style={[styles.fill, { alignItems: 'center', top: '40%', marginTop: -pictureSize / 2 }]} pointerEvents="none">
          <Image source={picture} style={{ width: pictureSize, height: pictureSize }} resizeMode="contain" />
        </View>
      ) : (
        <View style={[styles.fill, { alignItems: 'center', top: '40%', marginTop: -seal / 2 }]}>
          <View
            style={{
              width: seal,
              height: seal,
              borderRadius: seal / 2,
              borderWidth: 2,
              borderColor: color.cardInk,
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Halftone color={color.cardDots} opacity={0.55} cell={4} radius={1} />
            <Text style={{ fontFamily: font.displayBlack, fontSize: 50 * k, color: color.cardInk }}>{initial(name)}</Text>
          </View>
        </View>
      )}
      <View
        style={{
          position: 'absolute',
          left: 12 * k,
          right: 12 * k,
          bottom: 46 * k,
          height: 30 * k,
          backgroundColor: team ? band[team] : color.cardInk,
          borderTopWidth: 2,
          borderBottomWidth: 2,
          borderColor: color.buttonInk,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text numberOfLines={1} style={[nameStyle, { fontSize: nameSize, opacity: fullWidth ? 1 : 0 }, arabic && { lineHeight: 26 * k, overflow: 'visible' }]}>
          {name}
        </Text>
      </View>
      <View style={styles.measure} pointerEvents="none" aria-hidden>
        <Text style={[nameStyle, { fontSize: fullSize, letterSpacing: k }]} onLayout={(e) => setFullWidth(e.nativeEvent.layout.width)}>
          {name}
        </Text>
      </View>
      {footer ? (
        <Text style={[styles.mark, { bottom: (arabic ? 13 : 16) * k, fontSize: 14 * k, letterSpacing: k, color: color.cardInk }]}>{footer}</Text>
      ) : (
        team && (
          <Text style={[styles.mark, { bottom: (arabic ? 14 : 18) * k, fontSize: arabic ? Math.max(9, 15 * k) : Math.max(7, 10 * k), letterSpacing: 3 * k, color: color.cardInk }]}>
            {t(`card.team.${team}`).toUpperCase()}
          </Text>
        )
      )}
    </>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, bottom: 0, start: 0, end: 0 },
  /** Off-card, unseen: room for any name on one line, so its natural width can be read. */
  measure: { position: 'absolute', top: 0, left: 0, width: 2000, flexDirection: 'row', alignItems: 'flex-start', opacity: 0 },
  mark: { position: 'absolute', start: 0, end: 0, textAlign: 'center', fontFamily: font.display },
});
