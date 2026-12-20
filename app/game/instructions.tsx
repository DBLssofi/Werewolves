import { router } from 'expo-router';
import { View } from 'react-native';
import { useGame } from '@/state/GameStore';
import { Button, Moon, Screen, TopBar, Txt } from '@/ui/kit';
import { ReadAloud } from '@/ui/Scroll';
import { space, text } from '@/ui/theme';
import { getRole } from '@/packs/werewolves/roles';
import { hasBriefing } from '@/ui/RoleBriefing';
import { useNames } from '@/ui/useNames';

export default function Instructions() {
  const game = useGame();
  const { t, role } = useNames(game.session?.state);
  const s = game.session?.state.settings;
  if (!s) return null;
  const summary = [
    s.discussionTimer === 'off'
      ? t('settings.timerOff')
      : `${s.discussionTimer === 'perPerson' ? t('settings.timerPerPerson') : t('settings.timerWhole')} (${s.discussionTimerSeconds}s)`,
    s.voting === 'open' ? t('settings.votingOpen') : t('settings.votingAnonymous'),
    `${t('settings.reveal')}: ${s.reveal === 'revealed' ? t('settings.revealRevealed') : t('settings.revealAnonymous')}`,
    `${t('settings.day1Tie')}: ${s.day1Tie === 'noExecution' ? t('settings.day1NoExecution') : t('settings.day1Revote')}`,
  ];
  // Roles in play are announced to everyone before the first night (decided by the user, 2026-12-20).
  const teamOrder = { werewolf: 0, village: 1, neutral: 2 } as const;
  const counts = new Map<string, number>();
  for (const p of game.session?.state.players ?? []) counts.set(p.roleId, (counts.get(p.roleId) ?? 0) + 1);
  const rolesInPlay = [...counts.entries()].sort((a, b) => teamOrder[getRole(a[0]).team] - teamOrder[getRole(b[0]).team]);
  const roleLines = rolesInPlay.map(([id, n]) =>
    t('instructions.rolesLine', {
      role: n > 1 ? t('instructions.rolesCount', { role: role(id), n }) : role(id),
      text: hasBriefing(id) ? t(`roles.${id}.brief.tell`) : t(`roles.${id}.text`),
    }),
  );
  return (
    <Screen
      moon="none"
      top={<TopBar title="" backLabel={t('common.back')} />}
      bottom={<Button label={t('instructions.nightFalls')} onPress={() => router.replace('/game/night')} />}
    >
      <View style={{ alignItems: 'center', gap: space.md, marginTop: space.lg }}>
        <Moon size={110} />
        <Txt style={[text.card, { fontSize: 15 }]} tone="gold" center>
          {t('instructions.title').toUpperCase()}
        </Txt>
      </View>
      <ReadAloud label={t('instructions.read')} lines={[t('instructions.line1'), ...summary.map((l) => `• ${l}`)]} />
      <ReadAloud label={t('instructions.rolesTitle')} lines={roleLines} />
    </Screen>
  );
}
