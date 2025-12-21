import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { AuthProvider, useAuth } from '@/contexts/auth-context';
import { UserProvider, useUser } from '@/contexts/user-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

function ProtectedRoutes() {
  const { userData, isLoading: userLoading, hasOrganization } = useUser();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (userLoading) return;

    const inAuthGroup = segments[0] === 'auth';
    const inProtectedGroup = segments[0] === 'home' || segments[0] === 'organization';

    if (!hasOrganization && !inAuthGroup && inProtectedGroup) {
      // User is authenticated but has no organization, redirect to organization
      router.replace('/organization');
    } else if (hasOrganization && segments[0] === 'organization') {
      // User has organization but is on organization page, redirect to home
      router.replace('/home');
    } else if (!hasOrganization && segments[0] === 'home') {
      // User has no organization but is on home page, redirect to organization
      router.replace('/organization');
    }
  }, [userLoading, hasOrganization, segments, router]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="home" />
      <Stack.Screen name="organization" />
    </Stack>
  );
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { isLoading, isAuthenticated } = useAuth();
  const isDark = colorScheme === 'dark';

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: isDark ? '#1A1D21' : '#F8F9FA' }]}>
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
        </Stack>
      )}
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
