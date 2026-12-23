import { router } from 'expo-router';
import { View } from 'react-native';
import { useGame } from '@/state/GameStore';
import { DblsStory } from '@/ui/Dbls';
import { useLogText } from '@/ui/game';
import { Button, Moon, Panel, Screen, Txt } from '@/ui/kit';
import { RoleTile } from '@/ui/RoleTile';
import { space, text } from '@/ui/theme';
import { useNames } from '@/ui/useNames';

export default function Over() {
  const game = useGame();
  const s = game.session;
  const { t, name, role } = useNames(s?.state);
  const logText = useLogText(s?.state);
  if (!s || s.state.phase.kind !== 'over') return null;
  const r = s.state.phase.result;
  const headline =
    r.kind === 'team' ? t(`over.team.${r.team}`) : r.kind === 'solo' ? t('over.solo', { name: name(r.seat), role: role(r.roleId) }) : t('over.draw');
  const winner = r.kind === 'team' ? r.team : null;
  return (
    <Screen
      moon="none"
      bottom={
        <Button
          label={t('over.newGame')}
          onPress={() => {
            game.newGame();
            router.dismissAll();
            router.replace('/');
          }}
        />
      }
    >
      <View style={{ alignItems: 'center', gap: space.sm, marginTop: space.lg }}>
        <Moon size={130} />
        <Txt style={[text.card, { fontSize: 14 }]} tone="muted" center>
          {t('over.title').toUpperCase()}
        </Txt>
        <Txt variant="heading" tone={winner === 'werewolf' ? 'accent' : 'gold'} center>
          {headline}
        </Txt>
      </View>
      <DblsStory session={s} />
      <Txt style={[text.card, { fontSize: 14 }]} tone="gold">
        {t('over.roles').toUpperCase()}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.sm }}>
        {s.state.players.map((p) => (
          <RoleTile
            key={p.seat}
            seat={p.seat}
            name={p.name}
            roleId={p.roleId}
            roleName={p.roleId === p.startRoleId ? role(p.roleId) : t('over.changed', { from: role(p.startRoleId), to: role(p.roleId) })}
            team={p.team === 'lovers' ? 'neutral' : p.team}
            dead={!p.alive}
          />
        ))}
      </View>
      <Txt style={[text.card, { fontSize: 14 }]} tone="gold">
        {t('over.log').toUpperCase()}
      </Txt>
      <Panel>
        {s.log.map((e, i) => (
          <Txt key={i} variant="small">
            {logText(e)}
          </Txt>
        ))}
      </Panel>
    </Screen>
  );
}
