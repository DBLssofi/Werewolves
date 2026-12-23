/**
 * The vote, one player at a time (2026-12-21): one voter fills the screen, a tap on their choice moves on to the next.
 * After the last one, a summary shows who voted for whom; tapping a voter there changes their vote.
 */
import { Pressable, View } from 'react-native';
import type { GameState } from '@/engine/state';
import { SeatGrid } from './game';
import { Panel, Txt } from './kit';
import { MayorBadge } from './MayorBadge';
import { color, font, radius, space } from './theme';
import { useNames } from './useNames';

export type Ballot = Record<number, number>;

/** Real votes so far (the mayor's counts twice, unless the mayor is one of the tied players). */
export function countVotes(votes: Ballot, mayorSeat: number | null, tied: readonly number[]): Record<number, number> {
  const real: Record<number, number> = {};
  for (const [v, target] of Object.entries(votes)) {
    real[target] = (real[target] ?? 0) + (Number(v) === mayorSeat && !tied.includes(Number(v)) ? 2 : 1);
  }
  return real;
}

/** Whose turn it is: how far the vote has got, and the voter's name under their seat number. */
export function VoterHeader(props: { state: GameState; voter: number; position: number; total: number; twice?: boolean }) {
  const { state, voter, position, total } = props;
  const { t, name } = useNames(state);
  return (
    <>
      <View style={{ gap: space.sm }}>
        <Txt variant="small" tone="muted" center>
          {t('day.voteProgress', { n: position + 1, total })}
        </Txt>
        <View style={{ height: 5, borderRadius: radius.full, backgroundColor: color.warmBorder, overflow: 'hidden' }}>
          <View style={{ width: `${(position / total) * 100}%`, height: '100%', backgroundColor: color.selected }} />
        </View>
      </View>
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <SeatBack seat={voter} />
        <Txt variant="heading" tone="gold" center>
          {t('day.whoVote', { name: name(voter) })}
        </Txt>
        {props.twice && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <MayorBadge size={24} />
            <Txt variant="small" tone="muted">
              {t('day.mayorTwice')}
            </Txt>
          </View>
        )}
      </View>
    </>
  );
}

export function VoteTurn(props: {
  state: GameState;
  voter: number;
  position: number;
  total: number;
  votes: Ballot;
  tied: readonly number[];
  onVote: (target: number) => void;
}) {
  const { state, voter, position, total, votes, tied } = props;
  const { t } = useNames(state);
  const real = countVotes(votes, state.mayorSeat, tied);
  const given = votes[voter];
  const only = tied.length > 0 ? [...tied] : state.players.filter((p) => p.alive).map((p) => p.seat);
  return (
    <>
      <VoterHeader state={state} voter={voter} position={position} total={total} twice={voter === state.mayorSeat && !tied.includes(voter)} />
      <SeatGrid
        state={state}
        picked={given === undefined ? [] : [given]}
        only={only}
        onChange={(p) => {
          // Tapping the vote already given keeps it and moves on.
          const target = p[0] ?? given;
          if (target !== undefined) props.onVote(target);
        }}
        details={(seat) => (real[seat] ? t('day.voteCount', { count: real[seat] }) : undefined)}
      />
    </>
  );
}

/** The voter's seat number on a card back, as on the player tiles, only large. */
function SeatBack({ seat }: { seat: number }) {
  return (
    <View
      style={{
        width: 60,
        height: 80,
        borderRadius: radius.xs,
        borderWidth: 2,
        borderBottomWidth: 4,
        borderColor: color.buttonInk,
        backgroundColor: color.cardBack,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View style={{ position: 'absolute', top: 4, bottom: 4, start: 4, end: 4, borderRadius: 2, borderWidth: 1, borderColor: color.buttonGoldLine }} />
      <Txt style={{ fontFamily: font.displayBlack, fontSize: 28, lineHeight: 36, color: color.textGold }}>{seat + 1}</Txt>
    </View>
  );
}

export function VoteSummary(props: { state: GameState; voters: readonly number[]; votes: Ballot; tied: readonly number[]; onEdit: (voter: number) => void }) {
  const { state, voters, votes, tied } = props;
  const { t, name } = useNames(state);
  const real = Object.entries(countVotes(votes, state.mayorSeat, tied)).sort((a, b) => b[1] - a[1]);
  return (
    <>
      <View style={{ gap: space.xs }}>
        <Txt variant="heading" tone="gold" center>
          {t('day.summaryTitle')}
        </Txt>
        <Txt tone="muted" center>
          {t('day.summaryHint')}
        </Txt>
      </View>
      {real.map(([target, n]) => (
        <Panel key={target}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Txt variant="option" numberOfLines={1} style={{ flex: 1, fontFamily: font.bodyBold }}>
              {name(Number(target))}
            </Txt>
            <Txt tone="gold" style={{ fontFamily: font.display, fontSize: 17 }}>
              {t('day.voteCount', { count: n })}
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {voters
              .filter((v) => votes[v] === Number(target))
              .map((v) => (
                <Pressable
                  key={v}
                  accessibilityRole="button"
                  accessibilityLabel={t('day.changeVote', { name: name(v) })}
                  onPress={() => props.onEdit(v)}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.xs,
                    minHeight: 40,
                    paddingHorizontal: space.md,
                    borderRadius: radius.full,
                    borderWidth: 1,
                    borderColor: color.selected,
                    backgroundColor: pressed ? color.accentDarkest : color.warmDeep,
                  })}
                >
                  <Txt variant="small">{name(v)}</Txt>
                  {v === state.mayorSeat && <MayorBadge size={20} />}
                </Pressable>
              ))}
          </View>
        </Panel>
      ))}
    </>
  );
}
