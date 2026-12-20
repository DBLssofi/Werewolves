import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Image, Pressable, View } from 'react-native';
import { RoleCard, Screen, TopBar, Txt } from '@/ui/kit';
import { RULE_CHAPTERS, rulePictures } from '@/ui/rulePictures';
import { color, radius, space } from '@/ui/theme';
import { useNames } from '@/ui/useNames';

/** How to play: the Rulebook in chapters, each with its picture. */
export default function Rules() {
  const { t } = useNames();
  return (
    <Screen top={<TopBar title={t('rules.title')} backLabel={t('common.back')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <Txt tone="muted">{t('rules.intro')}</Txt>
      <View style={{ gap: space.md }}>
        {RULE_CHAPTERS.map((id) => (
          <ChapterRow
            key={id}
            picture={<Image source={rulePictures[id]} style={{ width: 76, height: 76 }} resizeMode="contain" />}
            title={t(`rules.chapters.${id}.title`)}
            teaser={t(`rules.chapters.${id}.teaser`)}
            onPress={() => router.push(`/rules/${id}`)}
          />
        ))}
        <ChapterRow
          picture={
            // A card back, shrunk to the size of the chapter pictures.
            <View style={{ width: 76, height: 76, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ transform: [{ scale: 0.52 }] }}>
                <RoleCard face="back" />
              </View>
            </View>
          }
          title={t('rules.roles.title')}
          teaser={t('rules.roles.teaser')}
          onPress={() => router.push('/rules/roles')}
        />
      </View>
    </Screen>
  );
}

function ChapterRow(props: { picture: ReactNode; title: string; teaser: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={props.onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        padding: space.sm,
        paddingEnd: space.md,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: color.border,
        backgroundColor: pressed ? color.bgSecondaryPressed : color.bgSecondary,
      })}
    >
      {props.picture}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="buttonMedium" tone="gold">
          {props.title}
        </Txt>
        <Txt variant="small" tone="muted">
          {props.teaser}
        </Txt>
      </View>
      <Txt tone="muted" style={{ fontSize: 24 }}>
        ›
      </Txt>
    </Pressable>
  );
}
