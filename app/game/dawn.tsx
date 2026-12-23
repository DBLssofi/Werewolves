import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { joinNames } from '@/i18n/direction';
import type { Announcement } from '@/packs/werewolves/dawn';
import { dawnComment } from '@/packs/werewolves/comments';
import { ghostsAtDawn } from '@/packs/werewolves/nightPlan';
import { momentOf } from '@/packs/werewolves/session';
import { useGame } from '@/state/GameStore';
import { GameTopBar, PromptPanel } from '@/ui/game';
import { Button, Panel, Screen, Txt } from '@/ui/kit';
import { color, radius, space, text } from '@/ui/theme';
import { DblsAside } from '@/ui/Dbls';
import { NewsPage, type News } from '@/ui/DawnNews';
import { deathsAfterDawn, EliminatedCards } from '@/ui/Eliminated';
import { NewsDots } from '@/ui/NewsDots';
import { Note, PhaseHero, ReadAloud } from '@/ui/Scroll';
import { SignPicture } from '@/ui/SignPicture';
import { useNames } from '@/ui/useNames';

export default function Dawn() {
  const game = useGame();
  const s = game.session;
  const { t, name, role, error } = useNames(s?.state);
  const [letter, setLetter] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [risen, setRisen] = useState(false);
  // Which piece of news is on screen. -1: what the narrator does before the village wakes. After a reload in the middle
  // of a last shot or a new mayor, the news has been read: start at its end.
  const [page, setPage] = useState(() => {
    const log = s?.log ?? [];
    const dawnAt = log.map((e) => e.event.kind).lastIndexOf('dawn');
    return log.slice(dawnAt + 1).some((e) => e.event.kind !== 'ghostLetter') ? Infinity : -1;
  });
  // A game that ends at dawn still has its last news to read; only then comes the Game over screen.
  const over = s?.state.phase.kind === 'over';
  const moment = s && momentOf(s);
  if (!s || !moment || !('night' in moment) || s.state.phase.kind === 'day') return null;
  const night = moment.night;
  const dawnEntry = [...s.log].reverse().find((e) => e.event.kind === 'dawn');
  const announcements: Announcement[] = dawnEntry?.event.kind === 'dawn' ? dawnEntry.event.announcements : [];
  const revealed = s.state.settings.reveal === 'revealed';

  // Step 39: a Cursed who turned tonight is tapped before the village wakes. An infected player already met the wolves.
  const newWolves = s.state.players.filter(
    (p) => p.alive && p.roleId === 'cursed' && p.memory['toldTurnedNight'] === night,
  );
  const ghosts = ghostsAtDawn(s.state, night);
  const whispered = s.log.filter((e) => e.event.kind === 'ghostLetter' && 'night' in e.at && e.at.night === night);

  // Whoever fell after the news: the Hunter's last shot, the Cat's scratch.
  const later = deathsAfterDawn(s.log, night);
  const deathLine = (d: { seat: number; plague: boolean }) =>
    d.plague
      ? t('dawn.plague', { name: name(d.seat) })
      : revealed
        ? t('dawn.diedRole', { name: name(d.seat), role: role(s.state.players[d.seat]?.roleId ?? '') })
        : t('dawn.died', { name: name(d.seat) });

  // The news, in the order the Narrator Guide reads it (R7): all the deaths together, then one tap for each other piece.
  const quiet = announcements.some((a) => a.kind === 'quietNight') ? [t('dawn.quiet')] : [];
  const news = announcements.flatMap((a): News[] => {
    switch (a.kind) {
      case 'quietNight':
        return [];
      case 'deaths':
        if (a.deaths.length === 0) return [{ kind: quiet.length > 0 ? 'quiet' : 'nobody', lines: [...quiet, t('dawn.nobodyDied')] }];
        return [
          {
            kind: 'graves',
            graves: a.deaths.map((d) => ({ name: name(d.seat), role: revealed && !d.plague ? role(s.state.players[d.seat]?.roleId ?? '') : undefined })),
            lines: [...quiet, ...a.deaths.map(deathLine)],
          },
        ];
      case 'catAttacked':
        return [{ kind: 'cat', lines: [t('dawn.catAttacked')] }];
      case 'paralysed':
        return [{ kind: 'paralysed', name: name(a.seat), lines: [t('dawn.paralysed', { name: name(a.seat) })] }];
      case 'bear':
        return [{ kind: 'bear', lines: [a.growls ? t('dawn.bearGrowls') : t('dawn.bearQuiet')] }];
    }
  });
  const letters = whispered.flatMap((e) => (e.event.kind === 'ghostLetter' ? [t('dawn.ghostSay', { letter: e.event.letter })] : []));
  if (letters.length > 0) news.push({ kind: 'ghost', lines: letters });

  const before = newWolves.length > 0 || ghosts.length > 0;
  const at = Math.min(Math.max(page, before ? -1 : 0), news.length - 1);
  const last = at === news.length - 1;

  // ── while the village still sleeps ──
  if (at < 0) {
    return (
      <Screen
        moon="none"
        sky="dawn"
        scrollKey="before"
        top={<GameTopBar title={t('dawn.title')} />}
        bottom={<Button label={t('dawn.wakeVillage')} onPress={() => setPage(0)} />}
      >
        <PhaseHero title={t('dawn.tapWolfTitle')} sunSize={80} />
        {newWolves.length > 0 && (
          <>
            <SignPicture sign="claw" label={t('night.wolfSign')} />
            <Note lines={[t('dawn.tapWolf', { names: joinNames(newWolves.map((p) => p.name)) })]} />
          </>
        )}
        {ghosts.map((g) => {
          const said = whispered.find((e) => e.event.kind === 'ghostLetter' && e.event.seat === g);
          return (
            <Panel key={g}>
              <Txt variant="label" tone="muted">
                {t('dawn.ghost', { name: name(g) })}
              </Txt>
              {said && said.event.kind === 'ghostLetter' ? (
                <Txt variant="option" tone="gold">
                  {t('dawn.ghostSay', { letter: said.event.letter })}
                </Txt>
              ) : (
                <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
                  <TextInput
                    value={letter}
                    onChangeText={setLetter}
                    maxLength={2}
                    placeholder={t('dawn.ghostPlaceholder')}
                    placeholderTextColor={color.textMuted}
                    style={[text.option, { color: color.textPrimary, backgroundColor: color.bgSurface, borderRadius: radius.sm, width: 120, minHeight: 48, textAlign: 'center' }]}
                  />
                  <Button
                    size="medium"
                    label={t('common.confirm')}
                    onPress={() => {
                      const e = game.run({ kind: 'ghostLetter', seat: g, letter: letter.trim().toUpperCase() });
                      if (e) setErr(error(e));
                      else setLetter('');
                    }}
                  />
                </View>
              )}
            </Panel>
          );
        })}
        {err && (
          <Txt tone="accent" center>
            {err}
          </Txt>
        )}
      </Screen>
    );
  }

  return (
    <Screen moon="none" sky="dawn"
      scrollKey={at}
      top={<GameTopBar title={t('dawn.title')} onBack={at > (before ? -1 : 0) ? () => setPage(at - 1) : undefined} />}
      bottom={
        !last ? (
          <Button label={t('dawn.nextNews')} onPress={() => {
            setRisen(true);
            setPage(at + 1);
          }} />
        ) : over ? (
          <Button label={t('over.see')} onPress={() => router.replace('/game/over')} />
        ) : (
        <Button
          label={t('dawn.startDay')}
          disabled={pending || s.prompts.some((p) => p.kind !== 'mayorSuccession' || p.mode === 'name')}
          onPress={() => {
            const e = game.run({ kind: 'startDay' });
            if (e) setErr(error(e));
            else router.replace('/game/day');
          }}
        />
        )
      }
    >
      {/* The sun rises once, with the first piece of news, then stays up in the same place. */}
      <PhaseHero title={t('dawn.news')} sunSize={64} still={risen} />
      {/* What was already read stays above, faded. */}
      {at > 0 && (
        <View style={{ opacity: 0.6 }}>
          <ReadAloud lines={news.slice(0, at).flatMap((n) => n.lines)} />
        </View>
      )}
      <NewsPage key={at} news={news[at] as News} label={t('common.readAloud')} />
      {news.length > 1 && <NewsDots at={at} total={news.length} />}
      {last && later.length > 0 && (
        <>
          <EliminatedCards key={later.length} state={s.state} deaths={later} />
          <ReadAloud label={t('common.readAloud')} lines={later.map((d) => deathLine({ seat: d.seat, plague: false }))} />
        </>
      )}
      {last && <DblsAside session={s} comment={dawnComment(s)} />}
      {err && (
        <Txt tone="accent" center>
          {err}
        </Txt>
      )}
      {last && !over && <PromptPanel onError={(e) => setErr(error(e))} onPending={setPending} />}
    </Screen>
  );
}
