/**
 * Printed halftone dots (the texture of the artwork's shadows), laid over whatever is under it.
 * Used on primary buttons and on the role cards.
 */
import { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';
import { color as palette } from './theme';

export function Halftone(props: { color?: string; opacity?: number; cell?: number; radius?: number }) {
  const { color = palette.accentDarkest, opacity = 0.55, cell = 3.2, radius = 0.95 } = props;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    // Explicit 100% size: on the web an SVG without one stops at a fixed default width.
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <Pattern id={`dots${uid}`} width={cell} height={cell} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <Circle cx={cell / 2} cy={cell / 2} r={radius} fill={color} opacity={opacity} />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#dots${uid})`} />
    </Svg>
  );
}
