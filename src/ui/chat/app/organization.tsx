import { AnimatedGradientBackground } from '@/components/animated-gradient-background';
import { ResponsiveContainer } from '@/components/responsive-container';
import { ThemedText } from '@/components/themed-text';
import { AuthInput } from '@/components/ui/auth-input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useUser } from '@/contexts/user-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { apiClient, CreateOrgRequest, OrganizationType } from '@/services/api';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ORGANIZATION_TYPES: OrganizationType[] = [
  'IT',
  'COMMERCE',
  'FOOD_BUSINESS',
  'EDUCATION',
  'HEALTHCARE',
  'MANUFACTURING',
  'FINANCE',
  'HOSPITALITY',
  'TRANSPORT',
  'REAL_ESTATE',
  'RETAIL',
  'CONSULTING',
  'GOVERNMENT',
  'NON_PROFIT',
  'ENERGY',
  'ENTERTAINMENT',
  'AGRICULTURE',
  'TELECOMMUNICATION',
  'PHARMACEUTICAL',
  'CONSTRUCTION',
];

export default function OrganizationScreen() {
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState<OrganizationType>('IT');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const styles = getStyles(isDark);
  const { userData, isLoading: userLoading, hasOrganization, refreshUserData } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!userLoading && hasOrganization) {
      // User already has organization, redirect to main page
      router.replace('/chat');
    }
  }, [userLoading, hasOrganization, router]);

  const validate = () => {
    const newErrors: Record<string, string> = {};
    
    if (!orgName.trim()) {
      newErrors.orgName = 'Organization name is required';
    }
    
    if (!orgType) {
      newErrors.orgType = 'Organization type is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateOrganization = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      const data: CreateOrgRequest = {
        name: orgName.trim(),
        orgType: orgType,
      };
      await apiClient.createOrganization(data);
      // Refresh user data to get updated organization info
      await refreshUserData();
      // Navigate to home page
      router.replace('/chat');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to create organization');
    } finally {
      setLoading(false);
    }
  };

  if (userLoading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#1DB9A6" />
      </View>
    );
  }

  if (hasOrganization) {
    return null; // Will redirect via useEffect
  }

  const formatTypeLabel = (type: OrganizationType): string => {
    return type.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase());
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
              Create your workspace
            </ThemedText>
            
            <Card variant="elevated" style={styles.card}>
              <AuthInput
                label="Organization Name"
                value={orgName}
                onChangeText={(text) => {
                  setOrgName(text);
                  if (errors.orgName) {
                    setErrors({ ...errors, orgName: '' });
                  }
                }}
                error={errors.orgName}
                autoCapitalize="words"
                placeholder="Enter organization name"
              />
              
              <ThemedText style={[styles.typeLabel, { color: isDark ? '#D1D2D3' : '#1D1C1D' }]}>
                Organization Type
              </ThemedText>
              
              {errors.orgType && (
                <ThemedText style={styles.errorText}>{errors.orgType}</ThemedText>
              )}
              
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.typeScroll}
                contentContainerStyle={styles.typeScrollContent}
              >
                {ORGANIZATION_TYPES.map((type) => (
                  <Button
                    key={type}
                    title={formatTypeLabel(type)}
                    onPress={() => {
                      setOrgType(type);
                      if (errors.orgType) {
                        setErrors({ ...errors, orgType: '' });
                      }
                    }}
                    variant={orgType === type ? 'primary' : 'outline'}
                    size="sm"
                    style={styles.typeButton}
                    textStyle={styles.typeButtonText}
                  />
                ))}
              </ScrollView>
              
              <Button
                title="Create Organization"
                onPress={handleCreateOrganization}
                loading={loading}
              />
            </Card>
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
  typeLabel: {
    fontSize: Math.round(13 * webFontScale),
    fontWeight: '500',
    marginBottom: 10,
    marginTop: 8,
    letterSpacing: 0.2,
  },
  typeScroll: {
    marginBottom: 16,
  },
  typeScrollContent: {
    paddingVertical: 4,
  },
  typeButton: {
    marginRight: 8,
    marginVertical: 0,
    paddingHorizontal: 12,
    height: 36,
    minWidth: 100,
    borderRadius: 4,
  },
  typeButtonText: {
    fontSize: Math.round(13 * webFontScale),
    fontWeight: '600',
  },
    errorText: {
      color: '#ef4444',
      fontSize: Math.round(13 * webFontScale),
      marginTop: 4,
      marginBottom: 8,
      fontWeight: '400',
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
