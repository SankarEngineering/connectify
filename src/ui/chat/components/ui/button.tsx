import { useColorScheme } from '@/hooks/use-color-scheme';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TextStyle, TouchableOpacity, ViewStyle } from 'react-native';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'destructive' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

// Professional button component - clean and minimal
export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
}: ButtonProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const getBackgroundColor = () => {
    if (disabled) return isDark ? '#27272a' : '#f4f4f5';
    if (variant === 'destructive') return isDark ? '#ef4444' : '#ef4444';
    if (variant === 'secondary') return isDark ? '#27272a' : '#f4f4f5';
    if (variant === 'outline') return 'transparent';
    if (variant === 'ghost') return 'transparent';
    return '#1DB9A6'; // Primary accent
  };

  const getTextColor = () => {
    if (disabled) return isDark ? '#71717a' : '#a1a1aa';
    if (variant === 'destructive') return '#fafafa';
    if (variant === 'secondary') return isDark ? '#fafafa' : '#09090b';
    if (variant === 'outline') return '#1DB9A6';
    if (variant === 'ghost') return isDark ? '#fafafa' : '#09090b';
    return '#09090b'; // Dark text on light accent
  };

  const getBorderColor = () => {
    if (variant === 'outline') return '#1DB9A6';
    return 'transparent';
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return { height: 36, paddingHorizontal: 14, fontSize: 14 };
      case 'lg':
        return { height: 48, paddingHorizontal: 24, fontSize: 16 };
      default:
        return { height: 44, paddingHorizontal: 20, fontSize: 15 };
    }
  };

  const sizeStyles = getSizeStyles();

  return (
    <TouchableOpacity
      style={[
        styles.button,
        {
          backgroundColor: getBackgroundColor(),
          borderColor: getBorderColor(),
          borderWidth: variant === 'outline' ? 1 : 0,
          height: sizeStyles.height,
          paddingHorizontal: sizeStyles.paddingHorizontal,
          borderRadius: 6,
          opacity: disabled ? 0.6 : 1,
        },
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={getTextColor()} size="small" />
      ) : (
        <Text
          style={[
            styles.buttonText,
            {
              color: getTextColor(),
              fontSize: sizeStyles.fontSize,
            },
            textStyle,
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 6,
  },
  buttonText: {
    fontWeight: '500',
    letterSpacing: 0.2,
  },
});

