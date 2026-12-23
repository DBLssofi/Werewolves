/**
 * Custom mode's decks (2026-12-21): the ready-made decks and the narrator's own saved ones, as ink-print tiles
 * in a sideways row. Tapping a deck puts its cards on the table (and sets the player count to match).
 */
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import type { RoleCount } from '@/engine/types';
import { deckSize, PRESETS, sameDeck } from '@/packs/werewolves/presets';
import { MAX_NAME, useSavedDecks } from '@/state/savedDecks';
import { Button, Panel, Txt } from '@/ui/kit';
import { color, font, radius, space, text } from '@/ui/theme';
import { useNames } from '@/ui/useNames';

export function DeckPicker(props: { roles: readonly RoleCount[]; canSave: boolean; onPick: (roles: RoleCount[]) => void }) {
  const { roles, canSave, onPick } = props;
  const { t } = useNames();
  const { decks, save, remove } = useSavedDecks();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const [deleting, setDeleting] = useState<string | null>(null);
  const pick = (r: readonly RoleCount[]) => {
    setDeleting(null);
    onPick(r.map((x) => ({ ...x })));
  };
  const current = PRESETS.find((p) => sameDeck(p.roles, roles));
  const submit = () => {
    if (!name.trim()) return;
    save(name, roles);
    setName('');
    setNaming(false);
  };

  return (
    <Panel style={{ gap: space.md }}>
      <Txt variant="label" tone="gold">
        {t('presets.title')}
      </Txt>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {PRESETS.map((p) => (
          <DeckTile
            key={p.id}
            name={t(`presets.decks.${p.id}.name`)}
            players={t('presets.players', { n: deckSize(p.roles) })}
            pitch={t(`presets.decks.${p.id}.pitch`)}
            level={p.expert ? t('presets.expert') : undefined}
            selected={current?.id === p.id}
            onPress={() => pick(p.roles)}
          />
        ))}
      </ScrollView>
      {current ? (
        <Txt variant="small">{t(`presets.decks.${current.id}.about`)}</Txt>
      ) : null}
      <Txt variant="small" tone="muted">
        {t('presets.hint')}
      </Txt>

      <Txt variant="label" tone="gold" style={{ marginTop: space.sm }}>
        {t('presets.yours')}
      </Txt>
      {decks.length === 0 ? (
        <Txt variant="small" tone="muted">
          {t('presets.none')}
        </Txt>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {decks.map((d) => (
            <View key={d.name} style={{ gap: space.xs }}>
              <DeckTile
                name={d.name}
                players={t('presets.players', { n: deckSize(d.roles) })}
                selected={!current && sameDeck(d.roles, roles)}
                onPress={() => pick(d.roles)}
                onDelete={() => setDeleting(deleting === d.name ? null : d.name)}
                deleteLabel={t('presets.delete', { name: d.name })}
              />
              {deleting === d.name && (
                <Button
                  size="medium"
                  label={t('presets.delete', { name: d.name })}
                  style={{ minWidth: 0 }}
                  onPress={() => {
                    remove(d.name);
                    setDeleting(null);
                  }}
                />
              )}
            </View>
          ))}
        </ScrollView>
      )}
      {naming ? (
        <View style={{ gap: space.sm }}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t('presets.namePlaceholder')}
            placeholderTextColor={color.textMuted}
            autoFocus
            maxLength={MAX_NAME}
            returnKeyType="done"
            onSubmitEditing={submit}
            style={[text.option, styles.input]}
          />
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button size="medium" kind="secondary" label={t('presets.cancel')} style={{ flex: 1, minWidth: 0 }} onPress={() => setNaming(false)} />
            <Button size="medium" label={t('presets.saveConfirm')} disabled={!name.trim()} style={{ flex: 1, minWidth: 0 }} onPress={submit} />
          </View>
        </View>
      ) : (
        <Button size="medium" kind="secondary" label={t('presets.save')} disabled={!canSave} onPress={() => setNaming(true)} />
      )}
    </Panel>
  );
}

function DeckTile(props: {
  name: string;
  players: string;
  pitch?: string;
  level?: string;
  selected: boolean;
  onPress: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
}) {
  const { name, players, pitch, level, selected, onPress, onDelete, deleteLabel } = props;
  // The delete button sits beside the tile's own button, not inside it (a button can't hold a button on the web).
  return (
    <View style={{ width: pitch ? 200 : 150 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={[name, players, level].filter(Boolean).join(', ')}
        onPress={onPress}
        style={({ pressed }) => [styles.tile, { flex: 1 }, selected && styles.tileSelected, pressed && { opacity: 0.8 }]}
      >
        <Txt
          style={[text.buttonMedium, { fontSize: 14, lineHeight: 18, color: color.textGold }, onDelete && { marginEnd: 24 }]}
          numberOfLines={2}
        >
          {name}
        </Txt>
        <Txt variant="small" tone={selected ? 'gold' : 'muted'} style={{ fontFamily: font.bodyBold }}>
          {players}
        </Txt>
        {level ? (
          <Txt variant="small" tone="accent" style={{ fontFamily: font.bodyBold }}>
            {level}
          </Txt>
        ) : null}
        {pitch ? (
          <Txt variant="small" numberOfLines={3}>
            {pitch}
          </Txt>
        ) : null}
      </Pressable>
      {onDelete ? (
        <Pressable accessibilityRole="button" accessibilityLabel={deleteLabel} onPress={onDelete} hitSlop={10} style={styles.delete}>
          <Txt variant="small" tone="muted">
            ✕
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = {
  tile: {
    gap: space.xs,
    padding: space.md,
    borderRadius: radius.xs,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    borderColor: color.buttonInk,
    backgroundColor: color.bgSecondary,
  },
  tileSelected: {
    borderColor: color.selected,
    backgroundColor: color.accentDarkest,
  },
  delete: { position: 'absolute', top: space.sm, end: space.sm, width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  input: {
    color: color.textPrimary,
    backgroundColor: color.bgSurface,
    borderRadius: radius.sm,
    paddingHorizontal: space.lg,
    minHeight: 52,
  },
} as const;
