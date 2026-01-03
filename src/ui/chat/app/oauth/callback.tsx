import { useAuth } from '@/contexts/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { handleOAuthCallback } from '@/services/oauth';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';

/**
 * OAuth callback handler
 * This route handles the OAuth redirect from the authorization server
 */
export default function OAuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const colorScheme = useColorScheme();
  const { login } = useAuth();
  const isDark = colorScheme === 'dark';

  useEffect(() => {
    const processCallback = async () => {
      try {
        // Get the full URL with query parameters
        // For web, we can get it from window.location
        // For mobile, expo-router should provide it via params
        let callbackUrl: string;

        if (typeof window !== 'undefined' && window.location) {
          // Web: use window.location
          // Spring Security OAuth2 will redirect here after processing the callback
          callbackUrl = window.location.href;
        } else {
          // Mobile: construct from params
          const code = params.code as string;
          const state = params.state as string;
          const error = params.error as string;
          
          if (error) {
            throw new Error(`OAuth error: ${error}`);
          }
          
          if (!code || !state) {
            throw new Error('Missing OAuth parameters');
          }
          
          // Construct callback URL (the actual URL format depends on how expo-linking handles it)
          callbackUrl = `chat://oauth/callback?code=${code}&state=${state}`;
        }

        // Handle the OAuth callback and exchange code for tokens
        const tokenResponse = await handleOAuthCallback(callbackUrl);

        // Login with OAuth tokens (access_token -> authToken, refresh_token -> refreshToken)
        await login(
          tokenResponse.accessToken,
          tokenResponse.refreshToken || ''
        );

        // Navigate to chat
        router.replace('/chat');
      } catch (error: any) {
        console.error('OAuth callback error:', error);
        Alert.alert(
          'OAuth Error',
          error.message || 'Failed to complete OAuth login',
          [
            {
              text: 'OK',
              onPress: () => router.replace('/auth'),
            },
          ]
        );
      }
    };

    processCallback();
  }, [params, router, login]);

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#09090b' : '#ffffff' }]}>
      <ActivityIndicator size="large" color="#1DB9A6" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

