import { router } from 'expo-router';
import { View } from 'react-native';
import { ROLE_GROUPS, ROLES } from '@/packs/werewolves/roles';
import { RoleCard, Screen, TopBar, Txt } from '@/ui/kit';
import { space } from '@/ui/theme';
import { useNames } from '@/ui/useNames';

/** The role library: every card, grouped like the role choice. Tap one to read how it plays. */
export default function RoleLibrary() {
  const { t, role } = useNames();
  return (
    <Screen
      top={
        <TopBar title={t('rules.roles.title')} backLabel={t('common.back')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/rules'))} />
      }
    >
      <Txt tone="muted">{t('rules.roles.intro')}</Txt>
      {ROLE_GROUPS.map((g) => (
        <View key={g} style={{ gap: space.md }}>
          <Txt variant="buttonMedium" tone="gold">
            {t(`custom.groups.${g}`)}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {ROLES.filter((r) => r.group === g).map((r) => (
              <RoleCard
                key={r.id}
                face="revealed"
                roleId={r.id}
                roleName={role(r.id).toUpperCase()}
                team={r.team}
                label={role(r.id)}
                onPress={() => router.push(`/rules/role/${r.id}`)}
              />
            ))}
          </View>
        </View>
      ))}
    </Screen>
  );
}
