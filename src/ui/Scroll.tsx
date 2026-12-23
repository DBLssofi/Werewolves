/**
 * Game screen pieces in the inked style (2026-12-20):
 * - ReadAloud: what the narrator reads to the table, on parchment like a card face, so it stands apart from
 *   the narrator's own notes.
 * - CallHeader: the role being called, with its portrait (or its first letter in a seal) and its name in Cinzel.
 * - Note: the narrator's own information (who to point at, what the Seer saw), framed in gold.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { initial } from '@/i18n/direction';
import { InfectionMark } from './InfectionMark';
import { Moon, SkyGradient, Txt, useEntrance } from './kit';
import { PICTURE_TO_FRAME, rolePictures } from './rolePictures';
import { color, font, radius, space, text } from './theme';

export function ReadAloud(props: { label?: string; lines: string[]; children?: ReactNode }) {
  return (
    <View
      style={{
        backgroundColor: color.cardFace,
        borderRadius: radius.xs,
        borderWidth: 2,
        borderBottomWidth: 4,
        borderColor: color.buttonInk,
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        gap: space.sm,
      }}
    >
      <View style={{ position: 'absolute', top: 3, bottom: 3, start: 3, end: 3, borderRadius: 2, borderWidth: 1, borderColor: color.cardDots }} />
      {props.label ? (
        <Txt style={[text.card, { fontSize: 11, color: color.cardDots }]}>{props.label.replace(/[:：]\s*$/, '').toUpperCase()}</Txt>
      ) : null}
      {props.lines.map((l, i) => (
        <Txt key={i} variant="option" style={{ color: color.cardInk }}>
          {l}
        </Txt>
      ))}
      {props.children}
    </View>
  );
}

export function CallHeader(props: { roleId?: string; title: string; size?: number }) {
  const size = props.size ?? 64;
  const picture = props.roleId ? rolePictures[props.roleId] : undefined;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        {picture ? (
          <Image source={picture} style={{ width: size * PICTURE_TO_FRAME, height: size * PICTURE_TO_FRAME }} />
        ) : (
          <View
            style={{
              width: size,
              height: size,
              borderRadius: radius.full,
              backgroundColor: color.cardFace,
              borderWidth: 2,
              borderColor: color.cardInk,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Txt style={{ fontFamily: font.displayBlack, fontSize: size * 0.42, color: color.cardInk }}>{initial(props.title)}</Txt>
          </View>
        )}
      </View>
      <Txt variant="heading" tone="gold" style={{ flex: 1 }}>
        {props.title}
      </Txt>
    </View>
  );
}

export function Note(props: { lines: string[]; tone?: 'gold' | 'primary' }) {
  return (
    <View
      style={{
        borderRadius: radius.xs,
        borderWidth: 1.5,
        borderColor: color.selected,
        backgroundColor: color.bgSecondary,
        padding: space.md,
        gap: space.xs,
      }}
    >
      {props.lines.map((l, i) => (
        <Txt key={i} variant="option" tone={props.tone ?? 'gold'}>
          {l}
        </Txt>
      ))}
    </View>
  );
}

/**
 * The top of a night call: the role's portrait glowing in front of a faint blood moon, its name underneath, and the
 * players being woken as name chips (struck through when they wake but cannot act).
 */
export function CallHero(props: {
  roleId?: string;
  title: string;
  wakeLabel?: string;
  acting: string[];
  crossed?: string[];
  /** Which of the woken players are infected: their chip carries the bite. */
  infected?: string[];
  /** One infected player is being called: the bite on the portrait, and these words. */
  infectedNote?: string;
}) {
  const size = 104;
  const picture = props.roleId ? rolePictures[props.roleId] : undefined;
  return (
    <View style={{ alignItems: 'center', gap: space.sm }}>
      <View style={{ width: 220, height: 150, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', opacity: 0.35 }} pointerEvents="none">
          <Moon size={150} />
        </View>
        {picture ? (
          <Image source={picture} style={{ width: size * PICTURE_TO_FRAME, height: size * PICTURE_TO_FRAME }} />
        ) : (
          <View
            style={{
              width: size,
              height: size,
              borderRadius: radius.full,
              backgroundColor: color.cardFace,
              borderWidth: 3,
              borderColor: color.cardInk,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Txt style={{ fontFamily: font.displayBlack, fontSize: size * 0.42, color: color.cardInk }}>{initial(props.title)}</Txt>
          </View>
        )}
        {props.infectedNote ? (
          <View style={{ position: 'absolute', end: 42, bottom: 4 }}>
            <InfectionMark size={46} />
          </View>
        ) : null}
      </View>
      <Txt variant="heading" tone="gold" center>
        {props.title}
      </Txt>
      {props.acting.length + (props.crossed?.length ?? 0) > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: space.xs }}>
          {props.wakeLabel ? (
            <Txt style={[text.card, { fontSize: 11, marginEnd: space.xs }]} tone="muted">
              {props.wakeLabel.toUpperCase()}
            </Txt>
          ) : null}
          {props.acting.map((n) => (
            <Chip key={`a${n}`} name={n} infected={props.infected?.includes(n)} />
          ))}
          {props.crossed?.map((n) => (
            <Chip key={`c${n}`} name={n} crossed infected={props.infected?.includes(n)} />
          ))}
        </View>
      )}
      {props.infectedNote ? (
        <Txt variant="small" tone="accent" center>
          {props.infectedNote}
        </Txt>
      ) : null}
    </View>
  );
}

function Chip(props: { name: string; crossed?: boolean; infected?: boolean }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
        paddingHorizontal: space.md,
        paddingVertical: 3,
        borderRadius: radius.full,
        borderWidth: 1,
        borderColor: props.crossed ? color.border : color.selected,
        backgroundColor: color.bgSecondary,
      }}
    >
      <Txt
        variant="small"
        tone={props.crossed ? 'muted' : 'primary'}
        style={[{ fontFamily: font.bodyBold }, props.crossed && { textDecorationLine: 'line-through' }]}
      >
        {props.name}
      </Txt>
      {props.infected ? <InfectionMark size={18} /> : null}
    </View>
  );
}

/**
 * Slides up once the role has chosen (or skipped): the result for the narrator, then the line that sends the role
 * back to sleep, then the button to the next call. The rest of the screen dims behind it.
 */
export function SleepSheet(props: { visible: boolean; label: string; lines: string[]; result?: ReactNode; button: ReactNode }) {
  const slide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(slide, { toValue: props.visible ? 1 : 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [props.visible, slide]);
  if (!props.visible) return null;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(5,2,6,0.72)', opacity: slide }]} />
      <Animated.View
        accessibilityViewIsModal
        style={{
          position: 'absolute',
          start: 0,
          end: 0,
          bottom: 0,
          paddingHorizontal: space.lg,
          paddingTop: space.lg,
          paddingBottom: space.lg,
          gap: space.md,
          backgroundColor: color.bgApp,
          borderTopLeftRadius: radius.md,
          borderTopRightRadius: radius.md,
          borderTopWidth: 2,
          borderColor: color.selected,
          transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [400, 0] }) }],
        }}
      >
        <View style={{ alignSelf: 'center', width: 44, height: 4, borderRadius: 2, backgroundColor: color.border }} />
        {props.result}
        <ReadAloud label={props.label} lines={props.lines} />
        {props.button}
      </Animated.View>
    </View>
  );
}

const sunImage = require('../../assets/images/sun.png');

/** The inked sun of dawn and day (made like the moon picture), with a warm glow drawn in code. */
export function Sun(props: { size?: number }) {
  const size = props.size ?? 120;
  const glow = size * 1.5;
  return (
    <View
      style={{ width: glow, height: glow, alignItems: 'center', justifyContent: 'center' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={glow} height={glow} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
            <Stop offset="0.3" stopColor={color.sunGlow} stopOpacity="0.5" />
            <Stop offset="0.65" stopColor={color.sunGlow} stopOpacity="0.15" />
            <Stop offset="1" stopColor={color.sunGlow} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={glow / 2} cy={glow / 2} r={glow / 2} fill="url(#sunGlow)" />
      </Svg>
      <Image source={sunImage} style={{ width: size, height: size }} resizeMode="contain" />
    </View>
  );
}

/**
 * Nightfall, the mirror of the sunrise: drawn over the first night screen, the day's warm sky fades to the
 * night's ink while the blood moon rises with the night's name, then the whole picture fades away. It never
 * blocks a tap, and it is skipped when the phone asks for reduced motion.
 */
export function Nightfall(props: { title: string; fromDay: boolean }) {
  const t = useEntrance(3200);
  const skyOut = t.interpolate({ inputRange: [0, 0.45], outputRange: [1, 0], extrapolate: 'clamp' });
  const rise = t.interpolate({ inputRange: [0, 0.6], outputRange: [220, 0], extrapolate: 'clamp' });
  const moonIn = t.interpolate({ inputRange: [0, 0.35], outputRange: [0, 1], extrapolate: 'clamp' });
  const words = t.interpolate({ inputRange: [0.45, 0.62], outputRange: [0, 1], extrapolate: 'clamp' });
  const all = t.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] });
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: color.bgApp, opacity: all, alignItems: 'center', justifyContent: 'center' }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {props.fromDay && (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: skyOut }]}>
          <SkyGradient phase="day" />
        </Animated.View>
      )}
      <View style={{ alignItems: 'center', gap: space.md, marginBottom: 120 }}>
        <Animated.View style={{ opacity: moonIn, transform: [{ translateY: rise }] }}>
          <Moon size={170} />
        </Animated.View>
        <Animated.View style={{ opacity: words }}>
          <Txt variant="heading" tone="gold" center>
            {props.title}
          </Txt>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/**
 * The top of dawn and day: the sun, the phase in Cinzel. At dawn the sun rises from behind a horizon (the
 * bottom of its box) while the sky warms; in the day it climbs a little higher. The title fades in after.
 */
/** `still`: the sun is already up (the next page of the same dawn), so nothing moves. */
export function PhaseHero(props: { title: string; sub?: string; sunSize?: number; rise?: 'dawn' | 'day'; still?: boolean }) {
  const size = props.sunSize ?? 120;
  const box = size * 1.5;
  const dawn = props.rise !== 'day';
  const up = useEntrance(dawn ? 2600 : 1400);
  const words = useEntrance(700, dawn ? 1500 : 500);
  const translateY = up.interpolate({ inputRange: [0, 1], outputRange: [dawn ? box * 0.7 : box * 0.2, 0] });
  const scale = up.interpolate({ inputRange: [0, 1], outputRange: [dawn ? 1.12 : 1.05, 1] });
  const opacity = up.interpolate({ inputRange: [0, 0.4, 1], outputRange: [dawn ? 0.55 : 0.7, 0.9, 1] });
  return (
    <View style={{ alignItems: 'center', gap: space.xs }}>
      <View style={{ width: box, height: box, overflow: 'hidden' }}>
        <Animated.View style={props.still ? undefined : { opacity, transform: [{ translateY }, { scale }] }}>
          <Sun size={size} />
        </Animated.View>
      </View>
      <Animated.View style={{ opacity: props.still ? 1 : words, alignItems: 'center', gap: space.xs }}>
        <Txt variant="heading" tone="gold" center>
          {props.title}
        </Txt>
        {props.sub ? (
          <Txt variant="small" tone="muted" center>
            {props.sub}
          </Txt>
        ) : null}
      </Animated.View>
    </View>
  );
}
