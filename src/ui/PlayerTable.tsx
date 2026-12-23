/**
 * The player count as a table: one small card back dealt around the blood moon for every player, each turned to
 * face the middle. The suggested number of wolves glow red among them, spread evenly (only a picture: the cards
 * are not dealt yet). The number itself sits on the moon.
 */
import { Animated, StyleSheet, View } from 'react-native';
import { color, font } from './theme';
import { Moon, Txt, useEntrance } from './kit';
import { MayorBadge } from './MayorBadge';

/** The glowing red of a suggested wolf's card. Artwork colour, from the palette. */
const wolfGlow = color.accent;

/**
 * `turn`: during the deal, the seat whose turn it is glows gold and the seats before it (players who already have
 * their role) are dimmed. Wolves are then not shown (0), so the table gives nothing away.
 * `crowned`: after an election, the crown flies from the moon to this seat, whose card glows gold.
 */
export function PlayerTable(props: { players: number; wolves: number; size: number; turn?: number; crowned?: number }) {
  const { players, wolves, size, turn, crowned } = props;
  const k = size / 320;
  // The ring of cards: wide enough for 50 players, close around the moon for few.
  const ring = (players > 30 ? 152 : 142) * k;
  const cardW = Math.min(30 * k, (0.72 * 2 * Math.PI * ring) / players);
  const cardH = cardW * 1.4;
  const moon = 190 * k;
  const centre = size / 2;
  const wolfSeats = new Set(
    Array.from({ length: Math.max(0, wolves) }, (_, i) => Math.round((i * players) / wolves + players / (2 * wolves)) % players),
  );

  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* The inked moon with its soft red halo (the halo reaches under the cards). */}
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Moon size={moon} />
      </View>
      {Array.from({ length: players }, (_, i) => {
        const angle = -90 + (i * 360) / players;
        const r = (angle * Math.PI) / 180;
        const wolf = wolfSeats.has(i);
        const current = turn === i || crowned === i;
        const dealt = turn !== undefined && i < turn;
        const glow = wolf ? wolfGlow : current ? color.textGold : null;
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: centre + ring * Math.cos(r) - cardW / 2,
              top: centre + ring * Math.sin(r) - cardH / 2,
              width: cardW,
              height: cardH,
              transform: [{ rotate: `${angle + 90}deg` }],
              borderRadius: Math.max(2, cardW / 10),
              borderWidth: 1.5,
              backgroundColor: color.cardBack,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: dealt ? 0.35 : 1,
              borderColor: current ? color.textGold : color.buttonInk,
              shadowColor: glow ?? color.buttonInk,
              shadowOpacity: glow ? 0.9 : 0.6,
              shadowRadius: glow ? 8 : 3,
              shadowOffset: { width: 0, height: glow ? 0 : 2 },
            }}
          >
            {/* The gold frame line is left out on tiny cards (big games): there it would make every card look lit. */}
            {cardW >= 16 && (
              <View
                style={{
                  position: 'absolute',
                  top: 1.5,
                  bottom: 1.5,
                  start: 1.5,
                  end: 1.5,
                  borderRadius: Math.max(1, cardW / 14),
                  borderWidth: 1,
                  borderColor: color.buttonGoldLine,
                }}
              />
            )}
            <View style={{ width: cardW * 0.34, height: cardW * 0.34, borderRadius: cardW, backgroundColor: wolf ? wolfGlow : color.buttonFace }} />
          </View>
        );
      })}
      {crowned !== undefined && <FlyingCrown size={size} angle={((-90 + (crowned * 360) / players) * Math.PI) / 180} ring={ring} />}
    </View>
  );
}

/** The mayor's crown: large on the moon, then it flies out and lands on the winner's card. */
function FlyingCrown(props: { size: number; angle: number; ring: number }) {
  const badge = props.size * 0.3;
  const fly = useEntrance(1100, 700);
  const to = (d: number) => fly.interpolate({ inputRange: [0, 1], outputRange: [0, d] });
  const scale = fly.interpolate({ inputRange: [0, 0.35, 1], outputRange: [1, 1.25, 0.5] });
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: (props.size - badge) / 2,
        top: (props.size - badge) / 2,
        transform: [{ translateX: to(props.ring * Math.cos(props.angle)) }, { translateY: to(props.ring * Math.sin(props.angle)) }, { scale }],
      }}
    >
      <MayorBadge size={badge} />
    </Animated.View>
  );
}

/** The number written on the moon. */
export function TableNumber(props: { value: number; size: number }) {
  const k = props.size / 320;
  return (
    <Txt
      style={{
        fontFamily: font.displayBlack,
        fontSize: 76 * k,
        lineHeight: 90 * k,
        color: color.textPrimary,
        textShadowColor: color.buttonInk,
        textShadowOffset: { width: 0, height: 3 },
        textShadowRadius: 8,
      }}
    >
      {props.value}
    </Txt>
  );
}
