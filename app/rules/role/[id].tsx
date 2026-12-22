import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { getRole, ROLE_GROUPS, ROLES } from '@/packs/werewolves/roles';
import { Button, RoleCard, Screen, TopBar, Txt } from '@/ui/kit';
import { space } from '@/ui/theme';
import { DblsButton, DblsTalk } from '@/ui/Dbls';
import { BriefingBody, hasBriefing } from '@/ui/RoleBriefing';
import { useNames } from '@/ui/useNames';

/** Library order: by group, as on the role library screen. */
const ORDER = ROLE_GROUPS.flatMap((g) => ROLES.filter((r) => r.group === g).map((r) => r.id));

/** One role from the library: the card, its quote, its team and how it plays. */
export default function RolePage() {
  const { t, role } = useNames();
  const params = useLocalSearchParams<{ id: string }>();
  const id: string = ORDER.includes(params.id ?? '') ? (params.id as string) : 'villager';
  const def = getRole(id);
  const [talking, setTalking] = useState(false);
  const next = ORDER[(ORDER.indexOf(id) + 1) % ORDER.length];

  return (
    <Screen
      moon="none"
      overlay={talking ? <DblsTalk roleId={id} onClose={() => setTalking(false)} /> : undefined}
      top={
        <TopBar
          title={t('rules.roles.title')}
          backLabel={t('common.back')}
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/rules/roles'))}
        />
      }
      bottom={<Button kind="secondary" label={t('rules.roles.nextCard')} onPress={() => router.replace(`/rules/role/${next}`)} />}
    >
      <View style={{ alignItems: 'center', gap: space.md }}>
        <RoleCard face="revealed" size="large" roleId={id} roleName={role(id).toUpperCase()} team={def.team} />
        <Txt tone="gold" center style={{ fontStyle: 'italic' }}>
          {t('rules.roles.quote', { quote: t(`roles.${id}.quote`) })}
        </Txt>
        <Txt variant="small" tone="muted" center>
          {t(`custom.groups.${def.group}`)}
        </Txt>
        <DblsButton onPress={() => setTalking(true)} />
      </View>
      <View style={{ gap: space.sm }}>
        <Txt variant="buttonMedium" tone="gold">
          {t('rules.roles.what')}
        </Txt>
        <Txt>{t(`roles.${id}.text`)}</Txt>
      </View>
      {hasBriefing(id) && (
        <View style={{ gap: space.sm }}>
          <Txt variant="buttonMedium" tone="gold">
            {t('brief.title')}
          </Txt>
          <BriefingBody roleId={id} />
        </View>
      )}
    </Screen>
  );
}
