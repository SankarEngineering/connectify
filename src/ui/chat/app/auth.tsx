import { AnimatedGradientBackground } from '@/components/animated-gradient-background';
import { ResponsiveContainer } from '@/components/responsive-container';
import { ThemedText } from '@/components/themed-text';
import { AuthInput } from '@/components/ui/auth-input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/contexts/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { apiClient, UserCreationRequest, UserLoginRequest } from '@/services/api';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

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
  const { login, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const styles = getStyles(isDark);

  // Redirect if already authenticated
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace('/home');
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
        // Navigate to home - it will check user/me and redirect accordingly
        router.replace('/home');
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
  );
}

const getStyles = (isDark: boolean) => {
  const baseStyles = StyleSheet.create({
    container: {
      flex: 1,
    },
    scrollContent: {
      padding: 40,
      paddingTop: 80,
      justifyContent: 'center',
      minHeight: '100%',
    },
  title: {
    marginBottom: 32,
    textAlign: 'left',
    color: isDark ? '#F9FAFB' : '#111827',
    fontWeight: '600',
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: -0.5,
  },
    card: {
      backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
      shadowOpacity: 0.05,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 1 },
      elevation: 1,
      borderWidth: 1,
      borderColor: isDark ? '#374151' : '#E5E7EB',
    },
  });

  // Web-specific styles
  const webScrollContent = Platform.OS === 'web' ? {
    padding: 24,
    paddingTop: 40,
    maxWidth: 440,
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

