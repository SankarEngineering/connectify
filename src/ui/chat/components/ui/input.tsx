import { Fonts } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import React from 'react';
import { Platform, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
}

export function Input({ label, error, style, ...props }: InputProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <View style={styles.container}>
      {label && (
        <Text
          style={[
            styles.label,
            { color: isDark ? '#EBEBF5' : '#000000' },
          ]}
        >
          {label}
        </Text>
      )}
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7',
            color: isDark ? '#FFFFFF' : '#000000',
            borderColor: error ? '#FF3B30' : 'transparent',
          },
          style,
        ]}
        placeholderTextColor={isDark ? '#8E8E93' : '#8E8E93'}
        {...props}
      />
      {error && (
        <Text style={styles.errorText}>{error}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
    fontFamily: Fonts.text,
    letterSpacing: Platform.select({ ios: -0.24, default: 0 }),
  },
  input: {
    height: 50,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 17,
    borderWidth: 1,
    fontFamily: Fonts.text,
    fontWeight: '400',
    letterSpacing: Platform.select({ ios: -0.41, default: 0 }),
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 13,
    marginTop: 4,
  },
});

