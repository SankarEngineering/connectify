import { useColorScheme } from '@/hooks/use-color-scheme';
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'outlined' | 'elevated';
}

// Professional card component - clean and minimal
export function Card({ children, style, variant = 'default' }: CardProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  // Check if custom style has backgroundColor
  const hasCustomBackground = style && (style as any).backgroundColor !== undefined;
  const hasCustomBorder = style && (style as any).borderColor !== undefined;

  const getCardStyles = () => {
    const baseStyles: any = {
      borderRadius: 8,
      padding: 20,
      marginVertical: 8,
    };

    if (variant === 'elevated') {
      baseStyles.shadowOffset = { width: 0, height: 2 };
      baseStyles.shadowOpacity = 0.1;
      baseStyles.shadowRadius = 8;
      baseStyles.elevation = 4;
      baseStyles.borderWidth = 0;
    } else if (variant === 'outlined') {
      baseStyles.shadowOffset = { width: 0, height: 0 };
      baseStyles.shadowOpacity = 0;
      baseStyles.shadowRadius = 0;
      baseStyles.elevation = 0;
      baseStyles.borderWidth = 1;
    } else {
      baseStyles.shadowOffset = { width: 0, height: 1 };
      baseStyles.shadowOpacity = 0.05;
      baseStyles.shadowRadius = 2;
      baseStyles.elevation = 1;
      baseStyles.borderWidth = 1;
    }

    return baseStyles;
  };

  return (
    <View
      style={[
        styles.card,
        getCardStyles(),
        // Only apply default background if no custom background is provided
        !hasCustomBackground && {
          backgroundColor: isDark ? '#18181b' : '#ffffff',
          shadowColor: isDark ? '#000' : '#000',
        },
        // Only apply default border if no custom border is provided
        !hasCustomBorder && {
          borderColor: isDark ? '#27272a' : '#e4e4e7',
        },
        // Custom style will override everything
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    // Base styles are applied dynamically
  },
});

