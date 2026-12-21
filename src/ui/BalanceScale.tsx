/**
 * The deck's balance as a scale: wolves on one side, the village on the other, a marker showing where the cards'
 * scores lean (0 in the middle is an even game). Only a suggestion: the app never blocks a setup.
 */
import { View } from 'react-native';
import { Txt } from './kit';
import { color, radius, space } from './theme';

/** Scores beyond this push the marker to the end of the scale. */
const RANGE = 20;

export function BalanceScale(props: { balance: number; wolvesLabel: string; villageLabel: string }) {
  const lean = Math.max(-1, Math.min(1, props.balance / RANGE));
  return (
    <View style={{ alignSelf: 'stretch', gap: space.xs }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ height: 22, justifyContent: 'center' }}>
        <View
          style={{ flexDirection: 'row', height: 8, borderRadius: radius.full, overflow: 'hidden', borderWidth: 1, borderColor: color.buttonInk }}
        >
          <View style={{ flex: 1, backgroundColor: color.teamWerewolf }} />
          <View style={{ flex: 1, backgroundColor: color.selected }} />
        </View>
        <View style={{ position: 'absolute', start: '50%', width: 2, height: 16, marginStart: -1, backgroundColor: color.textGold, opacity: 0.6 }} />
        <View
          style={{
            position: 'absolute',
            start: `${50 + lean * 50}%`,
            width: 20,
            height: 20,
            marginStart: -10,
            borderRadius: radius.full,
            backgroundColor: color.textGold,
            borderWidth: 3,
            borderColor: color.buttonInk,
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt variant="small" style={{ color: color.textAccent }}>
          {props.wolvesLabel}
        </Txt>
        <Txt variant="small" tone="gold">
          {props.villageLabel}
        </Txt>
      </View>
    </View>
  );
}
