import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useColorScheme } from '@/hooks/use-color-scheme';

/**
 * Catch-all route handler for unmatched routes
 * Redirects to auth page
 */
export default function UnmatchedRoute() {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  useEffect(() => {
    // Redirect to auth immediately
    router.replace('/auth');
  }, [router]);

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

