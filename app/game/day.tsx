import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { joinNames } from '@/i18n/direction';
import { isNoVoteDay, isParalysed, voters } from '@/packs/werewolves/day';
import { dayComment } from '@/packs/werewolves/comments';
import { momentOf, type Command } from '@/packs/werewolves/session';
import { useGame } from '@/state/GameStore';
import { GameTopBar, PromptPanel, SeatGrid } from '@/ui/game';
import { DblsAside, DblsOathWarning, DblsSays } from '@/ui/Dbls';
import { deathsOfDay, EliminatedCards } from '@/ui/Eliminated';
import { Button, Counter, Panel, Screen, Txt } from '@/ui/kit';
import { space, text } from '@/ui/theme';
import { Note, PhaseHero, ReadAloud } from '@/ui/Scroll';
import { SpeakingPanel } from '@/ui/SpeakingPanel';
import { useNames } from '@/ui/useNames';
import { countVotes, VoteSummary, VoteTurn, type Ballot } from '@/ui/VotePanel';
import { parrotWord } from '@/ui/parrot';

type Power = 'raven' | 'dictator' | 'ruleBreak' | null;

export default function Day() {
  const game = useGame();
  const s = game.session;
  const { t, name, role, error } = useNames(s?.state);
  const [votes, setVotes] = useState<Record<number, number>>({});
  /** Whose vote is asked, when it isn't simply the first missing one (going back, or changing one). */
  const [asking, setAsking] = useState<number | null>(null);
  const [voting, setVoting] = useState(false);
  const [pending, setPending] = useState(false);
  const [penalties, setPenalties] = useState<Record<number, number>>({});
  const [power, setPower] = useState<Power>(null);
  const [picked, setPicked] = useState<number[]>([]);
  const [offence, setOffence] = useState<'role' | 'oath' | 'peek'>('role');
  const [err, setErr] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // A game that ends by day still shows who fell; only then comes the Game over screen.
  const over = s?.state.phase.kind === 'over';
  // A new vote (revote) starts with an empty ballot, and opens by itself.
  const revoteKey = s?.revote?.join(',') ?? '';
  useEffect(() => {
    setVotes({});
    setAsking(null);
    setVoting(revoteKey !== '');
  }, [revoteKey]);

  const moment = s && momentOf(s);
  if (!s || !moment || !('day' in moment) || s.state.phase.kind === 'night') return null;
  const state = s.state;
  const day = moment.day;
  const tied = s.revote ?? [];
  const mustVote = voters(state, tied, s.speaking);
  const voted = over || s.votedDay === day;
  const noVote = isNoVoteDay(state);
  const alive = (roleId: string) => state.players.find((p) => p.alive && p.roleId === roleId && !p.abilitiesRemoved);
  const raven = alive('raven');
  const judge = alive('judge');
  const dictator = alive('dictator');
  const parrot = state.players.find((p) => p.alive && p.roleId === 'parrot_wolf');
  const paralysedSeat = state.players.find((p) => p.alive && isParalysed(state, p.seat))?.seat;

  const run = (c: Command) => {
    const e = game.run(c);
    if (e) {
      setErr(error(e));
      return false;
    }
    setErr(null);
    return true;
  };

  const lastVote = [...s.log].reverse().find((e) => e.event.kind === 'vote');
  const lastResult = lastVote?.event.kind === 'vote' && 'day' in lastVote.at && lastVote.at.day === day ? lastVote.event.result : null;
  // Who the vote eliminated: the first death of the execution (the Bodyguard dies in the Prince's place).
  const execution = [...s.log].reverse().find((e) => e.event.kind === 'execution' && 'day' in e.at && e.at.day === day)?.event;
  const executedSeat = execution?.kind === 'execution' ? execution.deaths[0]?.seat : undefined;
  const resultText = (() => {
    if (!lastResult) return null;
    if (lastResult.kind === 'revote') return t('day.tie', { names: joinNames(lastResult.tied.map(name)) });
    if (lastResult.kind === 'noExecution') return t('day.noExecution');
    if (executedSeat !== undefined && executedSeat !== lastResult.seat) return t('day.inPlaceOf', { name: name(executedSeat), saved: name(lastResult.seat) });
    return t(lastResult.kind === 'sheep' ? 'day.sheep' : 'day.executed', { name: name(lastResult.seat) });
  })();
  const deaths = deathsOfDay(s.log, day);
  const deathLines = deaths.map((d) => {
    const line = d.seat === executedSeat && resultText ? resultText : t('dawn.died', { name: name(d.seat) });
    return state.settings.reveal === 'revealed' ? `${line} ${t('day.wasRole', { role: role(state.players[d.seat]?.roleId ?? '') })}` : line;
  });

  const blockingPrompts = s.prompts.some((p) => p.kind !== 'mayorSuccession' || p.mode === 'name');
  const canVote = !voted && !noVote && !blockingPrompts;

  if (voting && canVote) {
    // Votes that still count: a rule break may have removed a player since they were given.
    const ballot: Ballot = {};
    for (const v of mustVote) {
      const target = votes[v];
      if (target !== undefined && state.players[target]?.alive) ballot[v] = target;
    }
    const voter = asking !== null && mustVote.includes(asking) ? asking : mustVote.find((v) => ballot[v] === undefined);
    const position = voter === undefined ? mustVote.length : mustVote.indexOf(voter);
    const back = () => (position === 0 ? setVoting(false) : setAsking(mustVote[position - 1] as number));
    const vote = (target: number) => {
      const next = { ...ballot, [voter as number]: target };
      const before = countVotes(ballot, state.mayorSeat, tied)[target] ?? 0;
      const after = countVotes(next, state.mayorSeat, tied)[target] ?? 0;
      const defence = state.settings.voting === 'open' && state.settings.defenceSpeech && before < 3 && after >= 3;
      setNotice(defence ? t('day.defence', { name: name(target) }) : null);
      setVotes(next);
      setAsking(null);
    };
    const count = () => {
      const list = mustVote.map((v) => ({ voter: v, target: ballot[v] as number }));
      if (!run({ kind: 'vote', votes: list, penalties: s.revote ? {} : penalties })) return;
      setVotes({});
      setPenalties({});
      setNotice(null);
      setAsking(null);
      setVoting(false);
    };
    return (
      <Screen
        scrollKey={voter ?? 'summary'}
        moon="none"
        sky="day"
        top={<GameTopBar title={t(s.revote ? 'day.revoteTitle' : 'day.voteScreen')} onBack={back} />}
        bottom={
          voter === undefined ? (
            <Button label={t('day.submit')} onPress={count} />
          ) : (
            <Button kind="secondary" label={t(position === 0 ? 'day.backToDay' : 'day.previousVoter')} onPress={back} />
          )
        }
      >
        {notice && <Note lines={[notice]} />}
        {s.revote && position === 0 && resultText && <ReadAloud label={t('common.readAloud')} lines={[resultText]} />}
        {voter === undefined ? (
          <VoteSummary state={state} voters={mustVote} votes={ballot} tied={tied} onEdit={setAsking} />
        ) : (
          <VoteTurn state={state} voter={voter} position={position} total={mustVote.length} votes={ballot} tied={tied} onVote={vote} />
        )}
        {voter === undefined && paralysedSeat !== undefined && !s.revote && (
          <Panel>
            <Txt variant="small" tone="muted">
              {t('day.penalty')}: {name(paralysedSeat)}
            </Txt>
            <Counter
              small
              value={penalties[paralysedSeat] ?? 0}
              min={0}
              max={20}
              onChange={(n) => setPenalties({ ...penalties, [paralysedSeat]: n })}
              minusLabel={t('common.minus')}
              plusLabel={t('common.plus')}
            />
          </Panel>
        )}
        {err && (
          <Txt tone="accent" center>
            {err}
          </Txt>
        )}
      </Screen>
    );
  }

  return (
    <Screen moon="none" sky="day"
      top={<GameTopBar title={t('day.title', { n: day })} />}
      bottom={
        over ? (
          <Button label={t('over.see')} onPress={() => router.replace('/game/over')} />
        ) : (
          <Button
            label={t('day.nightFalls')}
            disabled={pending || blockingPrompts || s.revote !== null || (!voted && !noVote)}
            onPress={() => {
              if (run({ kind: 'endDay' })) router.replace('/game/night');
            }}
          />
        )
      }
    >
      {deaths.length === 0 && <PhaseHero title={t('day.title', { n: day })} sunSize={96} rise="day" />}
      {deaths.length > 0 && (
        <>
          <EliminatedCards key={deaths.length} state={state} deaths={deaths} />
          <ReadAloud label={t('common.readAloud')} lines={deathLines} />
          <DblsAside session={s} comment={dayComment(s)} />
        </>
      )}
      {/* Before the first discussion: an "I swear" slips out easily, and costs everyone the vote */}
      {day === 1 && canVote && !s.revote && <DblsSays what="oath" also="hint" />}
      {!voted && !noVote && <ReadAloud label={t('common.readAloud')} lines={[state.mayorSeat === null ? t('day.noMayor') : t('day.speaking')]} />}
      {canVote && !s.revote && (
        <SpeakingPanel key={day} state={state} speaking={s.speaking ?? null} onChoose={(c) => run({ kind: 'speakingOrder', ...c })} />
      )}
      {paralysedSeat !== undefined && !over && (
        <Txt variant="small" tone="gold">
          {t('dawn.paralysed', { name: name(paralysedSeat) })}
        </Txt>
      )}

      {/* Day powers, before the vote */}
      {!voted && !s.revote && (
        <Panel>
          <Txt style={[text.card, { fontSize: 14 }]} tone="gold">
            {t('day.powers').toUpperCase()}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {raven && <Button size="medium" kind={power === 'raven' ? 'primary' : 'secondary'} label={t('day.raven')} onPress={() => setPower('raven')} />}
            {judge && !noVote && <Button size="medium" kind="secondary" label={t('day.judge')} onPress={() => run({ kind: 'judge', seat: judge.seat })} />}
            {dictator && !noVote && <Button size="medium" kind={power === 'dictator' ? 'primary' : 'secondary'} label={t('day.dictator')} onPress={() => setPower('dictator')} />}
            <Button size="medium" kind={power === 'ruleBreak' ? 'primary' : 'secondary'} label={t('day.ruleBreak')} onPress={() => setPower('ruleBreak')} />
          </View>
          {parrot && !noVote && (
            <>
              <Txt variant="small" tone="gold">
                {t('day.parrot')} ({parrotWord(state, day)})
              </Txt>
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <Button size="medium" kind="secondary" label={t('day.parrotSaid')} onPress={() => setNotice(t('day.parrotSaid'))} />
                <Button size="medium" kind="secondary" label={t('day.parrotNot')} onPress={() => run({ kind: 'parrotCheck', said: false })} />
              </View>
            </>
          )}
          {power && (
            <>
              {power === 'ruleBreak' && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                  {(['role', 'oath', 'peek'] as const).map((o) => (
                    <Button key={o} size="medium" kind={offence === o ? 'primary' : 'secondary'} label={t(`day.offence.${o}`)} onPress={() => setOffence(o)} />
                  ))}
                </View>
              )}
              <SeatGrid state={state} picked={picked} onChange={setPicked} />
              {power === 'ruleBreak' && offence === 'oath' && !noVote && <DblsOathWarning />}
              <Button
                size="medium"
                label={t('common.confirm')}
                disabled={picked.length !== 1}
                onPress={() => {
                  const target = picked[0] as number;
                  const ok =
                    power === 'raven' && raven
                      ? run({ kind: 'ravenMark', seat: raven.seat, target })
                      : power === 'dictator' && dictator
                        ? run({ kind: 'coup', seat: dictator.seat, target })
                        : run({ kind: 'ruleBreak', seat: target, offence });
                  if (ok) {
                    setPower(null);
                    setPicked([]);
                  }
                }}
              />
            </>
          )}
        </Panel>
      )}

      {noVote && !voted && (
        <Txt variant="option" tone="gold">
          {t('day.noVoteToday')}
        </Txt>
      )}

      {/* The vote opens on its own screen, one player at a time */}
      {canVote && <Button label={t('day.startVote')} onPress={() => setVoting(true)} />}

      {notice && <Note lines={[notice]} />}
      {resultText && executedSeat === undefined && <ReadAloud label={t('common.readAloud')} lines={[resultText]} />}
      {err && (
        <Txt tone="accent" center>
          {err}
        </Txt>
      )}
      {!over && <PromptPanel onError={(e) => setErr(error(e))} onPending={setPending} />}
    </Screen>
  );
}
