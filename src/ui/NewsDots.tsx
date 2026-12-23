import { View } from 'react-native';
import { color, radius, space } from './theme';

/** How far the news has got: one dot per piece. */
export function NewsDots(props: { at: number; total: number }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.sm }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: props.total }, (_, i) => (
        <View
          key={i}
          style={{
            width: 9,
            height: 9,
            borderRadius: radius.full,
            borderWidth: 1.5,
            borderColor: color.textGold,
            backgroundColor: i <= props.at ? color.textGold : 'transparent',
          }}
        />
      ))}
    </View>
  );
}
