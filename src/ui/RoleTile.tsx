/**
 * A player as the narrator sees them: the role's inked portrait (or its first letter in a seal), the name, and the
 * role in its team's colour. Wolves sit on a blood-red tile. With `hidden` the role is not shown (a card back
 * stands in for the portrait), for screens a player may glance at.
 */
import { Image, Pressable, View } from 'react-native';
import type { Team } from '@/engine/types';
import { initial } from '@/i18n/direction';
import { Txt } from './kit';
import { PICTURE_TO_FRAME, rolePictures } from './rolePictures';
import { color, font, radius, space } from './theme';

export const teamInk: Record<Team, string> = {
  werewolf: color.textAccent,
  village: color.textGold,
  neutral: color.borderStrong,
};

const PORTRAIT = 48;

export function RoleTile(props: {
  seat: number;
  name: string;
  roleId?: string;
  roleName?: string;
  team?: Team;
  hidden?: boolean;
  /** Eliminated: faded, name struck through (game over). */
  dead?: boolean;
  onPress?: () => void;
}) {
  const { seat, name, roleId, roleName, team, hidden } = props;
  const wolf = !hidden && team === 'werewolf';
  const picture = roleId && !hidden ? rolePictures[roleId] : undefined;
  const content = (
    <>
      <View style={{ width: PORTRAIT, height: PORTRAIT, alignItems: 'center', justifyContent: 'center' }}>
        {hidden ? (
          <View
            style={{
              width: PORTRAIT * 0.72,
              height: PORTRAIT,
              borderRadius: 3,
              backgroundColor: color.cardBack,
              borderWidth: 1.5,
              borderColor: color.buttonInk,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                position: 'absolute',
                top: 2,
                bottom: 2,
                start: 2,
                end: 2,
                borderRadius: 2,
                borderWidth: 1,
                borderColor: color.buttonGoldLine,
              }}
            />
            <Txt style={{ fontFamily: font.displayBlack, fontSize: 15, color: color.textGold }}>{seat + 1}</Txt>
          </View>
        ) : picture ? (
          <Image source={picture} style={{ width: PORTRAIT * PICTURE_TO_FRAME, height: PORTRAIT * PICTURE_TO_FRAME }} />
        ) : (
          <View
            style={{
              width: PORTRAIT,
              height: PORTRAIT,
              borderRadius: radius.full,
              backgroundColor: color.cardFace,
              borderWidth: 2,
              borderColor: color.cardInk,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Txt style={{ fontFamily: font.displayBlack, fontSize: 20, color: color.cardInk }}>{initial(roleName ?? '?')}</Txt>
          </View>
        )}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt numberOfLines={1} style={[{ fontFamily: font.bodyBold }, props.dead && { textDecorationLine: 'line-through', color: color.textMuted }]}>
          {name}
        </Txt>
        {!hidden && roleName ? (
          <Txt variant="small" numberOfLines={2} style={{ color: wolf ? color.textGold : team ? teamInk[team] : color.textMuted }}>
            {roleName}
          </Txt>
        ) : null}
      </View>
      {!hidden && (
        <Txt variant="small" tone="muted" style={{ position: 'absolute', top: 4, end: 8, fontSize: 11 }}>
          {seat + 1}
        </Txt>
      )}
    </>
  );
  const style = {
    width: '48.5%' as const,
    minHeight: 64,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: space.sm,
    paddingVertical: space.sm,
    paddingStart: space.sm,
    paddingEnd: space.md,
    borderRadius: radius.xs,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    borderColor: wolf ? color.accentDeep : color.buttonInk,
    backgroundColor: wolf ? color.accentDarkest : color.bgSecondary,
    opacity: props.dead ? 0.55 : 1,
  };
  if (!props.onPress) return <View style={style}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={props.onPress}
      style={({ pressed }) => [style, pressed && { opacity: 0.7 }]}
    >
      {content}
    </Pressable>
  );
}
