import { loadSavedLanguage } from '@/i18n';
import { Cinzel_700Bold, Cinzel_900Black } from '@expo-google-fonts/cinzel';
import { ElMessiri_700Bold } from '@expo-google-fonts/el-messiri';
import { IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic';
import { Inter_400Regular, Inter_500Medium, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { isRtl } from '@/i18n/direction';
import { GameStoreProvider } from '@/state/GameStore';
import { color } from '@/ui/theme';

export default function RootLayout() {
  const { i18n } = useTranslation();
  const language = i18n.language;
  const direction = isRtl(language) ? 'rtl' : 'ltr';
  useEffect(() => {
    void loadSavedLanguage();
  }, []);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
  }, [language, direction]);
  const [loaded] = useFonts({
    Cinzel_700Bold,
    Cinzel_900Black,
    Inter_400Regular,
    Inter_500Medium,
    Inter_700Bold,
    ElMessiri_700Bold,
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_700Bold,
  });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: color.bgApp }} />;
  return (
    <SafeAreaProvider>
      <GameStoreProvider>
        <StatusBar style="light" />
        {/* Everything below mirrors itself in Arabic: `dir` on the web, the `direction` style in native apps. */}
        <View style={{ flex: 1, direction }} {...(Platform.OS === 'web' ? { dir: direction } : null)}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bgApp }, animation: 'fade' }} />
        </View>
      </GameStoreProvider>
    </SafeAreaProvider>
  );
}
