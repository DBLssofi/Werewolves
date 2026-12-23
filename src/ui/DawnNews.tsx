/**
 * The news of the night, one piece per tap (user, 2026-12-23): the gravestones first, then the paralysed player, the
 * cat and the bear, in the order the Narrator Guide reads them (R7). When nobody died DBLS laughs with the village.
 * Everything here may be seen by the table: it only shows what is announced aloud.
 */
import type { ReactNode } from 'react';
import { Animated, Image, View, type ImageSourcePropType } from 'react-native';
import { gravestonePicture, paralysedPicture } from './dawnPictures';
import { DblsSays, speaks } from './Dbls';
import { dblsPictures } from './dblsPictures';
import { Txt, useEntrance } from './kit';
import { PICTURE_TO_FRAME, rolePictures } from './rolePictures';
import { ReadAloud } from './Scroll';
import { color, font, radius, space } from './theme';

export type News =
  | { kind: 'graves'; graves: { name: string; role?: string }[]; lines: string[] }
  | { kind: 'paralysed'; name: string; lines: string[] }
  | { kind: 'nobody' | 'quiet' | 'cat' | 'bear' | 'ghost'; lines: string[] };

const PICTURE: Record<Exclude<News['kind'], 'graves'>, { source: ImageSourcePropType | undefined; size: number }> = {
  nobody: { source: dblsPictures.laugh, size: 260 },
  quiet: { source: dblsPictures.whisper, size: 260 },
  paralysed: { source: paralysedPicture, size: 200 },
  cat: { source: rolePictures.cat, size: 200 * PICTURE_TO_FRAME },
  bear: { source: rolePictures.bear, size: 200 * PICTURE_TO_FRAME },
  ghost: { source: rolePictures.ghost, size: 200 * PICTURE_TO_FRAME },
};

/** One piece of news. Give it a new `key` for each piece, so that it arrives with its movement. */
export function NewsPage(props: { news: News; label: string }) {
  const { news } = props;
  const up = useEntrance(650);
  const words = useEntrance(450, 450);
  const rise = up.interpolate({ inputRange: [0, 1], outputRange: [70, 0] });
  let picture: ReactNode;
  if (news.kind === 'graves') {
    const n = news.graves.length;
    const size = n === 1 ? 300 : n === 2 ? 168 : n <= 4 ? 150 : 108;
    picture = (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
        {news.graves.map((g, i) => (
          <Gravestone key={i} name={g.name} role={g.role} size={size} />
        ))}
      </View>
    );
  } else {
    const p = PICTURE[news.kind];
    picture = p.source ? <Image source={p.source} style={{ width: p.size, height: p.size }} resizeMode="contain" /> : null;
  }
  return (
    <View style={{ gap: space.md }}>
      <Animated.View style={{ alignItems: 'center', opacity: up, transform: [{ translateY: rise }] }}>{picture}</Animated.View>
      <Animated.View style={{ opacity: words }}>
        {/* DBLS announces the paralysed player himself, and says what it means. */}
        {news.kind === 'paralysed' && speaks() ? <DblsSays what="paralysed" name={news.name} /> : <ReadAloud label={props.label} lines={news.lines} />}
      </Animated.View>
    </View>
  );
}

/** The village gravestone with a name carved in its slab (and the role, when cards are shown). */
function Gravestone(props: { name: string; role?: string; size: number }) {
  const { name, role, size } = props;
  const width = size * 0.31;
  // Cinzel capitals are about 0.72 of their height wide: shrink the name until its longest word fits the slab.
  const fit = (s: string, max: number) => Math.max(8, Math.min(max, width / (Math.max(...s.split(/\s+/).map((w) => w.length), 1) * 0.74)));
  const large = fit(name, size * 0.085);
  const small = role ? fit(role, size * 0.048) : 0;
  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel={role ? `${name}, ${role}` : name}>
      <Image source={gravestonePicture} style={{ width: size, height: size }} resizeMode="contain" />
      {/* The empty part of the slab, on the picture's own grid (never mirrored). */}
      <View
        style={{ position: 'absolute', left: size * 0.338, width, top: size * 0.33, height: size * 0.4, alignItems: 'center', justifyContent: 'center', gap: size * 0.02 }}
      >
        <Txt center numberOfLines={3} style={{ fontFamily: font.displayBlack, fontSize: large, lineHeight: large * 1.3, color: color.cardInk }}>
          {name}
        </Txt>
        {role ? (
          <Txt center numberOfLines={2} style={{ fontFamily: font.display, fontSize: small, lineHeight: small * 1.35, color: color.cardInk }}>
            {role}
          </Txt>
        ) : null}
      </View>
    </View>
  );
}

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
