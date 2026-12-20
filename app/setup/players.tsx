import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { MAX_PLAYERS, MIN_PLAYERS, suggestedWolves } from '@/engine/setup';
import { useGame } from '@/state/GameStore';
import { Button, Screen, StepButton, TopBar, Txt } from '@/ui/kit';
import { PlayerTable, TableNumber } from '@/ui/PlayerTable';
import { space, text } from '@/ui/theme';
import { useNames } from '@/ui/useNames';

/** How many players: a card back is dealt around the moon for each one, the suggested wolves glowing red. */
export default function Players() {
  const { t } = useNames();
  const { draft, updateDraft } = useGame();
  const [width, setWidth] = useState(0);
  const players = draft.players;
  const wolves = suggestedWolves(players);
  const size = Math.min(width, 340);
  const set = (n: number) => updateDraft({ players: Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, n)) });

  return (
    <Screen
      moon="none"
      top={<TopBar title="" backLabel={t('common.back')} onBack={() => router.back()} />}
      bottom={<Button label={t('common.confirm')} onPress={() => router.push('/setup/settings')} />}
    >
      <View style={{ alignItems: 'center', gap: space.xl, marginTop: space.xl }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Txt style={[text.card, { fontSize: 15 }]} tone="gold" center>
          {t('players.title').toUpperCase()}
        </Txt>
        {size > 0 && (
          <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            <PlayerTable players={players} wolves={wolves} size={size} />
            <View style={{ position: 'absolute' }} accessibilityLiveRegion="polite">
              <TableNumber value={players} size={size} />
            </View>
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.x2 * 3 }}>
          <StepButton glyph="−" size={52} label={t('common.minus')} disabled={players <= MIN_PLAYERS} onPress={() => set(players - 1)} />
          <StepButton glyph="+" size={52} label={t('common.plus')} disabled={players >= MAX_PLAYERS} onPress={() => set(players + 1)} />
        </View>
        <Txt tone="muted" center>
          {t('players.hint', { wolves })}
        </Txt>
      </View>
    </Screen>
  );
}
