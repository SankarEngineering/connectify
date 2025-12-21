import { AnimatedGradientBackground } from '@/components/animated-gradient-background';
import { ResponsiveContainer } from '@/components/responsive-container';
import { ThemedText } from '@/components/themed-text';
import { AuthInput } from '@/components/ui/auth-input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/contexts/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useDeviceType } from '@/hooks/use-device-type';
import { apiClient, UserCreationRequest, UserLoginRequest } from '@/services/api';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const deviceType = useDeviceType();
  const { login, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const isMobile = Platform.OS !== 'web' && deviceType === 'phone';
  const styles = getStyles(isDark, deviceType);

  // Redirect if already authenticated
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace(isMobile ? '/chat' : '/home');
    }
  }, [isAuthenticated, isLoading, router, isMobile]);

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

  const validate = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    if (!isLogin) {
      if (!formData.firstName) {
        newErrors.firstName = 'First name is required';
      }
      if (!formData.lastName) {
        newErrors.lastName = 'Last name is required';
      }
      if (!formData.confirmPassword) {
        newErrors.confirmPassword = 'Please confirm your password';
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match';
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      if (isLogin) {
        const loginData: UserLoginRequest = {
          email: formData.email,
          password: formData.password,
        };
        const response = await apiClient.login(loginData);
        // Store tokens via auth context
        await login(response.authToken, response.refreshToken);
        // Navigate to appropriate page based on device - it will check user/me and redirect accordingly
        router.replace(isMobile ? '/chat' : '/home');
      } else {
        const signupData: UserCreationRequest = {
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          password: formData.password,
        };
        const response = await apiClient.signup(signupData);
        // After successful signup, automatically switch to login mode
        Alert.alert('Success', `Welcome ${response.firstName}! Please log in.`, [
          { 
            text: 'OK', 
            onPress: () => {
              setIsLogin(true);
              // Pre-fill email for convenience
              setFormData({ 
                firstName: '', 
                lastName: '', 
                email: formData.email, // Keep email filled
                password: '', 
                confirmPassword: '' 
              });
            }
          },
        ]);
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Something went wrong');
    } finally {
      setLoading(false);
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
            {isLogin ? 'Welcome back!' : 'Create your account'}
          </ThemedText>
          
          <Card variant="elevated" style={styles.card}>
            {!isLogin && (
              <>
                <AuthInput
                  label="First Name"
                  value={formData.firstName}
                  onChangeText={(text) => setFormData({ ...formData, firstName: text })}
                  error={errors.firstName}
                  autoCapitalize="words"
                />
                <AuthInput
                  label="Last Name"
                  value={formData.lastName}
                  onChangeText={(text) => setFormData({ ...formData, lastName: text })}
                  error={errors.lastName}
                  autoCapitalize="words"
                />
              </>
            )}
            
            <AuthInput
              label="Email"
              value={formData.email}
              onChangeText={(text) => setFormData({ ...formData, email: text })}
              error={errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
            
            <AuthInput
              label="Password"
              value={formData.password}
              onChangeText={(text) => setFormData({ ...formData, password: text })}
              error={errors.password}
              showPasswordToggle
              autoComplete={isLogin ? 'password' : 'password-new'}
            />
            
            {!isLogin && (
              <AuthInput
                label="Confirm Password"
                value={formData.confirmPassword}
                onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
                error={errors.confirmPassword}
                showPasswordToggle
                autoComplete="password-new"
              />
            )}
            
            <Button
              title={isLogin ? 'Sign In' : 'Sign Up'}
              onPress={handleSubmit}
              loading={loading}
            />
          </Card>
          
          <Button
            title={isLogin ? 'Create New Account' : 'Already have an account? Sign In'}
            onPress={() => {
              setIsLogin(!isLogin);
              setErrors({});
              setFormData({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '' });
            }}
            variant="ghost"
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
    card: {
      backgroundColor: isDark ? '#18181b' : '#ffffff',
      shadowOpacity: 0.05,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 1 },
      elevation: 1,
      borderWidth: 1,
      borderColor: isDark ? '#27272a' : '#e4e4e7',
    },
  });

  // Web-specific styles
  const webScrollContent = Platform.OS === 'web' ? {
    padding: isTablet ? 32 : 24,
    paddingTop: isTablet ? 60 : 40,
    maxWidth: maxWidth,
    width: '100%',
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

