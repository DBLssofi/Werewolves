/**
 * "Roles in this game" (2026-12-21): the roles as illustrated cards by team instead of a page of text. Tapping a card
 * opens a sheet with its picture and the words to read aloud; the arrows leaf through all of them.
 */
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Team } from '@/engine/types';
import { initial } from '@/i18n/direction';
import { getRole } from '@/packs/werewolves/roles';
import { Button, RoleCard, Txt } from './kit';
import { hasBriefing } from './RoleBriefing';
import { PICTURE_TO_FRAME, rolePictures } from './rolePictures';
import { ReadAloud } from './Scroll';
import { color, font, radius, space } from './theme';
import { useNames } from './useNames';

export type RoleCount = { id: string; n: number };

const TEAMS: Team[] = ['werewolf', 'village', 'neutral'];

/** Each role once, with how many are dealt: wolves, then the village, then those who play alone. */
export function rolesInPlay(roleIds: readonly string[]): RoleCount[] {
  const counts = new Map<string, number>();
  for (const id of roleIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts].map(([id, n]) => ({ id, n })).sort((a, b) => TEAMS.indexOf(getRole(a.id).team) - TEAMS.indexOf(getRole(b.id).team));
}

export function RolesInPlay(props: { roles: RoleCount[]; onOpen: (index: number) => void }) {
  const { t, role } = useNames();
  return (
    <View style={{ gap: space.lg }}>
      {TEAMS.map((team) => {
        const cards = props.roles.map((r, index) => ({ ...r, index })).filter((r) => getRole(r.id).team === team);
        if (cards.length === 0) return null;
        return (
          <View key={team} style={{ gap: space.md }}>
            <Txt tone="gold" center style={{ fontFamily: font.display, fontSize: 15 }}>
              {`${t(`card.team.${team}`)} · ${cards.reduce((sum, c) => sum + c.n, 0)}`}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.md }}>
              {cards.map((c) => (
                <View key={c.id}>
                  <RoleCard
                    face="revealed"
                    roleId={c.id}
                    roleName={role(c.id).toUpperCase()}
                    team={team}
                    label={c.n > 1 ? t('instructions.rolesCount', { role: role(c.id), n: c.n }) : role(c.id)}
                    onPress={() => props.onOpen(c.index)}
                  />
                  {c.n > 1 && (
                    <View pointerEvents="none" style={styles.badge}>
                      <Txt style={{ fontFamily: font.bodyBold, fontSize: 13, color: color.textGold }}>× {c.n}</Txt>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function RoleSheet(props: { roles: RoleCount[]; index: number | null; onIndex: (index: number | null) => void }) {
  const { t, role } = useNames();
  const { roles, index, onIndex } = props;
  const current = index === null ? undefined : roles[index];
  if (index === null || !current) return null;
  const id = current.id;
  const picture = rolePictures[id];
  const size = 150;
  const step = (by: number) => onIndex((index + by + roles.length) % roles.length);
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('instructions.close')}
        onPress={() => onIndex(null)}
        style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(5,2,6,0.72)' }]}
      />
      <View accessibilityViewIsModal style={styles.sheet}>
        {/* Long texts scroll on a small phone; the buttons stay where they are. */}
        <ScrollView key={id} style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: space.md }}>
          <View style={{ height: size * 1.15, alignItems: 'center', justifyContent: 'center' }}>
            {picture ? (
              <Image source={picture} style={{ width: size * PICTURE_TO_FRAME, height: size * PICTURE_TO_FRAME }} />
            ) : (
              <View style={[styles.seal, { width: size, height: size }]}>
                <Txt style={{ fontFamily: font.displayBlack, fontSize: 62, lineHeight: 78, color: color.cardInk }}>{initial(role(id))}</Txt>
              </View>
            )}
          </View>
          <View>
            <Txt variant="heading" tone="gold" center>
              {current.n > 1 ? t('instructions.rolesCount', { role: role(id), n: current.n }) : role(id)}
            </Txt>
            <Txt variant="small" tone="muted" center>
              {`${t(`card.team.${getRole(id).team}`)} · ${t('instructions.position', { n: index + 1, total: roles.length })}`}
            </Txt>
          </View>
          <ReadAloud label={t('common.readAloud')} lines={[hasBriefing(id) ? t(`roles.${id}.brief.tell`) : t(`roles.${id}.text`)]} />
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Button kind="secondary" size="medium" style={styles.half} label={t('instructions.previousRole')} onPress={() => step(-1)} />
          <Button kind="secondary" size="medium" style={styles.half} label={t('instructions.nextRole')} onPress={() => step(1)} />
        </View>
        <Button label={t('instructions.close')} onPress={() => onIndex(null)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -6,
    end: -6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: color.selected,
    backgroundColor: color.accentDarkest,
  },
  sheet: {
    position: 'absolute',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 560,
    maxHeight: '94%',
    bottom: 0,
    padding: space.lg,
    gap: space.md,
    backgroundColor: color.bgApp,
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
    borderTopWidth: 2,
    borderColor: color.selected,
  },
  seal: {
    borderRadius: radius.full,
    backgroundColor: color.cardFace,
    borderWidth: 3,
    borderColor: color.cardInk,
    alignItems: 'center',
    justifyContent: 'center',
  },
  half: { flex: 1, minWidth: 0, paddingHorizontal: space.sm },
});
