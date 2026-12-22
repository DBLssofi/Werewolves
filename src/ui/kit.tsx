/**
 * The shared building blocks, matching the Figma components (Button, Option, Counter, Seat, Card, Top bar).
 * Layout uses start/end (not left/right) so screens mirror correctly in Arabic.
 */
import React, { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, Pressable, ScrollView, StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Text } from './AppText';
import { Halftone } from './Halftone';
import { MayorBadge } from './MayorBadge';
import { RoleCard } from './RoleCard';
import { color, font, radius, sky as skies, space, text, touch } from './theme';

export { RoleCard };

// ─── text ──────────────────────────────────────────────────

type TxtVariant = keyof typeof text;
type TxtTone = 'primary' | 'muted' | 'accent' | 'gold' | 'disabled';
const tones: Record<TxtTone, string> = {
  primary: color.textPrimary,
  muted: color.textMuted,
  accent: color.textAccent,
  gold: color.textGold,
  disabled: color.textDisabled,
};

export function Txt(props: {
  variant?: TxtVariant;
  tone?: TxtTone;
  center?: boolean;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  numberOfLines?: number;
}) {
  const { variant = 'body', tone = 'primary', center, style, children, numberOfLines } = props;
  return (
    <Text numberOfLines={numberOfLines} style={[text[variant], { color: tones[tone] }, center && { textAlign: 'center' }, style]}>
      {children}
    </Text>
  );
}

// ─── screen ────────────────────────────────────────────────

/** The inked blood moon (same picture as the home screen's), with a soft red halo. */
const moonImage = require('../../assets/images/moon.png');

export function Moon({ size = 200 }: { size?: number }) {
  // Unique gradient id: several moons can be mounted at once (screens stay in the stack).
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const glowId = `glow${uid}`;
  const glow = size * 1.6;
  return (
    <View style={{ width: glow, height: glow, alignItems: 'center', justifyContent: 'center' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={glow} height={glow} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <Stop offset="0.55" stopColor={color.accentPressed} stopOpacity="0.4" />
            <Stop offset="0.8" stopColor={color.accentDeep} stopOpacity="0.15" />
            <Stop offset="1" stopColor={color.bgApp} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={glow / 2} cy={glow / 2} r={glow / 2} fill={`url(#${glowId})`} />
      </Svg>
      <Image source={moonImage} style={{ width: size, height: size }} resizeMode="contain" />
    </View>
  );
}

/**
 * A value that runs from 0 to 1 once, when the screen opens (the sunrise). It jumps straight to 1 when the
 * phone asks for reduced motion.
 */
export function useEntrance(duration: number, delay = 0) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let stopped = false;
    const run = Animated.timing(value, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (stopped) return;
        if (reduce) value.setValue(1);
        else run.start();
      });
    return () => {
      stopped = true;
      run.stop();
    };
  }, [value, duration, delay]);
  return value;
}

/**
 * The sky behind dawn and day. It opens as the sky before it (dawn: the night's ink; day: the dawn) and
 * slowly turns into its own colours.
 */
function Sky({ phase }: { phase: 'dawn' | 'day' }) {
  const fade = useEntrance(phase === 'dawn' ? 2600 : 1600);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {phase === 'day' ? <SkyGradient phase="dawn" /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: color.bgApp }]} />}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
        <SkyGradient phase={phase} />
      </Animated.View>
    </View>
  );
}

/** Which sky the current screen has: boxes and player tiles turn warm under the dawn and day skies. */
const SkyTone = createContext<'night' | 'dawn' | 'day'>('night');
const useWarm = () => useContext(SkyTone) !== 'night';

/** A full-screen vertical gradient. */
export function SkyGradient({ phase }: { phase: 'dawn' | 'day' }) {
  const id = `sky${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            {skies[phase].map((s) => (
              <Stop key={s.offset} offset={s.offset} stopColor={s.color} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Every screen: dark background, safe area, optional top bar, scrolling content and a bottom action area. */
/** `overlay` is drawn over the whole screen (a sheet that slides up, with its own backdrop). */
/** `sky` gives dawn and day their own background (a sunrise, warm daylight) instead of the night's ink. */
/** A new `scrollKey` starts the content at the top again, while the background stays as it is. */
export function Screen(props: {
  top?: ReactNode;
  children: ReactNode;
  bottom?: ReactNode;
  scroll?: boolean;
  moon?: 'corner' | 'none';
  overlay?: ReactNode;
  sky?: 'dawn' | 'day';
  scrollKey?: string | number;
}) {
  const { top, children, bottom, scroll = true, moon = 'corner', overlay, sky, scrollKey } = props;
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom', 'left', 'right']}>
      {sky && <Sky phase={sky} />}
      {moon === 'corner' && (
        <View style={[styles.cornerMoon, { opacity: 0.55 }]} pointerEvents="none">
          <Moon size={230} />
        </View>
      )}
      <SkyTone.Provider value={sky ?? 'night'}>
      {top}
      {scroll ? (
        <ScrollView key={scrollKey} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, { flex: 1 }]}>{children}</View>
      )}
      {bottom && <View style={styles.bottom}>{bottom}</View>}
      {overlay}
      </SkyTone.Provider>
    </SafeAreaView>
  );
}

export function TopBar(props: { title: string; onBack?: () => void; backLabel: string; onMenu?: () => void; menuLabel?: string }) {
  return (
    <View style={styles.topBar}>
      <IconButton label={props.backLabel} onPress={props.onBack} glyph="‹" hidden={!props.onBack} />
      <Txt variant="label" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
        {props.title}
      </Txt>
      <IconButton label={props.menuLabel ?? ''} onPress={props.onMenu} glyph="☰" hidden={!props.onMenu} />
    </View>
  );
}

function IconButton(props: { label: string; onPress?: () => void; glyph: string; hidden?: boolean }) {
  if (props.hidden) return <View style={styles.icon} />;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={props.label} onPress={props.onPress} style={styles.icon} hitSlop={8}>
      <Text style={{ color: color.textPrimary, fontSize: 26 }}>{props.glyph}</Text>
    </Pressable>
  );
}

// ─── controls ──────────────────────────────────────────────

export function Button(props: {
  label: string;
  onPress?: () => void;
  kind?: 'primary' | 'secondary';
  disabled?: boolean;
  size?: 'large' | 'medium';
  style?: StyleProp<ViewStyle>;
}) {
  const { label, onPress, kind = 'primary', disabled, size = 'large', style } = props;
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        size === 'medium' && styles.buttonMedium,
        // Ink print: a black ink border with a thicker "ledge" below, like a stamped block of the printed art.
        // Pressing sinks it onto the ledge. Primary: blood red, dark red when it can't be pressed yet (never
        // mistaken for a secondary). Secondary: near-black with a gold outline: "another option", not "not available".
        primary
          ? {
              backgroundColor: disabled ? color.accentDisabled : pressed ? color.buttonFacePressed : color.buttonFace,
              borderColor: color.buttonInk,
              borderWidth: 2,
            }
          : {
              backgroundColor: pressed ? color.bgSecondaryPressed : color.bgSecondary,
              borderColor: disabled ? color.border : color.buttonOutline,
              borderWidth: 1.5,
            },
        { borderBottomWidth: pressed || disabled ? 2 : 5, borderBottomColor: color.buttonInk },
        pressed && { transform: [{ translateY: 3 }] },
        style,
      ]}
    >
      {primary && !disabled && <View pointerEvents="none" style={styles.goldLine} />}
      {primary && !disabled && <Halftone />}
      <Txt variant={size === 'large' ? 'buttonLarge' : 'buttonMedium'} tone={disabled ? 'muted' : 'gold'} center>
        {label}
      </Txt>
    </Pressable>
  );
}

export function OptionRow(props: { label: string; selected: boolean; onPress: () => void; hint?: string; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: props.selected, disabled: !!props.disabled }}
      disabled={props.disabled}
      onPress={props.onPress}
      style={[styles.option, props.disabled && { opacity: 0.45 }]}
    >
      <View style={[styles.mark, props.selected && { borderWidth: 2, borderColor: color.selected }]}>
        {props.selected && <View style={styles.dot} />}
      </View>
      <View style={{ flex: 1 }}>
        {/* alignSelf: a label in another script (العربية) still starts at the same edge as the others. */}
        <Txt variant="option" style={{ alignSelf: 'flex-start' }}>
          {props.label}
        </Txt>
        {props.hint ? (
          <Txt variant="small" tone="muted">
            {props.hint}
          </Txt>
        ) : null}
      </View>
    </Pressable>
  );
}

export function Counter(props: { value: number; min: number; max: number; onChange: (n: number) => void; minusLabel: string; plusLabel: string; small?: boolean }) {
  const { value, min, max, onChange, small } = props;
  const box = small ? 48 : 72;
  return (
    <View style={[styles.row, { gap: small ? space.md : space.x2 }]}>
      <StepButton glyph="−" label={props.minusLabel} disabled={value <= min} onPress={() => onChange(Math.max(min, value - 1))} small={small} />
      <View style={[styles.valueBox, { width: box, height: box }]}>
        <Txt variant={small ? 'option' : 'title'}>{value}</Txt>
      </View>
      <StepButton glyph="+" label={props.plusLabel} disabled={value >= max} onPress={() => onChange(Math.min(max, value + 1))} small={small} />
    </View>
  );
}

/**
 * A + or − ink button. A tap steps once; holding it keeps stepping, fast, until released
 * (going from 8 to 40 players one tap at a time is tedious).
 */
export function StepButton(props: { glyph: string; label: string; onPress: () => void; disabled: boolean; small?: boolean; size?: number }) {
  const size = props.size ?? (props.small ? 40 : touch);
  // The latest onPress: each step re-renders the parent with a new value, and the repeat must use it.
  const step = useRef(props.onPress);
  step.current = props.onPress;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  useEffect(() => {
    if (props.disabled) stop();
  }, [props.disabled]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      disabled={props.disabled}
      onPress={props.onPress}
      onLongPress={() => {
        step.current();
        stop();
        timer.current = setInterval(() => step.current(), 90);
      }}
      delayLongPress={350}
      onPressOut={stop}
      hitSlop={6}
      style={({ pressed }) => [
        styles.step,
        {
          width: size,
          height: size,
          backgroundColor: props.disabled ? color.dead : pressed ? color.buttonFacePressed : color.buttonFace,
          borderWidth: 2,
          borderColor: color.buttonInk,
          borderBottomWidth: pressed || props.disabled ? 2 : 4,
        },
        pressed && { transform: [{ translateY: 2 }] },
      ]}
    >
      <Txt style={styles.stepGlyph}>{props.glyph}</Txt>
    </Pressable>
  );
}

/** A player chip: seat number and name. */
/**
 * A player tile (2026-12-20, ink print): dark face, ink border with a ledge, the seat number on a small card back.
 * Picked = gold frame and glow. Eliminated = faded and struck through. `mayor` (its spoken label) adds the crown.
 */
export function Seat(props: {
  seat: number;
  name: string;
  state?: 'alive' | 'selected' | 'dead' | 'crossed';
  detail?: string;
  onPress?: () => void;
  wide?: boolean;
  mayor?: string;
}) {
  const { seat, name, state = 'alive', detail, onPress, wide, mayor } = props;
  const dead = state === 'dead';
  const selected = state === 'selected';
  const warm = useWarm();
  const content = (
    <>
      <View style={[styles.seatNo, dead && { opacity: 0.4 }]}>
        <View style={styles.seatNoLine} />
        <Text style={{ fontFamily: font.displayBlack, fontSize: 13, color: color.textGold }}>{seat + 1}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt
          numberOfLines={1}
          tone={dead ? 'disabled' : 'primary'}
          style={[{ fontFamily: font.bodyBold }, dead && { textDecorationLine: 'line-through' }]}
        >
          {name}
        </Txt>
        {detail ? (
          <Txt variant="small" tone={selected ? 'gold' : 'muted'} numberOfLines={1}>
            {detail}
          </Txt>
        ) : null}
      </View>
      {mayor ? (
        <View style={dead && { opacity: 0.4 }}>
          <MayorBadge size={30} />
        </View>
      ) : null}
      {state === 'crossed' && <Txt tone="muted">✕</Txt>}
    </>
  );
  const style = [
    styles.seat,
    warm && { backgroundColor: color.warmSurface },
    wide && { width: '100%' as const },
    selected && styles.seatSelected,
    dead && { backgroundColor: warm ? color.warmDeep : color.bgApp, borderColor: warm ? color.warmBorder : color.border },
  ];
  const label = mayor ? `${name}, ${mayor}` : name;
  if (!onPress)
    return (
      <View style={style} accessibilityLabel={label}>
        {content}
      </View>
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled: dead }}
      onPress={onPress}
      style={({ pressed }) => [style, pressed && { transform: [{ translateY: 2 }], borderBottomWidth: 1.5 }]}
    >
      {content}
    </Pressable>
  );
}

/** Press and hold to see something privately; it hides again on release. */
export function HoldToReveal(props: { hint: string; children: ReactNode; onSeen?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable
      onPressIn={() => setOpen(true)}
      onPressOut={() => {
        setOpen(false);
        props.onSeen?.();
      }}
      accessibilityRole="button"
      accessibilityLabel={props.hint}
      style={styles.hold}
    >
      {/* The finger must rest on the Pressable itself: what is inside changes during the hold, and an iPhone never
          reports the release of a finger whose element has left the page. */}
      <View pointerEvents="none" style={{ alignItems: 'center' }}>
        {open ? props.children : <RoleCard face="back" size="large" />}
        {!open && (
          <Txt variant="label" tone="muted" center style={{ marginTop: space.lg }}>
            {props.hint}
          </Txt>
        )}
      </View>
    </Pressable>
  );
}

export function Gap({ h = space.lg }: { h?: number }) {
  return <View style={{ height: h }} />;
}

export function Panel(props: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const warm = useWarm();
  return <View style={[styles.panel, warm && { backgroundColor: color.warmSurface, borderColor: color.warmBorder }, props.style]}>{props.children}</View>;
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bgApp },
  cornerMoon: { position: 'absolute', top: -150, start: -160 },
  content: { paddingHorizontal: space.lg, paddingVertical: space.lg, gap: space.lg },
  // Actions at the bottom run the full width: easier to hit one-handed in the dark.
  bottom: { paddingHorizontal: space.lg, paddingBottom: space.lg, paddingTop: space.sm, gap: space.md, alignItems: 'stretch' },
  topBar: { height: 56, paddingHorizontal: space.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  button: {
    minWidth: 196,
    minHeight: 52,
    paddingHorizontal: space.x2,
    paddingVertical: space.md,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  goldLine: { position: 'absolute', top: 2, bottom: 2, start: 2, end: 2, borderRadius: 2, borderWidth: 1, borderColor: color.buttonGoldLine, opacity: 0.45 },
  stepGlyph: { fontFamily: font.bodyBold, fontSize: 20, color: color.textGold },
  buttonMedium: { minWidth: 120, minHeight: touch, paddingHorizontal: space.xl, paddingVertical: space.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.lg, minHeight: touch, paddingVertical: space.sm },
  mark: { width: 30, height: 30, borderRadius: radius.full, backgroundColor: color.bgSurface, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 14, height: 14, borderRadius: radius.full, backgroundColor: color.accent },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  valueBox: { borderRadius: radius.sm, backgroundColor: color.bgSurface, alignItems: 'center', justifyContent: 'center' },
  step: { borderRadius: radius.xs, alignItems: 'center', justifyContent: 'center' },
  seat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: touch + 8,
    paddingStart: space.sm,
    paddingEnd: space.sm,
    paddingVertical: space.sm,
    borderRadius: radius.xs,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    borderColor: color.buttonInk,
    backgroundColor: color.bgSecondary,
    width: '48.5%',
  },
  seatSelected: {
    borderColor: color.selected,
    backgroundColor: color.accentDarkest,
    shadowColor: color.selected,
    shadowOpacity: 0.55,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  seatNo: {
    width: 24,
    height: 32,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: color.buttonInk,
    backgroundColor: color.cardBack,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatNoLine: { position: 'absolute', top: 2, bottom: 2, start: 2, end: 2, borderRadius: 2, borderWidth: 1, borderColor: color.buttonGoldLine, opacity: 0.8 },
  card: { borderRadius: radius.sm, backgroundColor: color.bgCard, alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: space.sm },
  hold: { alignItems: 'center', paddingVertical: space.lg },
  panel: { backgroundColor: color.bgSecondary, borderColor: color.border, borderWidth: 1, borderRadius: radius.sm, padding: space.lg, gap: space.sm },
});
