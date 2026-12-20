import { router } from 'expo-router';
import { View } from 'react-native';
import { useGame } from '@/state/GameStore';
import { Button, Moon, Screen, TopBar, Txt } from '@/ui/kit';
import { ReadAloud } from '@/ui/Scroll';
import { space, text } from '@/ui/theme';
import { useNames } from '@/ui/useNames';

export default function Instructions() {
  const game = useGame();
  const { t } = useNames(game.session?.state);
  const s = game.session?.state.settings;
  if (!s) return null;
  const summary = [
    s.discussionTimer === 'off' ? t('settings.timerOff') : `${s.discussionTimer === 'perPerson' ? t('settings.timerPerPerson') : t('settings.timerWhole')} (${s.discussionTimerSeconds}s)`,
    s.voting === 'open' ? t('settings.votingOpen') : t('settings.votingAnonymous'),
    `${t('settings.reveal')}: ${s.reveal === 'revealed' ? t('settings.revealRevealed') : t('settings.revealAnonymous')}`,
    `${t('settings.day1Tie')}: ${s.day1Tie === 'noExecution' ? t('settings.day1NoExecution') : t('settings.day1Revote')}`,
  ];
  return (
    <Screen moon="none" top={<TopBar title="" backLabel={t('common.back')} />} bottom={<Button label={t('instructions.nightFalls')} onPress={() => router.replace('/game/night')} />}>
      <View style={{ alignItems: 'center', gap: space.md, marginTop: space.lg }}>
        <Moon size={110} />
        <Txt style={[text.card, { fontSize: 15 }]} tone="gold" center>
          {t('instructions.title').toUpperCase()}
        </Txt>
      </View>
      <ReadAloud label={t('instructions.read')} lines={[t('instructions.line1'), ...summary.map((l) => `• ${l}`)]} />
    </Screen>
  );
}
