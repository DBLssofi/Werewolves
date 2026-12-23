/**
 * Silent hand signs, made by DBLS (user, 2026-12-23): the narrator copies him. The words stay underneath.
 * The wolf claw tells the Seer "this is a wolf"; biting the hand is the Alpha's "infect".
 */
import { Image, Pressable, View } from 'react-native';
import { signPictures, type Sign } from './dblsPictures';
import { Txt } from './kit';
import { color, font, radius, space } from './theme';

export function SignPicture(props: { sign: Sign; label?: string; size?: number }) {
  const size = props.size ?? 170;
  return (
    <View style={{ alignItems: 'center', flexShrink: 1, gap: space.xs }}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          width: size,
          height: size,
          borderRadius: radius.sm,
          borderWidth: 1.5,
          borderColor: color.selected,
          backgroundColor: color.bgSecondary,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'flex-end',
        }}
      >
        {/* Head and hand fill the frame: the belt and pouch are left out below. */}
        <Image source={signPictures[props.sign]} style={{ position: 'absolute', top: -size * 0.1, width: size * 1.2, height: size * 1.2 }} resizeMode="contain" />
      </View>
      {props.label ? (
        <Txt center tone="gold" style={{ fontFamily: font.bodyBold, maxWidth: size * 1.5 }}>
          {props.label}
        </Txt>
      ) : null}
    </View>
  );
}

/** The narrator's answer as a gesture, with what it means beside it. */
export function SignNote(props: { sign: Sign; lines: string[] }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        borderRadius: radius.xs,
        borderWidth: 1.5,
        borderColor: color.selected,
        backgroundColor: color.bgSecondary,
        padding: space.sm,
      }}
    >
      <SignPicture sign={props.sign} size={132} />
      <View style={{ flex: 1, gap: space.xs }}>
        {props.lines.map((l, i) => (
          <Txt key={i} variant="option" tone="gold">
            {l}
          </Txt>
        ))}
      </View>
    </View>
  );
}

/** Signs to choose from, side by side: a tap on DBLS chooses that power. */
export function SignChoice<Id extends string>(props: { signs: { id: Id; sign: Sign; label: string }[]; chosen?: string; onChoose: (id: Id) => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.md, width: '100%' }}>
      {props.signs.map((s) => {
        const chosen = s.id === props.chosen;
        return (
          <Pressable
            key={s.id}
            accessibilityRole="button"
            accessibilityState={{ selected: chosen }}
            accessibilityLabel={s.label}
            onPress={() => props.onChoose(s.id)}
            style={({ pressed }) => ({
              flex: 1,
              maxWidth: 170,
              alignItems: 'center',
              paddingVertical: space.sm,
              borderRadius: radius.sm,
              borderWidth: 2,
              borderBottomWidth: pressed ? 2 : 4,
              borderColor: chosen ? color.selected : color.buttonInk,
              backgroundColor: chosen ? color.accentDarkest : color.bgSurface,
              opacity: pressed ? 0.8 : 1,
            })}
          >
            <SignPicture sign={s.sign} label={s.label} size={124} />
          </Pressable>
        );
      })}
    </View>
  );
}
