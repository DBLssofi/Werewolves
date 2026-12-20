/**
 * The home screen's picture: a wine-red night sky, the blood moon rising behind the village, drifting fog.
 * Everything is laid out on the artwork's own 360 × 740 grid and scaled to cover the screen,
 * so the moon always sits between the witch's roof and the church whatever the phone's shape.
 * The moon rises once per app launch, the first time the home screen opens.
 */
import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Mask, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { color } from './theme';

const village = require('../../assets/images/village.webp');
const moon = require('../../assets/images/moon.png');

/** The artwork's grid and the moon's place on it. */
const ART_W = 360;
const ART_H = 740;
const MOON = { x: 246, y: 258, r: 56, halo: 100, rise: 190 };

/** Artwork colours (sky, halo, fog), not interface tokens. */
const sky = ['#2E060A', '#4A0A10', '#5A0D13'];
const dotInk = '#1A0306';
const fogColor = '#E6D3A3';

const native = Platform.OS !== 'web';
let moonHasRisen = false;

/**
 * Where the artwork sits on the screen: it starts just below the status bar (like the preview, which had none),
 * fills the width, and only its dark bottom edge (behind the buttons) is ever cut off.
 * The title is drawn on the same grid, so title and picture always line up as in the preview.
 */
export function artStage(width: number, height: number, top: number) {
  const s = Math.max(width / ART_W, (height - top) / ART_H);
  return { s, left: (width - ART_W * s) / 2, top, width: ART_W * s, height: ART_H * s };
}

export function HomeScene(props: { width: number; height: number; top: number }) {
  const { width, height, top } = props;
  const { s, ...box } = artStage(width, height, top);
  const stage = { position: 'absolute' as const, ...box };

  const rise = useRef(new Animated.Value(moonHasRisen ? 1 : 0)).current;
  const drift = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!moonHasRisen) {
      moonHasRisen = true;
      Animated.timing(rise, {
        toValue: 1,
        duration: 3600,
        easing: Easing.bezier(0.2, 0.7, 0.2, 1),
        useNativeDriver: native,
      }).start();
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 18000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: native,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 18000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: native,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [rise, drift]);

  const moonY = rise.interpolate({
    inputRange: [0, 1],
    outputRange: [MOON.rise * s, 0],
  });
  const fogX = (dir: 1 | -1) =>
    drift.interpolate({
      inputRange: [0, 1],
      outputRange: [-25 * s * dir, 25 * s * dir],
    });

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: sky[0] }]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={stage}>
        {/* Sky with printed dots near the top and the horizon. */}
        <Svg width="100%" height="100%" viewBox={`0 0 ${ART_W} ${ART_H}`} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={sky[0]} />
              <Stop offset="0.45" stopColor={sky[1]} />
              <Stop offset="1" stopColor={sky[2]} />
            </LinearGradient>
            <Pattern id="dots" width={3.2} height={3.2} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <Circle cx={1.6} cy={1.6} r={1.05} fill={dotInk} />
            </Pattern>
            <LinearGradient id="dotFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#fff" stopOpacity={0.55} />
              <Stop offset="0.3" stopColor="#fff" stopOpacity={0} />
              <Stop offset="0.55" stopColor="#fff" stopOpacity={0} />
              <Stop offset="0.85" stopColor="#fff" stopOpacity={0.5} />
            </LinearGradient>
            <Mask id="dotMask">
              <Rect width={ART_W} height={ART_H} fill="url(#dotFade)" />
            </Mask>
          </Defs>
          <Rect width={ART_W} height={ART_H} fill="url(#sky)" />
          <Rect width={ART_W} height={ART_H} fill="url(#dots)" mask="url(#dotMask)" />
        </Svg>

        {/* Halo, fading in as the moon rises. */}
        <Animated.View
          style={{
            position: 'absolute',
            left: (MOON.x - MOON.halo) * s,
            top: (MOON.y - MOON.halo) * s,
            opacity: rise,
          }}
        >
          <Svg width={MOON.halo * 2 * s} height={MOON.halo * 2 * s}>
            <Defs>
              <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
                <Stop offset="0.55" stopColor="#C0302A" stopOpacity={0.22} />
                <Stop offset="0.8" stopColor="#8A1A1A" stopOpacity={0.08} />
                <Stop offset="1" stopColor="#5A1010" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx="50%" cy="50%" r="50%" fill="url(#halo)" />
          </Svg>
        </Animated.View>

        {/* The moon, behind the village: it rises from behind the roofs. */}
        <Animated.Image
          source={moon}
          style={{
            position: 'absolute',
            left: (MOON.x - MOON.r) * s,
            top: (MOON.y - MOON.r) * s,
            width: MOON.r * 2 * s,
            height: MOON.r * 2 * s,
            transform: [{ translateY: moonY }],
          }}
        />

        <Image
          source={village}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: ART_W * s,
            height: ART_H * s,
          }}
          resizeMode="stretch"
        />

        {/* Two faint fog banks drifting in opposite directions. */}
        {(
          [
            [1, 230, 548, 200, 16, 0.06],
            [-1, 260, 570, 210, 18, 0.05],
          ] as const
        ).map(([dir, cx, cy, rx, ry, op]) => (
          <Animated.View key={cy} style={[StyleSheet.absoluteFill, { transform: [{ translateX: fogX(dir) }] }]}>
            <Svg width="100%" height="100%" viewBox={`0 0 ${ART_W} ${ART_H}`}>
              <Ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fogColor} opacity={op} />
            </Svg>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

/** Darkens the bottom of the screen so the buttons stay readable over the picture. */
export function BottomShade(props: { height: number }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: props.height,
      }}
      pointerEvents="none"
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color.bgApp} stopOpacity={0} />
            <Stop offset="0.45" stopColor={color.bgApp} stopOpacity={0.8} />
            <Stop offset="1" stopColor={color.bgApp} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#shade)" />
      </Svg>
    </View>
  );
}
