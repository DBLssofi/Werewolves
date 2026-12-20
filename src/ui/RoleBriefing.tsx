/**
 * Role briefings (2026-12-20): for each role, what the narrator tells the players, what the narrator does, and the
 * rules worth remembering. Texts live in en.json under roles.<id>.brief (tell, do[], know[]), written from the Role
 * Compendium. Roles without a briefing yet simply show nothing.
 */
import i18n from 'i18next';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Txt } from './kit';
import { ReadAloud } from './Scroll';
import { color, font, radius, space } from './theme';
import { useNames } from './useNames';

export function hasBriefing(roleId: string): boolean {
  return i18n.exists(`roles.${roleId}.brief.tell`);
}

function list(key: string): string[] {
  const v = i18n.t(key, { returnObjects: true }) as unknown;
  return Array.isArray(v) ? (v as string[]) : [];
}

/** The full briefing of one role: the part to read to the players, then the narrator's steps and reminders. */
export function BriefingBody(props: { roleId: string; showName?: boolean }) {
  const { t, role } = useNames();
  const id = props.roleId;
  if (!hasBriefing(id)) return null;
  const steps = list(`roles.${id}.brief.do`);
  const notes = list(`roles.${id}.brief.know`);
  return (
    <View style={{ gap: space.md }}>
      {props.showName && (
        <Txt style={{ fontFamily: font.display, fontSize: 17 }} tone="gold">
          {role(id)}
        </Txt>
      )}
      <ReadAloud label={t('brief.tell')} lines={[t(`roles.${id}.brief.tell`)]} />
      {steps.length > 0 && (
        <Section title={t('brief.do')}>
          {steps.map((s, i) => (
            <Row key={i} mark={`${i + 1}.`} text={s} />
          ))}
        </Section>
      )}
      {notes.length > 0 && (
        <Section title={t('brief.know')}>
          {notes.map((s, i) => (
            <Row key={i} mark="•" text={s} />
          ))}
        </Section>
      )}
    </View>
  );
}

function Section(props: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: space.xs }}>
      <Txt variant="label" tone="gold" style={{ fontFamily: font.display, fontSize: 13, letterSpacing: 0.8 }}>
        {props.title.toUpperCase()}
      </Txt>
      {props.children}
    </View>
  );
}

function Row(props: { mark: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.sm }}>
      <Txt tone="gold" style={{ minWidth: 18 }}>
        {props.mark}
      </Txt>
      <Txt style={{ flex: 1 }}>{props.text}</Txt>
    </View>
  );
}

/**
 * A folding "Role briefing" panel for a night call. Open by itself the first time the role is called in a game,
 * one tap away after that.
 */
export function RoleBriefing(props: { roleIds: string[]; initiallyOpen: boolean }) {
  const { t, role } = useNames();
  const ids = props.roleIds.filter(hasBriefing);
  const [open, setOpen] = useState(props.initiallyOpen);
  if (ids.length === 0) return null;
  return (
    <View
      style={{
        borderRadius: radius.xs,
        borderWidth: 1.5,
        borderColor: color.selected,
        backgroundColor: color.bgSecondary,
        overflow: 'hidden',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          padding: space.md,
          minHeight: 52,
          backgroundColor: pressed ? color.bgSecondaryPressed : undefined,
        })}
      >
        <View style={{ flex: 1 }}>
          <Txt style={{ fontFamily: font.display, fontSize: 15, letterSpacing: 0.8 }} tone="gold">
            {t('brief.title').toUpperCase()}
          </Txt>
          <Txt variant="small" tone="muted" numberOfLines={1}>
            {ids.map(role).join(' · ')}
          </Txt>
        </View>
        <Txt variant="label" tone="gold">
          {open ? `${t('brief.hide')} ▴` : `${t('brief.show')} ▾`}
        </Txt>
      </Pressable>
      {open && (
        <View style={{ padding: space.md, paddingTop: 0, gap: space.xl }}>
          {ids.map((id) => (
            <BriefingBody key={id} roleId={id} showName={ids.length > 1} />
          ))}
        </View>
      )}
    </View>
  );
}
