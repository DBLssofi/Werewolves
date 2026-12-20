import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { getRole } from '@/packs/werewolves/roles';
import { useGame } from '@/state/GameStore';
import type { Team } from '@/engine/types';
import { Button, HoldToReveal, RoleCard, Screen, TopBar, Txt } from '@/ui/kit';
import { RoleTile, teamInk } from '@/ui/RoleTile';
import { font, radius, space, text } from '@/ui/theme';
import { useNames } from '@/ui/useNames';

export default function Review() {
  const { t, role } = useNames();
  const { deal, startGame } = useGame();
  const [mode, setMode] = useState<'list' | 'pick' | 'show'>('list');
  const [seat, setSeat] = useState<number | null>(null);
  if (!deal) return null;

  if (mode === 'show' && seat !== null) {
    const e = deal.entries[seat];
    return (
      <Screen
        moon="none"
        top={<TopBar title="" backLabel={t('common.back')} />}
        bottom={<Button label={t('review.back')} onPress={() => setMode('list')} />}
      >
        <Txt style={[text.card, { fontSize: 15 }]} tone="gold" center>
          {t('review.handOver', { name: e?.name ?? '' }).toUpperCase()}
        </Txt>
        <HoldToReveal hint={t('deal.hold')}>
          <View style={{ alignItems: 'center', gap: space.lg }}>
            <RoleCard
              face="revealed"
              size="large"
              roleId={e?.roleId}
              roleName={role(e?.roleId ?? '').toUpperCase()}
              team={e?.roleId ? getRole(e.roleId).team : undefined}
            />
            <Txt center>{t(`roles.${e?.roleId}.text`)}</Txt>
          </View>
        </HoldToReveal>
      </Screen>
    );
  }

  const teams = deal.entries.reduce<Record<Team, number>>(
    (n, e) => {
      if (e.roleId) n[getRole(e.roleId).team] += 1;
      return n;
    },
    { werewolf: 0, village: 0, neutral: 0 },
  );
  return (
    <Screen
      moon="none"
      top={<TopBar title="" backLabel={t('common.back')} />}
      bottom={
        mode === 'list' ? (
          <>
            <Button
              label={t('review.yes')}
              onPress={() => {
                startGame();
                router.replace('/game/mayor');
              }}
            />
            <Button kind="secondary" label={t('review.no')} onPress={() => setMode('pick')} />
          </>
        ) : (
          <Button kind="secondary" label={t('common.cancel')} onPress={() => setMode('list')} />
        )
      }
    >
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <Txt style={[text.card, { fontSize: 15 }]} tone="gold" center>
          {(mode === 'list' ? t('review.title') : t('review.pick')).toUpperCase()}
        </Txt>
        {mode === 'list' && (
          <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap', justifyContent: 'center' }}>
            {(['werewolf', 'village', 'neutral'] as const)
              .filter((team) => teams[team] > 0)
              .map((team) => (
                <View
                  key={team}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.xs,
                    paddingHorizontal: space.md,
                    paddingVertical: space.xs,
                    borderRadius: radius.full,
                    borderWidth: 1,
                    borderColor: teamInk[team],
                  }}
                >
                  <Txt style={{ fontFamily: font.displayBlack, color: teamInk[team] }}>{teams[team]}</Txt>
                  <Txt variant="small" style={{ color: teamInk[team] }}>
                    {t(`card.team.${team}`)}
                  </Txt>
                </View>
              ))}
          </View>
        )}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.sm }}>
        {deal.entries.map((e, i) => (
          <RoleTile
            key={i}
            seat={i}
            name={e.name}
            roleId={e.roleId}
            roleName={e.roleId ? role(e.roleId) : undefined}
            team={e.roleId ? getRole(e.roleId).team : undefined}
            hidden={mode === 'pick'}
            onPress={
              mode === 'pick'
                ? () => {
                    setSeat(i);
                    setMode('show');
                  }
                : undefined
            }
          />
        ))}
      </View>
      {mode === 'list' && (
        <Txt variant="small" tone="muted" center>
          {t('review.hint')}
        </Txt>
      )}
    </Screen>
  );
}
