/**
 * Who was eliminated today, as their card (2026-12-21). It lies face down, then turns over to show the role. When the
 * game hides the cards of eliminated players it stays face down.
 */
import { Animated, View } from 'react-native';
import type { GameState } from '@/engine/state';
import type { Death } from '@/packs/werewolves/elimination';
import { getRole } from '@/packs/werewolves/roles';
import type { LogEntry } from '@/packs/werewolves/session';
import { RoleCard, Txt, useEntrance } from './kit';
import { space } from './theme';
import { useNames } from './useNames';

/** Everyone eliminated on this day so far, in order: the vote, a last shot, a coup, a rule break and those who fall with them. */
export function deathsOfDay(log: readonly LogEntry[], day: number): Death[] {
  return log.flatMap((e) => ('day' in e.at && e.at.day === day && 'deaths' in e.event ? e.event.deaths : []));
}

/** Everyone who fell at this dawn after its news was read: a last shot or a scratch, and those who fall with them. */
export function deathsAfterDawn(log: readonly LogEntry[], night: number): Death[] {
  const dawn = log.findIndex((e) => e.event.kind === 'dawn' && 'night' in e.at && e.at.night === night);
  return log.slice(dawn + 1).flatMap((e) => ('night' in e.at && e.at.night === night && 'deaths' in e.event ? e.event.deaths : []));
}

export function EliminatedCards(props: { state: GameState; deaths: readonly Death[] }) {
  const { state, deaths } = props;
  const { name, role } = useNames(state);
  const shown = state.settings.reveal === 'revealed';
  const large = deaths.length === 1;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.lg }}>
      {deaths.map((d, i) => {
        const roleId = state.players[d.seat]?.roleId ?? '';
        return (
          <View key={d.seat} style={{ alignItems: 'center', gap: space.sm, maxWidth: large ? undefined : 110 }}>
            <TurningCard delay={600 + i * 400} size={large ? 'large' : 'small'} shown={shown} roleId={roleId} roleName={role(roleId)} />
            <Txt variant={large ? 'heading' : 'option'} center numberOfLines={2}>
              {name(d.seat)}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

/** The back narrows to an edge, then the face widens out of it. */
function TurningCard(props: { delay: number; size: 'small' | 'large'; shown: boolean; roleId: string; roleName: string }) {
  const turn = useEntrance(700, props.delay);
  const back = <RoleCard face="back" size={props.size} />;
  if (!props.shown) return back;
  return (
    <View>
      <Animated.View style={{ transform: [{ scaleX: turn.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, 1] }) }] }}>
        <RoleCard face="revealed" size={props.size} roleId={props.roleId} roleName={props.roleName.toUpperCase()} team={getRole(props.roleId).team} />
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={{ position: 'absolute', top: 0, start: 0, transform: [{ scaleX: turn.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0, 0] }) }] }}
      >
        {back}
      </Animated.View>
    </View>
  );
}
