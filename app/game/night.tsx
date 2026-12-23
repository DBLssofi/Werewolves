import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import type { NightCall } from '@/engine/night';
import { joinNames } from '@/i18n/direction';
import { callSpec, targetChoices, toAction, type CallForm, type TargetChoices } from '@/packs/werewolves/callForms';
import { nightComment } from '@/packs/werewolves/comments';
import { MEM } from '@/packs/werewolves/memory';
import { actingRole, foolOffer, infectedTonight, SWAPPED_KINDS, swapped, witchSees } from '@/packs/werewolves/nightActions';
import { roleLinks } from '@/packs/werewolves/roleChange';
import { actsTonight, answeredForm, callKey, currentCalls, currentTaps, type Session } from '@/packs/werewolves/session';
import { useGame } from '@/state/GameStore';
import { GameTopBar, SeatGrid } from '@/ui/game';
import { DblsAside } from '@/ui/Dbls';
import type { Sign } from '@/ui/dblsPictures';
import { SignChoice, SignNote, SignPicture } from '@/ui/SignPicture';
import { CallHero, Nightfall, Note, ReadAloud, SleepSheet } from '@/ui/Scroll';
import { Button, Moon, Panel, Screen, Txt } from '@/ui/kit';
import { color, space, text } from '@/ui/theme';
import { RoleBriefing } from '@/ui/RoleBriefing';
import { useNames } from '@/ui/useNames';
import { movesFor, YourMove, type Move } from '@/ui/YourMove';
import { parrotWord } from '@/ui/parrot';

/** The sign a player makes to choose between two powers (the scripts read them aloud). */
const FORM_SIGN: Partial<Record<CallForm['id'], Sign>> = {
  packVictim: 'thumbUp',
  packInfect: 'bite',
  forgeShield: 'palm',
  forgeSword: 'fist',
  puppetSight: 'thumbUp',
  puppetPoison: 'fist',
};

type Item =
  | { key: string; kind: 'taps' }
  | { key: string; kind: 'aloud'; call: NightCall }
  | { key: string; kind: 'pack'; call: NightCall }
  | { key: string; kind: 'holder'; call: NightCall; seat: number; acting: boolean };

/** Tonight's to-do list, rebuilt after every action (a prayer or a jail changes later calls). */
function items(s: Session): Item[] {
  const list: Item[] = [];
  const night = s.night?.night ?? 0;
  const wildChildren = s.state.players.filter((p) => p.alive && p.roleId === 'wild_child' && p.memory['toldTurnedNight'] === night);
  if (currentTaps(s).length > 0 || wildChildren.length > 0) list.push({ key: '0:taps', kind: 'taps' });
  for (const call of currentCalls(s)) {
    if (call.aloudOnly) list.push({ key: callKey(call), kind: 'aloud', call });
    else if (call.callId === 'pack') list.push({ key: callKey(call), kind: 'pack', call });
    else {
      for (const seat of call.acting) list.push({ key: callKey(call, seat), kind: 'holder', call, seat, acting: true });
      for (const seat of call.crossed) list.push({ key: callKey(call, seat), kind: 'holder', call, seat, acting: actsTonight(s, call, seat) });
    }
  }
  return list;
}

/** The night, with nightfall drawn over its first screen (once per night: this route stays open all night). */
export default function NightScreen() {
  const game = useGame();
  const { t } = useNames(game.session?.state);
  const phase = game.session?.state.phase;
  const n = phase?.kind === 'night' ? phase.night : 0;
  return (
    <View style={{ flex: 1 }}>
      <Night />
      {n > 0 && <Nightfall key={n} title={t('night.title', { n })} fromDay={n > 1} />}
    </View>
  );
}

function Night() {
  const game = useGame();
  const s = game.session;
  const { t, name, role, error } = useNames(s?.state);
  const [picked, setPicked] = useState<number[]>([]);
  const [form, setForm] = useState<CallForm | null>(null);
  const [err, setErr] = useState<string | null>(null);
  // The "go back to sleep" panel is up (opened by a choice, a skip or Next).
  const [sleeping, setSleeping] = useState(false);

  const todo = s ? items(s).filter((i) => !s.nightDone.includes(i.key)) : [];
  const item = todo[0];
  const itemKey = item?.key ?? 'end';
  useEffect(() => {
    setPicked([]);
    setForm(null);
    setErr(null);
    setSleeping(false);
  }, [itemKey]);

  // After a reload, until the saved game is back (`RestoreGame` in the root layout).
  if (!s) return null;
  if (!s.night) {
    return (
      <Screen moon="none" bottom={<Button label={t('common.continue')} onPress={() => router.replace('/game/dawn')} />}>
        <View style={{ alignItems: 'center', marginTop: 120 }}>
          <Moon size={140} />
        </View>
      </Screen>
    );
  }
  const night = s.night.night;
  const state = s.state;

  // One command for both: a second `run` in the same tap would start from the old game and lose the first.
  const finish = (woken: number[]) => game.run({ kind: 'callDone', key: itemKey, woken });

  // ── all calls done ──
  if (!item) {
    return (
      <Screen moon="none"
        top={<GameTopBar title={t('night.title', { n: night })} />}
        bottom={
          <Button
            label={t('night.resolve')}
            onPress={() => {
              const e = game.run({ kind: 'resolveDawn' });
              if (e) setErr(error(e));
              else router.replace('/game/dawn');
            }}
          />
        }
      >
        <View style={{ alignItems: 'center', gap: space.lg, marginTop: 100 }}>
          <Moon size={140} />
          <Txt style={[text.card, { fontSize: 15 }]} tone="gold" center>
            {t('night.nobodyActs').toUpperCase()}
          </Txt>
        </View>
      </Screen>
    );
  }

  // ── step 0 taps ──
  if (item.kind === 'taps') {
    const wildChildren = state.players.filter((p) => p.alive && p.roleId === 'wild_child' && p.memory['toldTurnedNight'] === night);
    return (
      <Screen moon="none" top={<GameTopBar title={t('night.title', { n: night })} />} bottom={<Button label={t('common.next')} onPress={() => finish([])} />}>
        <View style={{ alignItems: 'center', gap: space.sm, marginTop: space.lg }}>
          <Moon size={110} />
          <Txt style={[text.card, { fontSize: 15 }]} tone="gold" center>
            {t('night.taps').toUpperCase()}
          </Txt>
        </View>
        {wildChildren.length > 0 && <SignPicture sign="claw" label={t('night.wolfSign')} />}
        <Panel style={{ borderColor: color.selected }}>
          {currentTaps(s).map((tap) => (
            <Txt key={`${tap.seat}${tap.kind}`}>
              {tap.kind === 'newRole'
                ? t('night.tapRole', { name: name(tap.seat), role: role(tap.roleId) })
                : t('night.tapShadow', { name: name(tap.seat), powers: joinNames(tap.powers.map(role)) })}
            </Txt>
          ))}
          {wildChildren.map((p) => (
            <Txt key={`wc${p.seat}`}>{t('dawn.tapWolf', { names: p.name })}</Txt>
          ))}
        </Panel>
      </Screen>
    );
  }

  const call = item.call;
  const callName = call.callId === 'pack' ? t('calls.pack') : call.callId === 'swordHolder' ? t('calls.swordHolder') : role(call.callId);
  const roleScript =
    call.callId === 'pack' ? t('calls.packScript') : call.callId === 'swordHolder' ? t('calls.swordHolderScript') : t(`roles.${call.callId}.script`, { defaultValue: '' });
  // Triple Face is the Seer on Night 1 and the Witch on Night 2: each has its own words.
  const script = (call.callId === 'triple_face' && t(`roles.triple_face.scriptNight${night}`, { defaultValue: '' })) || roleScript;
  const sleepLine =
    call.callId === 'pack' ? t('calls.packSleep') : call.callId === 'swordHolder' ? t('calls.swordHolderSleep') : t(`roles.${call.callId}.sleep`, { defaultValue: '' });
  const portrait = call.callId === 'pack' ? 'werewolf' : call.callId === 'swordHolder' ? undefined : call.callId;

  // ── a dead role in an Anonymous game: call aloud, nobody wakes ──
  if (item.kind === 'aloud') {
    return (
      <Screen
        moon="none"
        top={<GameTopBar title={t('night.title', { n: night })} />}
        bottom={<Button label={t('common.next')} onPress={() => (sleepLine ? setSleeping(true) : finish([]))} />}
        overlay={
          <SleepSheet
            visible={sleeping}
            label={t('common.readAloud')}
            lines={[sleepLine]}
            button={<Button label={t('common.next')} onPress={() => finish([])} />}
          />
        }
      >
        <CallHero roleId={portrait} title={callName} acting={[]} />
        {script ? <ReadAloud label={t('common.readAloud')} lines={[script]} /> : null}
        <Note lines={[t('night.aloud')]} />
      </Screen>
    );
  }

  const seat = item.kind === 'holder' ? item.seat : undefined;
  const acting = item.kind === 'pack' ? call.acting.length > 0 : item.acting;
  const holder = seat === undefined ? undefined : state.players[seat];
  const copying = holder && holder.roleId === 'doppelganger' && call.callId !== 'doppelganger';
  const title = copying ? t('night.asRole', { role: role('doppelganger'), copied: callName }) : callName;
  // The briefing for this call: the pack's also covers the Alpha's choice and, on Night 1, pointing out the Dream Wolf.
  const briefRoles =
    item.kind === 'pack'
      ? [
          'werewolf',
          ...(state.players.some((p) => p.alive && p.roleId === 'alpha_wolf') ? ['alpha_wolf'] : []),
          ...(night === 1 && state.players.some((p) => p.alive && p.roleId === 'dream_wolf') ? ['dream_wolf'] : []),
        ]
      : call.callId === 'swordHolder'
        ? []
        : [call.callId];
  // Open by itself the first time this call is played in the game.
  const calledBefore = s.log.some(
    (e) =>
      e.event.kind === 'nightAction' &&
      'night' in e.at &&
      e.at.night < night &&
      (item.kind === 'pack' ? e.event.action.kind === 'packVictim' : 'seat' in e.event.action && e.event.action.seat === seat),
  );
  // Infected tonight (known since the wolves' call) or earlier: this player now plays for the wolves.
  const tonight = infectedTonight(state, s.night);
  const isInfected = (x: number) => state.players[x]?.infected === true || x === tonight;
  const woken = item.kind === 'pack' ? [...call.acting, ...call.crossed] : [seat as number];
  const spec = callSpec(call.callId, { state, night, step: call.step, seat });
  // On a Priest night the wolves wake without a victim.
  const allForms = acting && call.restriction !== 'noKill' ? spec.forms : [];
  // Only offer who the rules accept. A form nobody can be chosen for (a used potion, nobody shown to heal) is left out.
  const choices = new Map<string, TargetChoices>(allForms.map((f) => [f.id, targetChoices(state, s.night as NonNullable<typeof s.night>, f, seat ?? -1)]));
  const seatsFor = (f: CallForm) => choices.get(f.id)?.seats ?? [];
  const needsSeats = (f: CallForm) => f.input === 'one' || f.input === 'two';
  const forms = allForms.filter((f) => !needsSeats(f) || seatsFor(f).length > 0);
  // Two powers told apart by a sign: DBLS shows what each one looks like, and a tap on him chooses it.
  const signed = forms.filter((f) => FORM_SIGN[f.id]).length > 1 ? forms.filter((f) => FORM_SIGN[f.id]) : [];
  const leftOut = allForms.filter((f) => !forms.includes(f));
  const activeForm = form ?? (forms.length === 1 ? forms[0] ?? null : null);
  // Read from the game, not kept on this screen: after a reload or an undo, a choice already made is not asked again.
  const answered = acting ? answeredForm(s, call, seat) : null;
  const done = answered !== null && !(answered.repeatable && forms.length > 0);
  // The pack must choose a victim, a Cat must scratch a wolf and a Guest must visit: no skipping (Role Compendium).
  const mustAct = forms.length > 0 && (call.callId === 'pack' || call.callId === 'cat' || call.callId === 'guest');
  // The Witch heals the one player she was shown: one button, no list.
  const healSeat = forms.some((f) => f.id === 'heal') ? choices.get('heal')?.seats[0] : undefined;
  const formLabel = (f: CallForm) => (f.id === 'heal' && healSeat !== undefined ? t('forms.healName', { name: name(healSeat) }) : t(`forms.${f.id}`));

  const submit = (roleId?: string, chosen: number[] = picked, which: CallForm | null = activeForm) => {
    if (!which) return;
    const action = toAction(which.id, seat ?? -1, chosen, roleId);
    const e = game.run({ kind: 'nightAction', action });
    if (e) return setErr(error(e));
    setErr(null);
    setPicked([]);
  };

  return (
    <Screen moon="none"
      top={<GameTopBar title={t('night.title', { n: night })} />}
      bottom={
        <>
          {acting && activeForm && !done && activeForm.input !== 'role' && activeForm.id !== 'heal' && (
            <Button
              label={t('common.confirm')}
              disabled={picked.length !== (activeForm.input === 'two' ? 2 : activeForm.input === 'one' ? 1 : 0)}
              onPress={() => submit()}
            />
          )}
          {!(mustAct && !done) && (
            <Button
              kind={done || !acting || forms.length === 0 ? 'primary' : 'secondary'}
              label={done || !acting || forms.length === 0 ? t('common.next') : t('night.skip')}
              onPress={() => (sleepLine ? setSleeping(true) : finish(woken))}
            />
          )}
        </>
      }
      overlay={
        <SleepSheet
          visible={sleepLine !== '' && (sleeping || done)}
          label={t('common.readAloud')}
          lines={[sleepLine]}
          result={answered ? <LastResult /> : undefined}
          button={
            <>
              <Button label={t('common.next')} onPress={() => finish(woken)} />
              {/* The sheet covers the top bar's undo: a mis-tap is corrected here. */}
              {answered && game.canUndo && (
                <Button
                  kind="secondary"
                  size="medium"
                  label={t('common.undo')}
                  onPress={() => {
                    game.back();
                    setSleeping(false);
                  }}
                />
              )}
            </>
          }
        />
      }
    >
      <CallHero
        roleId={copying ? 'doppelganger' : portrait}
        title={title}
        wakeLabel={acting ? t('night.acting') : t('night.crossed')}
        acting={item.kind === 'pack' ? call.acting.map(name) : acting ? woken.map(name) : []}
        crossed={item.kind === 'pack' ? call.crossed.map(name) : acting ? [] : woken.map(name)}
        infected={woken.filter(isInfected).map(name)}
        infectedNote={seat !== undefined && isInfected(seat) ? t('night.infectedSign', { name: name(seat) }) : undefined}
      />
      {!acting && <SignPicture sign="crossed" label={t('night.crossedSign')} size={130} />}
      {script ? <ReadAloud label={t('common.readAloud')} lines={[script]} /> : null}
      {acting && <YourMove moves={[...pointing(s, call, seat, t, name), ...movesFor(activeForm?.id, t)]} />}
      <RoleBriefing key={item.key} roleIds={briefRoles} initiallyOpen={!calledBefore} />
      {acting && <Info s={s} call={call} />}
      {acting && forms.length > 1 && !done && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {signed.length > 0 && (
            <SignChoice
              signs={signed.map((f) => ({ id: f.id, sign: FORM_SIGN[f.id] as Sign, label: t(`forms.${f.id}`) }))}
              chosen={activeForm?.id}
              onChoose={(id) => setForm(signed.find((f) => f.id === id) ?? null)}
            />
          )}
          {forms.filter((f) => !signed.includes(f)).map((f) => (
            <Button
              key={f.id}
              size="medium"
              kind={activeForm?.id === f.id ? 'primary' : 'secondary'}
              label={formLabel(f)}
              onPress={() => (f.id === 'heal' && healSeat !== undefined ? submit(undefined, [healSeat], f) : setForm(f))}
            />
          ))}
        </View>
      )}
      {acting && !done && leftOut.length > 0 && (
        <View>
          {leftOut.map((f) => {
            const why = choices.get(f.id)?.reason;
            return (
              <Txt key={f.id} variant="small" tone="muted">
                {t(`forms.${f.id}`)}: {why ? error(why) : t('night.nobodyToChoose')}
              </Txt>
            );
          })}
        </View>
      )}
      {acting && activeForm && !done && activeForm.id === 'heal' && healSeat !== undefined && forms.length === 1 && (
        <Button label={formLabel(activeForm)} onPress={() => submit(undefined, [healSeat], activeForm)} />
      )}
      {acting && activeForm && !done && activeForm.id !== 'heal' && (
        <>
          <Txt style={[text.card, { fontSize: 13 }]} tone="gold">
            {activeForm.input === 'role' ? t('night.pickRole') : activeForm.input === 'two' ? t('night.pickTwo') : activeForm.input === 'one' ? `${t(`forms.${activeForm.id}`)} · ${t('night.pickOne')}` : t(`forms.${activeForm.id}`)}
          </Txt>
          {activeForm.input === 'role' && seat !== undefined && (
            <View style={{ gap: space.sm }}>
              {foolOffer(state, seat).map((id) => (
                <Button key={id} kind="secondary" label={role(id)} onPress={() => submit(id)} />
              ))}
            </View>
          )}
          {(activeForm.input === 'one' || activeForm.input === 'two') && (
            <SeatGrid
              state={state}
              picked={picked}
              onChange={setPicked}
              max={activeForm.input === 'two' ? 2 : 1}
              only={seatsFor(activeForm)}
            />
          )}
          {activeForm.input === 'none' && <Button label={t(`forms.${activeForm.id}`)} onPress={() => submit()} />}
        </>
      )}
      {err && (
        <Txt tone="accent" center>
          {err}
        </Txt>
      )}
      {answered && !sleepLine && <LastResult />}
    </Screen>
  );
}

/** Whom to point at before the choice: the Witch's victim, the wolves, the Seer, the players a role is linked to. */
function pointing(s: Session, call: NightCall, seat: number | undefined, t: (key: string, o?: Record<string, unknown>) => string, name: (seat: number) => string): Move[] {
  const state = s.state;
  const night = s.night?.night ?? 0;
  const { info } = callSpec(call.callId);
  const holder = seat === undefined ? undefined : state.players[seat];
  const acting = holder ? actingRole(holder, night) : call.callId;
  if (acting === 'witch' || (acting === 'triple_face' && night === 2)) {
    const victim = s.night ? witchSees(state, s.night) : null;
    return [victim === null ? { hand: 'crossed', label: t('night.witchSeesNobody') } : { hand: 'point', label: t('night.witchSees', { name: name(victim) }) }];
  }
  const scratch = callSpec(call.callId).forms.find((f) => f.id === 'catScratch');
  const seats =
    scratch && s.night
      ? targetChoices(state, s.night, scratch, seat ?? -1).seats
      : info === 'linked' && seat !== undefined
      ? roleLinks(state, seat)
      : info === 'wolves'
        ? state.players.filter((p) => p.alive && (p.infected || p.turned || (p.team === 'werewolf' && p.roleId !== 'minion'))).map((p) => p.seat)
        : info === 'seer'
          ? state.players.filter((p) => p.alive && p.roleId === 'seer').map((p) => p.seat)
          : [];
  return seats.length > 0 ? [{ hand: 'point', label: t('night.linked', { names: joinNames(seats.map(name)) }) }] : [];
}

/** What the narrator says or shows on the phone before the choice. */
function Info({ s, call }: { s: Session; call: NightCall }) {
  const { t } = useNames(s.state);
  const state = s.state;
  const night = s.night?.night ?? 0;
  const spec = callSpec(call.callId);
  const lines: string[] = [];
  if (call.callId === 'pack' && state.players.some((p) => p.alive && p.roleId === 'alpha_wolf')) lines.push(t('calls.alpha'));
  if (spec.info === 'packMeets' && night === 1) {
    lines.push(t('night.packMeets'));
    const dream = state.players.find((p) => p.alive && p.roleId === 'dream_wolf' && p.memory[MEM.awake] !== true);
    if (dream) lines.push(t('night.dreamWolf', { name: dream.name }));
  }
  if (spec.info === 'word') lines.push(t('night.word', { word: parrotWord(state, night) }));
  if (spec.info === 'secretSign') lines.push(t('night.secretSign'));
  if (lines.length === 0) return null;
  return <Note lines={lines} />;
}

/** The result of the last action, read from the log (answers, cards to show, failures). */
function LastResult() {
  const game = useGame();
  const s = game.session;
  const { t, name, role } = useNames(s?.state);
  const last = s?.log[s.log.length - 1]?.event;
  if (!last || last.kind !== 'nightAction') return null;
  const r = last.result;
  const lines: string[] = [];
  if (r.answer) lines.push(t(`night.meaning.${last.action.kind}.${r.answer}`, { defaultValue: t(`night.answer.${r.answer}`) }));
  if (r.group) lines.push(t('night.group', { names: joinNames(r.group.map(name)) }));
  if (r.failed) lines.push(t('night.failed'));
  if (r.shownRole && !r.failed) lines.push(t('night.shown', { role: role(r.shownRole) }));
  if (r.linked && r.linked.length > 0) lines.push(t('night.linked', { names: joinNames(r.linked.map(name)) }));
  if (r.tapped !== undefined) lines.push(t('night.tapped', { name: name(r.tapped) }));
  if (last.action.kind === 'forge' && !r.failed) lines.push(t('night.forged', { name: name(last.action.target) }));
  if (r.told !== undefined) lines.push(r.told === null ? t('night.infectedNobody') : t('night.infectedTold', { name: name(r.told) }));
  if (last.action.kind === 'bind') lines.push(t('moves.lovers', { role: role(s?.state.players[last.action.seat]?.roleId ?? ''), names: joinNames([last.action.a, last.action.b].map(name)) }));
  if (lines.length === 0) {
    // Nothing to show or answer: say who was chosen, so the narrator can check before moving on.
    const act = last.action as { target?: number; a?: number; b?: number };
    const chosen = [act.target, act.a, act.b].filter((x): x is number => typeof x === 'number' && x >= 0);
    lines.push(chosen.length > 0 ? t('night.chosen', { names: joinNames(chosen.map(name)) }) : t('common.done'));
  }
  // The Troublemaker's swap: say where the choice really lands. An infection already names the right player.
  if (s?.night && r.told === undefined && SWAPPED_KINDS.has(last.action.kind) && 'target' in last.action) {
    const lands = swapped(s.night, last.action.target as number);
    if (lands !== last.action.target) lines.push(t('night.swapped', { name: name(lands) }));
  }
  if (r.spread !== undefined) lines.push(t('night.spread', { name: name(r.spread) }));
  // The gesture to copy now: the answer, crossed arms for a failure, the wolf sign for a new wolf, the item for its owner.
  const act = last.action;
  const sign: Sign | null = r.failed
    ? 'crossed'
    : r.answer
      ? act.kind === 'seerCheck' && r.answer === 'thumbDown'
        ? 'claw'
        : r.answer
      : typeof r.told === 'number'
        ? 'claw'
        : act.kind === 'forge'
          ? act.item === 'shield'
            ? 'palm'
            : 'fist'
          : null;
  // The hand to use now: hold up the card, or tap the two Lovers.
  const hand = !r.failed && r.shownRole ? 'card' : act.kind === 'bind' ? 'tap' : null;
  return (
    <>
      {hand ? <YourMove moves={[{ hand, label: lines.join('\n') }]} /> : sign ? <SignNote sign={sign} lines={lines} /> : <Note lines={lines} />}
      <DblsAside session={s} comment={nightComment(s)} />
    </>
  );
}
