import { DarkTheme, DefaultTheme, ThemeProvider as NavThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { ThemeProvider, useThemeContext } from '@/lib/theme-provider';
import { AuthProvider, useAuthContext } from '@/lib/auth-context';
import { APP_ROLE, userCanUseBuild } from '@/lib/app-role';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuthContext();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    const firstSegment = (segments as string[])[0] || '';
    const providerRegistrationAllowed = APP_ROLE === 'provider';
    const inAuthGroup = firstSegment === 'login' || firstSegment === 'public-register' || (firstSegment === 'provider-register' && providerRegistrationAllowed);
    const inRoleDenied = firstSegment === 'role-denied';
    if (firstSegment === 'provider-register' && !providerRegistrationAllowed) {
      router.replace('/login' as never);
    } else if (!isAuthenticated && !inAuthGroup) {
      router.replace('/login' as never);
    } else if (isAuthenticated && user && !userCanUseBuild(user) && !inRoleDenied) {
      router.replace('/role-denied' as never);
    } else if (isAuthenticated && userCanUseBuild(user) && (inAuthGroup || inRoleDenied)) {
      router.replace('/' as never);
    }
  }, [isAuthenticated, isLoading, user, segments]);

  return <>{children}</>;
}

function RootLayoutInner() {
  const { colorScheme } = useThemeContext();

  return (
    <NavThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthGuard>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="login" />
          <Stack.Screen name="public-register" />
          <Stack.Screen name="provider-register" />
          <Stack.Screen name="role-denied" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="waybill/[id]" options={{ presentation: 'modal', headerShown: false }} />
          <Stack.Screen name="delivery/[id]" options={{ presentation: 'modal', headerShown: false }} />
          <Stack.Screen name="+not-found" />
        </Stack>
      </AuthGuard>
      <StatusBar style="auto" />
    </NavThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({});

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <RootLayoutInner />
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
