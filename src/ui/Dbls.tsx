/**
 * DBLS, the guide (user's idea, 2026-12-22): a storyteller who explains a role to its player in short speech bubbles
 * (one per tap, a new face each time), tells the whole table a rule when it is needed (DblsSays), and whispers remarks to the narrator during the game.
 * Texts: src/i18n/dbls/<language>.json. In a language without that file he doesn't appear at all.
 */
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import i18n from '@/i18n';
import { COMMENTS, type Comment } from '@/packs/werewolves/comments';
import type { Session } from '@/packs/werewolves/session';
import { storyOf, type TwistId } from '@/packs/werewolves/story';
import { isRtl } from '@/i18n/direction';
import { Button, Txt } from './kit';
import { NewsDots } from './NewsDots';
import { ReadAloud } from './Scroll';
import { dblsPictures, HEAD_TOP, isDblsFace, type DblsFace } from './dblsPictures';
import { color, font, radius, space } from './theme';

interface Bubble {
  face: DblsFace;
  text: string;
}

export const speaks = () => i18n.hasResourceBundle(i18n.language, 'dbls');

/** What DBLS says about a role, bubble by bubble. */
function bubblesFor(roleId: string): Bubble[] {
  const list = i18n.getResource(i18n.language, 'dbls', `roles.${roleId}`) as { face: string; text: string }[] | undefined;
  return (list ?? []).map((b) => ({ text: b.text, face: isDblsFace(b.face) ? b.face : 'open' }));
}

/** DBLS's head in a round gold frame. */
function Head(props: { face: DblsFace; size: number }) {
  const picture = props.size * 2.25;
  return (
    <View
      style={{
        width: props.size,
        height: props.size,
        borderRadius: props.size / 2,
        borderWidth: 2,
        borderColor: color.selected,
        backgroundColor: color.buttonFace,
        overflow: 'hidden',
      }}
    >
      <Image
        source={dblsPictures[props.face]}
        style={{ position: 'absolute', width: picture, height: picture, left: (props.size - picture) / 2 - 2, top: 2 - picture * HEAD_TOP[props.face] }}
        resizeMode="contain"
      />
    </View>
  );
}

/** "Want to know more?" beside his face: opens DblsTalk. */
export function DblsButton(props: { onPress: () => void }) {
  const { t } = useTranslation('dbls');
  if (!speaks()) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('ui.ask')}
      onPress={props.onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.md, opacity: pressed ? 0.7 : 1 })}
    >
      <Head face="idle" size={64} />
      <View>
        <Txt tone="gold" style={{ fontFamily: font.display, fontSize: 15 }}>
          {t('ui.ask')}
        </Txt>
        <Txt variant="small" tone="muted">
          {t('ui.hint')}
        </Txt>
      </View>
    </Pressable>
  );
}

/** DBLS explains a role: a tap anywhere shows the next bubble, the last tap closes. Goes in a Screen's `overlay`. */
export function DblsTalk(props: { roleId: string; onClose: () => void }) {
  const { t } = useTranslation('dbls');
  const { width, height } = useWindowDimensions();
  const [at, setAt] = useState(0);
  useEffect(() => setAt(0), [props.roleId]);
  const bubbles = bubblesFor(props.roleId);
  const bubble = bubbles[at];
  if (!bubble) return null;
  const last = at === bubbles.length - 1;
  const figure = Math.min(width, height * 0.5, 400);
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${bubble.text} ${last ? t('ui.end') : t('ui.next')}`}
        onPress={() => (last ? props.onClose() : setAt(at + 1))}
        style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(5,2,6,0.88)', justifyContent: 'flex-end', alignItems: 'center' }]}
      >
        <View style={{ alignSelf: 'stretch', marginHorizontal: space.xl, alignItems: 'center', zIndex: 1 }}>
          <View style={styles.bubble}>
            <Txt variant="option" style={{ color: color.cardInk }}>
              {bubble.text}
            </Txt>
          </View>
          <View style={styles.tail} />
        </View>
        <Image source={dblsPictures[bubble.face]} style={{ width: figure, height: figure }} resizeMode="contain" />
        <View style={styles.foot}>
          <Txt variant="small" tone="gold" center>
            {t('ui.count', { n: at + 1, total: bubbles.length })} · {last ? t('ui.end') : t('ui.next')}
          </Txt>
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={t('ui.close')} onPress={props.onClose} hitSlop={8} style={styles.close}>
        <Txt tone="gold" style={{ fontSize: 22, lineHeight: 26 }}>
          ×
        </Txt>
      </Pressable>
    </View>
  );
}

/** Each remark is made once per game: the log position where it was first made, by game and remark. */
const made = new Map<string, number>();

function firstTime(s: Session, c: Comment): boolean {
  const key = `${s.state.seed}.${c.id}`;
  // Stepping back before the first time makes it new again.
  if ((made.get(key) ?? Infinity) > c.at) made.set(key, c.at);
  return made.get(key) === c.at;
}

/** A remark for the narrator only: DBLS's face and a small bubble. Never shown to the players. */
export function DblsAside(props: { session: Session; comment: Comment | null }) {
  const { t } = useTranslation('dbls');
  const { session: s, comment: c } = props;
  // The village's wall is a running joke: every time. The others are said once per game.
  if (!c || !speaks() || (c.id !== 'villageWall' && !firstTime(s, c))) return null;
  const name = (seat?: number) => (seat === undefined ? '' : s.state.players[seat]?.name ?? '');
  return <Whisper face={COMMENTS[c.id]} text={t(`comments.${c.id}`, { actor: name(c.actor), target: name(c.target) })} />;
}

function Whisper(props: { face: DblsFace; text: string }) {
  const { t } = useTranslation('dbls');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Head face={props.face} size={72} />
      {/* Dark with a gold line like every narrator note: parchment is only for what is read to the table. */}
      <View style={styles.aside}>
        <Txt variant="small" tone="gold" style={{ fontFamily: font.display }}>
          {t('ui.onlyYou')}
        </Txt>
        <Txt>{props.text}</Txt>
      </View>
    </View>
  );
}

/** Before the narrator confirms an oath: it costs the whole village its vote. */
export function DblsOathWarning() {
  const { t } = useTranslation('dbls');
  return speaks() ? <Whisper face="stop" text={t('says.oathVote')} /> : null;
}

const SAYS_FACE = { mayor: 'point', oath: 'stop', hint: 'wink', paralysed: 'shock' } as const satisfies Record<string, DblsFace>;

/** DBLS tells the whole table a rule, in the narrator's voice: on parchment, like everything read aloud. */
export function DblsSays(props: { what: keyof typeof SAYS_FACE; also?: keyof typeof SAYS_FACE; name?: string }) {
  const { t } = useTranslation('dbls');
  const { t: app } = useTranslation();
  if (!speaks()) return null;
  const lines = [props.what, ...(props.also ? [props.also] : [])].map((what) => t(`says.${what}`, { name: props.name ?? '' }));
  return <Speech face={SAYS_FACE[props.what]} label={app('common.readAloud')} lines={lines} />;
}

/** His face beside words for the whole table, on parchment. */
function Speech(props: { face: DblsFace; label: string; lines: string[] }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <Head face={props.face} size={76} />
      <View style={{ flex: 1 }}>
        <ReadAloud label={props.label} lines={props.lines} />
        <View style={[styles.sideTail, isRtl() ? styles.tailRight : styles.tailLeft]} />
      </View>
    </View>
  );
}

const STORY_FACE: Record<TwistId, DblsFace> = {
  swapWolf: 'laugh',
  swapKill: 'evil',
  infected: 'scared',
  seerOut: 'shock',
  healed: 'proud',
  poisonWolf: 'proud',
  poisonFriend: 'sad',
  cured: 'wink',
};

/** After the game: the hidden turns of the night, one per tap (`storyOf`). Nothing when there was none. */
export function DblsStory(props: { session: Session }) {
  const { t } = useTranslation('dbls');
  const { t: app } = useTranslation();
  const [at, setAt] = useState(0);
  const s = props.session;
  const story = storyOf(s);
  const twist = story[at];
  if (!twist || !speaks()) return null;
  const name = (seat?: number) => (seat === undefined ? '' : s.state.players[seat]?.name ?? '');
  const when = 'night' in twist.at ? app('night.title', { n: twist.at.night }) : app('day.title', { n: twist.at.day });
  const words = t(`story.${twist.id}`, { actor: name(twist.actor), target: name(twist.target), other: name(twist.other) });
  return (
    <View style={{ gap: space.md }}>
      <Txt tone="gold" style={{ fontFamily: font.display, fontSize: 14 }}>
        {t('ui.story').toUpperCase()}
      </Txt>
      <Speech face={STORY_FACE[twist.id]} label={when} lines={[words]} />
      {story.length > 1 && <NewsDots at={at} total={story.length} />}
      {at < story.length - 1 && <Button size="medium" kind="secondary" label={t('ui.more')} onPress={() => setAt(at + 1)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  // A square on its corner over the bubble's edge: only its outer half shows a border.
  sideTail: { position: 'absolute', top: '50%', start: -7, width: 16, height: 16, marginTop: -8, backgroundColor: color.cardFace, borderColor: color.buttonInk, transform: [{ rotate: '45deg' }] },
  tailLeft: { borderLeftWidth: 2, borderBottomWidth: 2 },
  tailRight: { borderRightWidth: 2, borderTopWidth: 2 },
  bubble: {
    alignSelf: 'stretch',
    backgroundColor: color.cardFace,
    borderWidth: 2.5,
    borderColor: color.buttonInk,
    borderRadius: radius.md,
    padding: space.lg,
  },
  aside: {
    flex: 1,
    backgroundColor: color.bgSecondary,
    borderWidth: 1.5,
    borderColor: color.selected,
    borderRadius: radius.md,
    padding: space.md,
  },
  tail: {
    width: 20,
    height: 20,
    marginTop: -11,
    backgroundColor: color.cardFace,
    borderRightWidth: 2.5,
    borderBottomWidth: 2.5,
    borderColor: color.buttonInk,
    transform: [{ rotate: '45deg' }],
  },
  foot: { alignSelf: 'stretch', backgroundColor: color.bgApp, paddingVertical: space.md },
  close: {
    position: 'absolute',
    top: space.sm,
    end: space.lg,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: color.selected,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
