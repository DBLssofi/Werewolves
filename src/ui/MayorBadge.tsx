/**
 * The mayor's mark: an inked gold crown on a wine medallion. Shown on the mayor's seat everywhere in the game,
 * so the narrator never forgets who holds the office (the mayor's vote counts twice).
 */
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { color } from './theme';

export function MayorBadge(props: { size?: number }) {
  const size = props.size ?? 26;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 32 32">
        <Circle cx={16} cy={16} r={15} fill={color.cardBack} stroke={color.buttonInk} strokeWidth={2} />
        <Circle cx={16} cy={16} r={12.5} fill="none" stroke={color.buttonGoldLine} strokeWidth={1} />
        {/* The crown: three points with pearls, a band underneath. */}
        <Path
          d="M8 21.5 L7 11.5 L12 15.5 L16 9 L20 15.5 L25 11.5 L24 21.5 Z"
          fill={color.textGold}
          stroke={color.buttonInk}
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <Path d="M8.2 21.5 H23.8 V24 H8.2 Z" fill={color.selected} stroke={color.buttonInk} strokeWidth={1.4} strokeLinejoin="round" />
        <Circle cx={7} cy={11} r={1.6} fill={color.textGold} stroke={color.buttonInk} strokeWidth={1} />
        <Circle cx={16} cy={8.5} r={1.6} fill={color.textGold} stroke={color.buttonInk} strokeWidth={1} />
        <Circle cx={25} cy={11} r={1.6} fill={color.textGold} stroke={color.buttonInk} strokeWidth={1} />
        <Circle cx={16} cy={18} r={1.5} fill={color.accent} />
      </Svg>
    </View>
  );
}
