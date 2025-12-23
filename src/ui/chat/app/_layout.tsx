import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '@/contexts/auth-context';
import { UserProvider, useUser } from '@/contexts/user-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useDeviceType } from '@/hooks/use-device-type';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

function ProtectedRoutes() {
  // useUser must be called unconditionally - this component only renders when UserProvider exists
  const { userData, isLoading: userLoading, hasOrganization } = useUser();
  const router = useRouter();
  const segments = useSegments();
  const { isAuthenticated } = useAuth();
  const deviceType = useDeviceType();
  const isMobile = Platform.OS !== 'web' && deviceType === 'phone';

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace('/auth');
      return;
    }

    if (userLoading) return;

    const currentSegment = segments[0];
    const validRoutes = ['home', 'organization', 'chat', 'auth'];
    const inAuthGroup = currentSegment === 'auth';
    const inProtectedGroup = currentSegment === 'home' || currentSegment === 'organization' || currentSegment === 'chat';

    // Handle unmatched routes - redirect to auth
    if (currentSegment && !validRoutes.includes(currentSegment)) {
      router.replace('/auth');
      return;
    }

    if (!hasOrganization && !inAuthGroup && inProtectedGroup) {
      // User is authenticated but has no organization, redirect to organization
      router.replace('/organization');
    } else if (hasOrganization) {
      // User has organization - redirect based on device type
      if (currentSegment === 'organization') {
        // Redirect to appropriate page based on device
        router.replace(isMobile ? '/chat' : '/home');
      } else if (isMobile) {
        // Mobile: redirect to chat if on home
        if (currentSegment === 'home') {
          router.replace('/chat');
        }
      } else {
        // Web/Tablet: redirect to home if on chat
        if (currentSegment === 'chat') {
          router.replace('/home');
        }
      }
    } else if (!hasOrganization && (currentSegment === 'home' || currentSegment === 'chat')) {
      // User has no organization but is on home/chat page, redirect to organization
      router.replace('/organization');
    }
  }, [userLoading, hasOrganization, segments, router, isAuthenticated, isMobile]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="home" />
      <Stack.Screen name="organization" />
      <Stack.Screen name="chat" />
      <Stack.Screen name="[...unmatched]" options={{ headerShown: false }} />
    </Stack>
  );
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  const isDark = colorScheme === 'dark';

  // Handle unmatched routes for unauthenticated users
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const currentSegment = segments[0];
      const validRoutes = ['auth'];
      // If on an invalid route and not authenticated, redirect to auth
      if (currentSegment && !validRoutes.includes(currentSegment)) {
        router.replace('/auth');
      }
    }
  }, [isLoading, isAuthenticated, segments, router]);

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: isDark ? '#09090b' : '#ffffff' }]}>
        <ActivityIndicator size="large" color="#1DB9A6" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      {isAuthenticated ? (
        <UserProvider>
          <ProtectedRoutes />
        </UserProvider>
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="auth" />
          <Stack.Screen name="[...unmatched]" options={{ headerShown: false }} />
        </Stack>
      )}
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootLayoutNav />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
