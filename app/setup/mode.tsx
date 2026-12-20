import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useGame } from '@/state/GameStore';
import { CardFan } from '@/ui/CardFan';
import { Screen, TopBar, Txt } from '@/ui/kit';
import { color, radius, space, text } from '@/ui/theme';
import { useNames } from '@/ui/useNames';

/** Classic (the app picks the roles) or Custom (the narrator picks): two tiles, each with a hand of cards. */
export default function Mode() {
  const { t, role } = useNames();
  const { updateDraft } = useGame();
  const choose = (mode: 'classic' | 'custom') => {
    updateDraft({ mode });
    router.push('/setup/roles');
  };
  return (
    <Screen moon="none" top={<TopBar title="" backLabel={t('common.back')} onBack={() => router.back()} />}>
      <Txt style={[text.card, { fontSize: 15, marginTop: space.lg }]} tone="gold" center>
        {t('mode.title').toUpperCase()}
      </Txt>
      <Tile
        primary
        fan={<CardFan roleIds={['seer', 'werewolf', 'witch']} names={role} />}
        title={t('mode.classic')}
        hint={t('mode.classicHint')}
        onPress={() => choose('classic')}
      />
      <Tile fan={<CardFan backs={3} />} title={t('mode.custom')} hint={t('mode.customHint')} onPress={() => choose('custom')} />
    </Screen>
  );
}

function Tile(props: { fan: ReactNode; title: string; hint: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${props.title}. ${props.hint}`}
      onPress={props.onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        gap: space.sm,
        paddingTop: space.lg,
        paddingBottom: space.lg,
        borderRadius: radius.xs,
        borderWidth: 2,
        borderBottomWidth: pressed ? 2 : 5,
        borderColor: color.buttonInk,
        backgroundColor: props.primary ? (pressed ? color.accentDeep : color.accentDarkest) : pressed ? color.bgSecondaryPressed : color.bgSecondary,
        transform: [{ translateY: pressed ? 3 : 0 }],
        overflow: 'hidden',
      })}
    >
      <View
        style={{
          position: 'absolute',
          top: 2,
          bottom: 2,
          start: 2,
          end: 2,
          borderRadius: 2,
          borderWidth: 1,
          borderColor: color.buttonGoldLine,
          opacity: props.primary ? 0.8 : 0.45,
        }}
      />
      {props.fan}
      <Txt style={[text.buttonLarge, { color: color.textGold }]}>{props.title.toUpperCase()}</Txt>
      <Txt variant="small" tone="muted">
        {props.hint}
      </Txt>
    </Pressable>
  );
}
