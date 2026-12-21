import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useGame } from '@/state/GameStore';
import { Button, Moon, Screen, Txt } from '@/ui/kit';
import { RoleSheet, RolesInPlay, rolesInPlay } from '@/ui/RolesInPlay';
import { RuleTiles } from '@/ui/RuleTiles';
import { ReadAloud } from '@/ui/Scroll';
import { space, text } from '@/ui/theme';
import { useNames } from '@/ui/useNames';

export default function Instructions() {
  const game = useGame();
  const { t } = useNames(game.session?.state);
  const [open, setOpen] = useState<number | null>(null);
  const s = game.session?.state.settings;
  if (!s) return null;
  const n = s.discussionTimerSeconds;
  const timer = s.discussionTimer === 'off' ? t('settings.timerOff') : t(s.discussionTimer === 'perPerson' ? 'instructions.rule.perPlayer' : 'instructions.rule.together', { n });
  // Roles in play are announced to everyone before the first night (decided by the user, 2026-12-20).
  const roles = rolesInPlay((game.session?.state.players ?? []).map((p) => p.roleId));
  return (
    <Screen
      moon="none"
      bottom={<Button label={t('instructions.nightFalls')} onPress={() => router.replace('/game/night')} />}
      overlay={<RoleSheet roles={roles} index={open} onIndex={setOpen} />}
    >
      <View style={{ alignItems: 'center' }}>
        <Moon size={90} />
        <Txt style={[text.card, { fontSize: 15 }]} tone="gold" center>
          {t('instructions.title').toUpperCase()}
        </Txt>
      </View>
      <RuleTiles
        rules={[
          { icon: 'timer', label: t('instructions.rule.timer'), value: timer },
          { icon: 'vote', label: t('instructions.rule.vote'), value: t(s.voting === 'open' ? 'instructions.rule.aloud' : 'settings.votingAnonymous') },
          { icon: 'card', label: t('settings.reveal'), value: t(s.reveal === 'revealed' ? 'settings.revealRevealed' : 'settings.revealAnonymous') },
          { icon: 'tie', label: t('settings.day1Tie'), value: t(s.day1Tie === 'noExecution' ? 'settings.day1NoExecution' : 'settings.day1Revote') },
        ]}
      />
      <View style={{ gap: space.xs, marginTop: space.sm }}>
        <Txt variant="heading" tone="gold" center>
          {t('instructions.rolesTitle')}
        </Txt>
        <Txt tone="muted" center>
          {t('instructions.rolesHint')}
        </Txt>
      </View>
      <RolesInPlay roles={roles} onOpen={setOpen} />
      <ReadAloud label={t('instructions.read')} lines={[t('instructions.line1')]} />
    </Screen>
  );
}
