import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGame } from '@/state/GameStore';
import { BloodTitle } from '@/ui/BloodTitle';
import { artStage, BottomShade, HomeScene } from '@/ui/HomeScene';
import { Button, styles, Txt } from '@/ui/kit';
import { color } from '@/ui/theme';
import { useNames } from '@/ui/useNames';
import { routeFor } from '@/ui/routeFor';

/** Home: the village under the blood moon, the title, and the way into a game. */
export default function Home() {
  const { t } = useNames();
  const game = useGame();
  const saved = game.saved;
  const alive = saved?.state.players.filter((p) => p.alive).length ?? 0;
  const phase = saved?.state.phase;
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [bottomHeight, setBottomHeight] = useState(0);
  const insets = useSafeAreaInsets();
  const stage = artStage(size.width, size.height, insets.top);

  // "BLOOD MOON" on two lines; a one-word name keeps the second line empty.
  const [first, ...rest] = t('app.name').toUpperCase().split(' ');
  const lines: [string, string] = [first ?? '', rest.join(' ')];

  return (
    <View style={{ flex: 1, backgroundColor: color.bgApp }} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      {size.width > 0 && <HomeScene width={size.width} height={size.height} top={insets.top} />}
      <BottomShade height={bottomHeight + 90} />
      {/* The title sits on the picture's own grid, exactly where it was in the approved preview. */}
      {size.width > 0 && (
        <View style={{ position: 'absolute', left: stage.left, top: stage.top }}>
          <BloodTitle lines={lines} tagline={t('app.tagline').toUpperCase()} width={stage.width} />
        </View>
      )}
      <SafeAreaView style={{ flex: 1, justifyContent: 'flex-end' }} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.bottom} onLayout={(e) => setBottomHeight(e.nativeEvent.layout.height)}>
          {saved && phase && phase.kind !== 'over' && (
            <>
              <Txt variant="card" tone="gold" center>
                {phase.kind === 'night' ? t('home.resumeHint', { night: phase.night, alive }) : t('home.resumeDay', { day: phase.day, alive })}
              </Txt>
              <Button
                label={t('home.resume')}
                onPress={() => {
                  game.resume();
                  router.push(routeFor(saved));
                }}
              />
              <Button kind="secondary" size="medium" label={t('home.discard')} onPress={() => void game.discard()} />
            </>
          )}
          <Button
            kind={saved ? 'secondary' : 'primary'}
            label={t('home.start')}
            onPress={() => {
              game.newGame();
              router.push('/setup/players');
            }}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}
