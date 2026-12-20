/** A small fan of role cards (faces or backs), held like a hand of cards. */
import { View } from 'react-native';
import { getRole } from '@/packs/werewolves/roles';
import { RoleCard } from './RoleCard';

export function CardFan(props: { roleIds?: string[]; backs?: number; names?: (id: string) => string; scale?: number }) {
  const scale = props.scale ?? 0.8;
  const cards: (string | null)[] = props.roleIds ?? Array.from({ length: props.backs ?? 3 }, () => null);
  const n = cards.length;
  const w = 100 * scale;
  const h = 136 * scale;
  const spread = 14;
  return (
    <View
      style={{ width: w * 1.9, height: h * 1.15, alignItems: 'center', justifyContent: 'flex-end' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {cards.map((id, i) => {
        const t = n > 1 ? i / (n - 1) - 0.5 : 0;
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              bottom: 0,
              transform: [{ translateX: t * w * 0.9 }, { translateY: Math.abs(t) * h * 0.12 }, { rotate: `${t * spread * 2}deg` }, { scale }],
              transformOrigin: 'bottom',
            }}
          >
            {id ? (
              <RoleCard face="revealed" roleId={id} roleName={props.names?.(id).toUpperCase() ?? id} team={getRole(id).team} />
            ) : (
              <RoleCard face="back" />
            )}
          </View>
        );
      })}
    </View>
  );
}
