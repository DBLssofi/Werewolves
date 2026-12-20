import { router } from 'expo-router';
import { View } from 'react-native';
import { chooseLanguage, isAvailable, LANGUAGE_CHOICES } from '@/i18n';
import { OptionRow, Screen, TopBar, Txt } from '@/ui/kit';
import { useTranslation } from 'react-i18next';

/** Language: the four planned languages; those not translated yet are shown as coming soon. */
export default function LanguageScreen() {
  const { t, i18n } = useTranslation();
  return (
    <Screen top={<TopBar title={t('language.title')} backLabel={t('common.back')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}>
      <View>
        {LANGUAGE_CHOICES.map(({ code, name }) => {
          const ready = isAvailable(code);
          return (
            <OptionRow
              key={code}
              label={name}
              hint={ready ? undefined : t('language.soon')}
              disabled={!ready}
              selected={ready && i18n.language === code}
              onPress={() => {
                if (ready) void chooseLanguage(code);
              }}
            />
          );
        })}
      </View>
      <Txt variant="small" tone="muted">
        {t('language.hint')}
      </Txt>
    </Screen>
  );
}
