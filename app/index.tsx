import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGame } from '@/state/GameStore';
import { Text } from '@/ui/AppText';
import { BloodTitle } from '@/ui/BloodTitle';
import { artStage, BottomShade, HomeScene } from '@/ui/HomeScene';
import { Button, styles, Txt } from '@/ui/kit';
import { color, font, radius, space } from '@/ui/theme';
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
  const [menuOpen, setMenuOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const stage = artStage(size.width, size.height, insets.top);

  // "BLOOD MOON" on two lines; a one-word name keeps the second line empty.
  const [first, ...rest] = t('app.name').toUpperCase().split(' ');
  const lines: [string, string] = [first ?? '', rest.join(' ')];

  return (
    <View style={{ flex: 1, backgroundColor: color.bgApp, overflow: 'hidden' }} onLayout={(e) => setSize(e.nativeEvent.layout)}>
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
      <CornerMenu
        top={insets.top + space.xs}
        open={menuOpen}
        onToggle={() => setMenuOpen((o) => !o)}
        items={[
          { label: t('menu.rules'), route: '/rules' },
          { label: t('menu.language'), route: '/language' },
        ]}
        openLabel={t('menu.open')}
        closeLabel={t('menu.close')}
      />
    </View>
  );
}

/** The menu in the top corner: an inked round button that opens a short list (How to play, Language). */
function CornerMenu(props: {
  top: number;
  open: boolean;
  onToggle: () => void;
  items: { label: string; route: '/rules' | '/language' }[];
  openLabel: string;
  closeLabel: string;
}) {
  const { top, open, onToggle, items } = props;
  return (
    <>
      {open && <Pressable accessibilityLabel={props.closeLabel} onPress={onToggle} style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0 }} />}
      <View style={{ position: 'absolute', top, end: space.xs, alignItems: 'flex-end', gap: space.sm }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={open ? props.closeLabel : props.openLabel}
          accessibilityState={{ expanded: open }}
          onPress={onToggle}
          hitSlop={8}
          style={({ pressed }) => ({
            // Small enough to stay clear of the title's tagline; hitSlop keeps the touch area at 48.
            width: 36,
            height: 36,
            borderRadius: radius.full,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pressed ? color.bgSecondaryPressed : 'rgba(18,3,10,0.72)',
            borderWidth: 1,
            borderColor: color.buttonGoldLine,
          })}
        >
          <Text style={{ color: color.textGold, fontSize: 17, lineHeight: 19 }}>{open ? '✕' : '☰'}</Text>
        </Pressable>
        {open && (
          <View
            style={{
              minWidth: 200,
              paddingVertical: space.xs,
              borderRadius: radius.xs,
              borderWidth: 1,
              borderColor: color.buttonGoldLine,
              backgroundColor: 'rgba(18,3,10,0.94)',
            }}
          >
            {items.map((item) => (
              <Pressable
                key={item.route}
                accessibilityRole="button"
                onPress={() => {
                  onToggle();
                  router.push(item.route);
                }}
                style={({ pressed }) => ({ paddingHorizontal: space.lg, paddingVertical: space.md, backgroundColor: pressed ? color.bgSecondaryPressed : 'transparent' })}
              >
                <Text style={{ fontFamily: font.display, fontSize: 15, letterSpacing: 1, color: color.textGold }}>{item.label.toUpperCase()}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </>
  );
}
