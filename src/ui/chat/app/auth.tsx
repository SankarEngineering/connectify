import { AnimatedGradientBackground } from '@/components/animated-gradient-background';
import { ResponsiveContainer } from '@/components/responsive-container';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useDeviceType } from '@/hooks/use-device-type';
import { initiateOAuthFlow } from '@/services/oauth';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AuthScreen() {
  const [oauthLoading, setOauthLoading] = useState(false);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const deviceType = useDeviceType();
  const { login, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const styles = getStyles(isDark, deviceType);

  // Redirect if already authenticated
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/chat');
    }
  }, [isAuthenticated, isLoading, router]);

  // Show loading while checking auth
  if (isLoading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1DB9A6" />
      </View>
    );
  }

  // Don't render auth screen if authenticated (will redirect via useEffect)
  if (isAuthenticated) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1DB9A6" />
      </View>
    );
  }

  const handleOAuthLogin = async () => {
    setOauthLoading(true);
    try {
      const tokenResponse = await initiateOAuthFlow();
      // Login with OAuth tokens
      await login(
        tokenResponse.accessToken,
        tokenResponse.refreshToken || ''
      );
      router.replace('/chat');
    } catch (error: any) {
      // Don't show alert for redirect (web flow redirects immediately)
      if (!error.message?.includes('Redirecting to OAuth provider')) {
        Alert.alert('OAuth Error', error.message || 'Failed to complete OAuth login');
      }
    } finally {
      setOauthLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <AnimatedGradientBackground>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.container}
        >
        <ResponsiveContainer maxWidth={440}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
          <ThemedText type="title" style={styles.title}>
            Welcome!
          </ThemedText>
          
          <ThemedText style={styles.subtitle}>
            Sign in with OAuth to continue
          </ThemedText>
          
          <Button
            title="Continue with OAuth"
            onPress={handleOAuthLogin}
            loading={oauthLoading}
            style={styles.oauthButton}
          />
          </ScrollView>
        </ResponsiveContainer>
      </KeyboardAvoidingView>
    </AnimatedGradientBackground>
    </SafeAreaView>
  );
}

const getStyles = (isDark: boolean, deviceType: 'phone' | 'tablet') => {
  const isTablet = deviceType === 'tablet';
  const isWeb = Platform.OS === 'web';
  // Reduce font sizes for web (web fonts render larger than native)
  const webFontScale = isWeb ? 0.85 : 1;
  const padding = isTablet ? 48 : 40;
  const paddingTop = isTablet ? 100 : 80;
  const titleFontSize = Math.round((isTablet ? 40 : 32) * webFontScale);
  const titleLineHeight = Math.round((isTablet ? 48 : 40) * webFontScale);
  const maxWidth = isTablet ? 600 : 440;

  const baseStyles = StyleSheet.create({
    safeArea: {
      flex: 1,
    },
    container: {
      flex: 1,
    },
    scrollContent: {
      padding: padding,
      paddingTop: paddingTop,
      justifyContent: 'center',
      minHeight: '100%',
    },
  title: {
    marginBottom: isTablet ? 40 : 32,
    textAlign: 'left',
    color: isDark ? '#fafafa' : '#09090b',
    fontWeight: '600',
    fontSize: titleFontSize,
    lineHeight: titleLineHeight,
    letterSpacing: -0.5,
  },
    oauthButton: {
      marginTop: isTablet ? 40 : 32,
    },
    subtitle: {
      marginBottom: isTablet ? 24 : 20,
      textAlign: 'center',
      color: isDark ? '#a1a1aa' : '#71717a',
      fontSize: isTablet ? 18 : 16,
      lineHeight: isTablet ? 24 : 22,
    },
  });

  // Web-specific styles
  const webScrollContent = Platform.OS === 'web' ? {
    padding: isTablet ? 32 : 24,
    paddingTop: isTablet ? 60 : 40,
    maxWidth: maxWidth,
    width: '100%' as const,
    alignSelf: 'center' as const,
  } : {};

  return {
    ...baseStyles,
    scrollContent: {
      ...baseStyles.scrollContent,
      ...webScrollContent,
    },
  };
};

