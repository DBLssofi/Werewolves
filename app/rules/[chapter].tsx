import { router, useLocalSearchParams } from 'expo-router';
import { Image, View } from 'react-native';
import { Button, Screen, TopBar, Txt } from '@/ui/kit';
import { RULE_CHAPTERS, rulePictures, type RuleChapter, type RuleSection } from '@/ui/rulePictures';
import { color, radius, space } from '@/ui/theme';
import { useNames } from '@/ui/useNames';

/** One How to play chapter: its picture, then its sections (text, numbered steps or silent signs). */
export default function RuleChapterPage() {
  const { t } = useNames();
  const params = useLocalSearchParams<{ chapter: string }>();
  const id = (RULE_CHAPTERS as readonly string[]).includes(params.chapter ?? '') ? (params.chapter as RuleChapter) : 'game';
  const sections = t(`rules.chapters.${id}.sections`, { returnObjects: true }) as unknown as RuleSection[];
  const next = RULE_CHAPTERS[RULE_CHAPTERS.indexOf(id) + 1];

  return (
    <Screen
      moon="none"
      top={<TopBar title={t('rules.title')} backLabel={t('common.back')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/rules'))} />}
      bottom={
        next ? (
          <Button kind="secondary" label={t('rules.next')} onPress={() => router.replace(`/rules/${next}`)} />
        ) : (
          <Button kind="secondary" label={t('rules.done')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/rules'))} />
        )
      }
    >
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <Image source={rulePictures[id]} style={{ width: 230, height: 230 }} resizeMode="contain" />
        <Txt variant="heading" tone="gold" center>
          {t(`rules.chapters.${id}.title`)}
        </Txt>
      </View>
      {sections.map((s, i) => (
        <View key={i} style={{ gap: space.sm }}>
          {s.heading ? (
            <Txt variant="buttonMedium" tone="gold">
              {s.heading}
            </Txt>
          ) : null}
          {s.body ? <Txt>{s.body}</Txt> : null}
          {s.points?.map((point, n) => (
            <View key={n} style={{ flexDirection: 'row', gap: space.sm }}>
              <Txt tone="gold" style={{ minWidth: 20 }}>
                {s.numbered ? `${n + 1}.` : '•'}
              </Txt>
              <Txt style={{ flex: 1 }}>{point}</Txt>
            </View>
          ))}
          {s.signs ? (
            <View style={{ borderWidth: 1, borderColor: color.border, borderRadius: radius.sm, overflow: 'hidden' }}>
              {s.signs.map((sign, n) => (
                <View
                  key={n}
                  style={{
                    padding: space.md,
                    gap: 2,
                    backgroundColor: n % 2 ? color.bgApp : color.bgSecondary,
                  }}
                >
                  <Txt variant="label" tone="gold">
                    {sign.sign}
                  </Txt>
                  <Txt variant="small">{sign.meaning}</Txt>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ))}
    </Screen>
  );
}
