/**
 * The sign of infection (2026-12-23): a wolf's jaw on a blood-red medallion like the mayor's crown.
 * For the narrator only: on night calls it says that this player secretly hunts with the wolves now.
 */
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { color } from './theme';

export function InfectionMark(props: { size?: number }) {
  const size = props.size ?? 26;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Circle cx={16} cy={16} r={15} fill={color.buttonFace} stroke={color.buttonInk} strokeWidth={2} />
        <Circle cx={16} cy={16} r={12.5} fill="none" stroke={color.buttonGoldLine} strokeWidth={1} />
        {/* The jaw: four fangs from above, three from below, and a drop of blood. */}
        <Path
          d="M5.5 9.5 C12 6.6 20 6.6 26.5 9.5 L24.6 16 L21.6 11.6 L18.8 15 L16 11.4 L13.2 15 L10.4 11.6 L7.4 16 Z"
          fill={color.textGold}
          stroke={color.buttonInk}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        <Path
          d="M8 21.5 L10.2 16.6 L13 20.4 L16 16.4 L19 20.4 L21.8 16.6 L24 21.5 C19.5 25.6 12.5 25.6 8 21.5 Z"
          fill={color.textGold}
          stroke={color.buttonInk}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        <Path d="M24.6 17 C26 19.4 26.2 21.6 24.8 21.8 C23.2 21.8 23.4 19.4 24.6 17 Z" fill={color.accent} stroke={color.buttonInk} strokeWidth={1} />
      </Svg>
    </View>
  );
}
