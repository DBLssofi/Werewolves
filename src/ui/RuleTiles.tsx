/** The game's settings at a glance (2026-12-21): four parchment tiles, each with an inked icon, a label and its value. */
import { View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { Txt } from './kit';
import { color, font, radius, space } from './theme';

export type RuleIcon = 'timer' | 'vote' | 'card' | 'tie';

const line = { stroke: color.cardInk, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function Icon({ name }: { name: RuleIcon }) {
  return (
    <Svg width={36} height={36} viewBox="0 0 32 32">
      {name === 'timer' && (
        <>
          <Path d="M9 4h14c0 7-6 8-6 12s6 5 6 12H9c0-7 6-8 6-12S9 11 9 4z" fill="none" {...line} />
          <Path d="M11 27c1-4 4-5 5-6 1 1 4 2 5 6zM13 9h6l-3 4z" fill={color.teamWerewolf} />
          <Path d="M7 4h18M7 28h18" {...line} strokeWidth={3} />
        </>
      )}
      {name === 'vote' && (
        <>
          <Path d="M4 13v6h4l9 6V7l-9 6z" fill={color.teamWerewolf} {...line} />
          <Path d="M21 12c2 2 2 6 0 8M25 9c4 4 4 10 0 14" fill="none" {...line} />
        </>
      )}
      {name === 'card' && (
        <>
          <Rect x="5" y="6" width="14" height="20" rx="2" fill={color.teamWerewolf} {...line} transform="rotate(-10 12 16)" />
          <Rect x="13" y="6" width="14" height="20" rx="2" fill={color.cardFace} {...line} transform="rotate(8 20 16)" />
          <Path d="M20 12l3 4-3 4-3-4z" fill={color.cardInk} />
        </>
      )}
      {name === 'tie' && (
        <>
          <Path d="M16 5v22M10 27h12M6 9h20" fill="none" {...line} />
          <Path d="M6 9l-4 8h8zM26 9l-4 8h8z" fill="none" {...line} />
          <Path d="M2 17c0 5 8 5 8 0zM22 17c0 5 8 5 8 0z" fill={color.teamWerewolf} {...line} />
        </>
      )}
    </Svg>
  );
}

export function RuleTiles(props: { rules: { icon: RuleIcon; label: string; value: string }[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.md, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
      {props.rules.map((r) => (
        <View
          key={r.icon}
          accessible
          accessibilityLabel={`${r.label}: ${r.value}`}
          style={{
            width: '48.5%',
            alignItems: 'center',
            gap: space.xs,
            padding: space.md,
            borderRadius: radius.xs,
            borderWidth: 2,
            borderBottomWidth: 4,
            borderColor: color.buttonInk,
            backgroundColor: color.cardFace,
          }}
        >
          <Icon name={r.icon} />
          <Txt variant="small" center style={{ color: color.cardDots }}>
            {r.label}
          </Txt>
          <Txt center style={{ fontFamily: font.bodyBold, color: color.cardInk }}>
            {r.value}
          </Txt>
        </View>
      ))}
    </View>
  );
}
