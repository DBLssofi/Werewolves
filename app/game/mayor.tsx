/**
 * The mayor's election (Rulebook §7; design by the user, 2026-12-23): the candidates' posters, then every player votes,
 * asked one at a time in a random order, then the crown flies to the winner's seat and DBLS announces it. Used before
 * the first night, and again when a mayor falls and the village elects a new one.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { Animated, Image, useWindowDimensions, View } from 'react-native';
import { joinNames } from '@/i18n/direction';
import { drawCandidates, drawOne, electionResult, electors, MAX_CANDIDATES, votingOrder } from '@/packs/werewolves/election';
import { useGame } from '@/state/GameStore';
import { DblsSays } from '@/ui/Dbls';
import { crownPicture } from '@/ui/dblsPictures';
import { SeatGrid } from '@/ui/game';
import { Button, Screen, TopBar, Txt, useEntrance } from '@/ui/kit';
import { MayorBadge } from '@/ui/MayorBadge';
import { PlayerTable } from '@/ui/PlayerTable';
import { Poster } from '@/ui/Poster';
import { ReadAloud } from '@/ui/Scroll';
import { space, text } from '@/ui/theme';
import { useNames } from '@/ui/useNames';
import { VoterHeader, type Ballot } from '@/ui/VotePanel';

/** A round of voting: who can be chosen, who is asked in which order, and the answers so far. */
interface Round {
  candidates: number[];
  order: number[];
  votes: Ballot;
  at: number;
  second: boolean;
}

export default function Mayor() {
  const game = useGame();
  const { t, name } = useNames(game.session?.state);
  const [picked, setPicked] = useState<number[]>([]);
  const [round, setRound] = useState<Round | null>(null);
  const [winner, setWinner] = useState<number | null>(null);
  const s = game.session;
  if (!s) return null;
  const state = s.state;
  // A mayor fell during the game: come back to the dawn or the day afterwards.
  const again = s.prompts.some((p) => p.kind === 'mayorSuccession');
  const seats = electors(state);

  if (winner !== null) {
    const done = () => {
      game.run({ kind: 'setMayor', seat: winner, how: 'elected' });
      if (again && router.canGoBack()) router.back();
      else router.replace(again ? (state.phase.kind === 'day' ? '/game/day' : '/game/dawn') : '/game/instructions');
    };
    return (
      <Screen
        moon="none"
        scrollKey="winner"
        top={<TopBar title={t('mayor.title')} backLabel={t('common.back')} onBack={() => setWinner(null)} />}
        bottom={<Button label={t('common.continue')} onPress={done} />}
      >
        <Crowning players={state.players.length} seat={winner} name={name(winner)} />
      </Screen>
    );
  }

  if (round) {
    const { candidates, order, votes, at, second } = round;
    const count = (c: number) => Object.values(votes).filter((v) => v === c).length;
    const posters = (onPress?: (seat: number) => void, given?: number) => (
      <View style={{ gap: space.lg, paddingTop: space.sm }}>
        {candidates.map((c, i) => (
          <Poster key={c} name={name(c)} index={i} votes={count(c)} picked={given === c} onPress={onPress && (() => onPress(c))} />
        ))}
      </View>
    );
    const voter = order[at];
    const back = () => {
      if (at > 0) setRound({ ...round, at: at - 1 });
      else if (!second) setRound(null);
    };
    if (voter === undefined) {
      // Everyone has voted and nobody has won yet: a tie.
      const result = electionResult(candidates, votes, second);
      const tied = result.kind === 'elected' ? [result.seat] : result.tied;
      const next = () => {
        if (result.kind === 'elected') setWinner(result.seat);
        else if (result.kind === 'draw') setWinner(drawOne(result.tied) ?? null);
        else setRound({ candidates: result.tied, order: votingOrder(state), votes: {}, at: 0, second: true });
      };
      return (
        <Screen
          moon="none"
          scrollKey={`tie${second}`}
          top={<TopBar title={t('mayor.title')} backLabel={t('common.back')} onBack={back} />}
          bottom={<Button label={t(result.kind === 'elected' ? 'common.continue' : result.kind === 'draw' ? 'mayor.fate' : 'mayor.again')} onPress={next} />}
        >
          {result.kind !== 'elected' && (
            <ReadAloud label={t('common.readAloud')} lines={[t(result.kind === 'draw' ? 'mayor.stillTied' : 'mayor.tie', { names: joinNames(tied.map(name)) })]} />
          )}
          {posters()}
        </Screen>
      );
    }
    const vote = (target: number) => {
      const next = { ...round, votes: { ...votes, [voter]: target }, at: at + 1 };
      setRound(next);
      if (next.at < order.length) return;
      const result = electionResult(candidates, next.votes, second);
      if (result.kind === 'elected') setWinner(result.seat);
    };
    return (
      <Screen
        moon="none"
        scrollKey={`${second}${at}`}
        top={<TopBar title={t('mayor.title')} backLabel={t('common.back')} onBack={at > 0 || !second ? back : undefined} />}
      >
        <VoterHeader state={state} voter={voter} position={at} total={order.length} />
        {posters(vote, votes[voter])}
      </Screen>
    );
  }

  const start = () => setRound({ candidates: picked, order: votingOrder(state), votes: {}, at: 0, second: false });
  return (
    <Screen
      moon="none"
      scrollKey="candidates"
      top={<TopBar title="" backLabel={t('common.back')} onBack={again && router.canGoBack() ? () => router.back() : undefined} />}
      bottom={
        <>
          {picked.length > MAX_CANDIDATES ? (
            <Button label={t('mayor.drawThree')} onPress={() => setPicked(drawCandidates(picked))} />
          ) : picked.length === 1 ? (
            // One volunteer is mayor without a vote.
            <Button label={t('mayor.alone')} onPress={() => setWinner(picked[0] as number)} />
          ) : (
            <Button label={t('mayor.startVote')} disabled={picked.length === 0} onPress={start} />
          )}
          {picked.length === 0 && <Button kind="secondary" size="medium" label={t('mayor.random')} onPress={() => setWinner(drawOne(seats) ?? null)} />}
        </>
      }
    >
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <MayorBadge size={64} />
        <Txt style={[text.card, { fontSize: 15 }]} tone="gold" center>
          {t('mayor.title').toUpperCase()}
        </Txt>
        <Txt variant="small" tone={picked.length > MAX_CANDIDATES ? 'gold' : 'muted'} center>
          {t(picked.length > MAX_CANDIDATES ? 'mayor.tooMany' : 'mayor.hint')}
        </Txt>
      </View>
      {!again && <DblsSays what="mayor" />}
      <SeatGrid state={state} picked={picked} onChange={setPicked} max={state.players.length} only={seats} />
    </Screen>
  );
}

/** The crown flies to the winner's seat, then DBLS holds it up and shouts the news. */
function Crowning(props: { players: number; seat: number; name: string }) {
  const { t } = useNames();
  const { width, height } = useWindowDimensions();
  const table = Math.min(width - 64, height * 0.3, 300);
  const figure = Math.min(width - 96, height * 0.27, 290);
  const news = useEntrance(600, 1700);
  return (
    <View style={{ alignItems: 'center', gap: space.md }}>
      <PlayerTable players={props.players} wolves={0} size={table} crowned={props.seat} />
      <Animated.View style={{ alignSelf: 'stretch', opacity: news }}>
        <ReadAloud label={t('common.readAloud')} lines={[`${t('mayor.elected', { name: props.name })} ${t('mayor.longLive')}`, t('mayor.twice')]} />
      </Animated.View>
      <Animated.View style={{ alignItems: 'center', opacity: news, transform: [{ translateY: news.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }] }}>
        <Image source={crownPicture} style={{ width: figure, height: figure }} resizeMode="contain" />
      </Animated.View>
    </View>
  );
}
