/**
 * The home screen's title: carved capitals with blood drips hanging from the letters.
 * Letters and drips are drawn twice, first as a dark ink outline and then as one blood fill on top,
 * so they read as a single liquid shape (the preview's blur filter is not available in the app).
 * The drips grow in once, the first time the home screen opens.
 */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { isRtl } from '@/i18n/direction';
import { color, font } from './theme';

/** Artwork colours (blood shading), not interface tokens. */
const blood = ['#D23A30', '#A51B1A', '#7A0E12', '#4E070B'];

/** One drip under a letter: x is measured from the centre line, y is the line's baseline. Times in seconds. */
type Drip = { x: number; line: 0 | 1; len: number; w: number; delay: number };

/** Measured on "BLOOD" / "MOON" in Cinzel Black 52 (preview of 2026-12-20). */
const DRIPS: Drip[] = [
  { x: -106.5, line: 0, len: 17, w: 5.6, delay: 0.4 },
  { x: -41, line: 0, len: 25, w: 6.4, delay: 1.1 },
  { x: -8.9, line: 0, len: 10, w: 4.4, delay: 1.8 },
  { x: 77.6, line: 0, len: 14, w: 5.0, delay: 0.9 },
  { x: -95.4, line: 1, len: 21, w: 6.0, delay: 0.7 },
  { x: -22.9, line: 1, len: 12, w: 4.6, delay: 1.5 },
  { x: 32.1, line: 1, len: 28, w: 6.6, delay: 0.2 },
  { x: 96, line: 1, len: 16, w: 5.2, delay: 1.3 },
];
const GROW = 5;
const TOTAL = Math.max(...DRIPS.map((d) => d.delay)) + GROW;
const BASELINES: [number, number] = [96, 152];

/** A drip: wide base that melts into the letter, thin neck, round bead. */
function dripPath(x: number, y: number, len: number, w: number) {
  const r = w * 0.52;
  const n = w * 0.2;
  return `M${x - w * 1.5} ${y} C${x - w * 0.5} ${y} ${x - n * 1.3} ${y + len * 0.12} ${x - n} ${y + len * 0.4}
    L${x - n * 0.9} ${y + len - r * 1.5} C${x - n * 0.9} ${y + len - r} ${x - r} ${y + len - r * 0.9} ${x - r} ${y + len}
    A${r} ${r * 1.05} 0 0 0 ${x + r} ${y + len}
    C${x + r} ${y + len - r * 0.9} ${x + n * 0.9} ${y + len - r} ${x + n * 0.9} ${y + len - r * 1.5}
    L${x + n} ${y + len * 0.4} C${x + n * 1.3} ${y + len * 0.12} ${x + w * 0.5} ${y} ${x + w * 1.5} ${y} Z`;
}

/** Ease like the preview's cubic-bezier(.4,0,.6,1). */
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

let dripsHaveGrown = false;

export function BloodTitle(props: { lines: [string, string]; tagline: string; width: number }) {
  const [time, setTime] = useState(dripsHaveGrown ? TOTAL : 0);

  useEffect(() => {
    if (dripsHaveGrown) return;
    dripsHaveGrown = true;
    const start = Date.now();
    let frame = requestAnimationFrame(function tick() {
      const t = (Date.now() - start) / 1000;
      setTime(Math.min(t, TOTAL));
      if (t < TOTAL) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const shapes = (layer: 'rim' | 'fill') => {
    const rim = layer === 'rim';
    return (
      <G fill={rim ? color.buttonInk : 'url(#bloodU)'} stroke={rim ? color.buttonInk : 'none'} strokeWidth={rim ? 3.6 : 0} strokeLinejoin="round">
        {props.lines.map((line, i) => (
          <SvgText key={i} x={180} y={BASELINES[i]} textAnchor="middle" fontFamily={font.displayBlack} fontSize={52} letterSpacing={4}>
            {line}
          </SvgText>
        ))}
        {DRIPS.map((d, i) => {
          const y = BASELINES[d.line] - 4;
          const k = 0.08 + 0.92 * ease(Math.min(1, Math.max(0, (time - d.delay) / GROW)));
          return <Path key={i} d={dripPath(180 + d.x, y, d.len, d.w)} transform={`translate(0 ${y}) scale(1 ${k}) translate(0 ${-y})`} />;
        })}
      </G>
    );
  };

  // Same grid as the web title and the artwork: 360 wide, from the top of the picture.
  const top = 0;
  const bottom = 300;
  return (
    // The heading role sits on a wrapper: on the web it would turn the drawing itself into a page heading.
    <View accessible accessibilityRole="header" accessibilityLabel={props.lines.join(' ')}>
      <Svg width={props.width} height={(props.width * (bottom - top)) / 360} viewBox={`0 ${top} 360 ${bottom - top}`}>
        <Defs>
          <LinearGradient id="bloodU" gradientUnits="userSpaceOnUse" x1="0" y1="56" x2="0" y2="200">
            {blood.map((c, i) => (
              <Stop key={c} offset={[0, 0.3, 0.6, 1][i]} stopColor={c} />
            ))}
          </LinearGradient>
        </Defs>
        <SvgText x={180} y={40} textAnchor="middle" fontFamily={font.display} fontSize={11} letterSpacing={isRtl() ? 0 : 3} fill={color.selected}>
          {props.tagline}
        </SvgText>
        {shapes('rim')}
        {shapes('fill')}
      </Svg>
    </View>
  );
}
