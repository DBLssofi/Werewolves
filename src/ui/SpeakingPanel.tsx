/**
 * Who speaks first and which way round (2026-12-23): the mayor's choice, entered in two taps. The direction is asked
 * as "who is next?" with the two names, so nobody has to work out left and right. The vote follows the same order.
 */
import { useState } from 'react';
import { View } from 'react-native';
import type { GameState } from '@/engine/state';
import { speakingOrder, type Speaking } from '@/packs/werewolves/day';
import { SeatGrid } from './game';
import { Button, Panel, Txt } from './kit';
import { MayorBadge } from './MayorBadge';
import { color, font, radius, space } from './theme';
import { useNames } from './useNames';

export function SpeakingPanel(props: { state: GameState; speaking: Speaking | null; onChoose: (s: Speaking) => void }) {
  const { state, speaking } = props;
  const { t, name } = useNames(state);
  const [first, setFirst] = useState<number | null>(null);
  const [changing, setChanging] = useState(false);
  const candidates = speakingOrder(state).filter((seat) => seat !== state.mayorSeat);
  if (candidates.length === 0) return null;

  if (speaking && !changing) {
    return (
      <Panel>
        <Txt variant="option" tone="gold">
          {t('day.order.title')}
        </Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
          {speakingOrder(state, speaking).map((seat, i) => (
            <View
              key={seat}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.xs,
                paddingHorizontal: space.md,
                paddingVertical: 4,
                borderRadius: radius.full,
                borderWidth: 1,
                borderColor: i === 0 ? color.selected : color.warmBorder,
                backgroundColor: color.warmDeep,
              }}
            >
              <Txt variant="small" tone="gold" style={{ fontFamily: font.display }}>
                {i + 1}
              </Txt>
              <Txt variant="small">{name(seat)}</Txt>
              {seat === state.mayorSeat && <MayorBadge size={18} />}
            </View>
          ))}
        </View>
        <Txt variant="small" tone="muted">
          {t('day.order.hint')}
        </Txt>
        <Button
          size="medium"
          kind="secondary"
          label={t('day.order.change')}
          onPress={() => {
            setFirst(null);
            setChanging(true);
          }}
        />
      </Panel>
    );
  }

  const choose = (step: 1 | -1) => {
    props.onChoose({ first: first as number, step });
    setChanging(false);
  };
  // The next speaker each way round. With two speakers both ways are the same.
  const next = first === null ? [] : ([1, -1] as const).map((step) => ({ step, seat: speakingOrder(state, { first, step }).filter((s) => s !== state.mayorSeat)[1] }));
  const ways = next.filter((w, i) => w.seat !== undefined && next.findIndex((x) => x.seat === w.seat) === i);
  return (
    <Panel>
      <Txt variant="option" tone="gold">
        {t('day.order.first')}
      </Txt>
      <SeatGrid state={state} picked={first === null ? [] : [first]} onChange={(p) => setFirst(p[0] ?? null)} only={candidates} />
      {first !== null && (
        <>
          <Txt variant="option" tone="gold">
            {t(ways.length > 1 ? 'day.order.next' : 'day.order.title')}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {ways.length > 1 ? (
              ways.map((w) => <Button key={w.step} size="medium" kind="secondary" label={name(w.seat as number)} onPress={() => choose(w.step)} />)
            ) : (
              <Button size="medium" label={t('common.confirm')} onPress={() => choose(1)} />
            )}
          </View>
        </>
      )}
    </Panel>
  );
}
