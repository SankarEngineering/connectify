import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, TouchableOpacity, View } from 'react-native';

interface AuthInputProps extends TextInputProps {
  label?: string;
  error?: string;
  showPasswordToggle?: boolean;
}

// Professional input component - clean and minimal
export function AuthInput({ label, error, style, showPasswordToggle = false, secureTextEntry, ...props }: AuthInputProps) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const getBorderColor = () => {
    if (error) return '#DC2626';
    if (isFocused) return '#1DB9A6';
    return isDark ? '#404040' : '#D1D5DB';
  };

  return (
    <View style={styles.container}>
      {label && (
        <Text style={[styles.label, { color: isDark ? '#E5E7EB' : '#374151' }]}>
          {label}
        </Text>
      )}
      <View style={styles.inputWrapper}>
        <View
          style={[
            styles.inputContainer,
            {
              borderColor: getBorderColor(),
              borderWidth: isFocused ? 2 : 1,
              backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
            },
          ]}
        >
          <TextInput
            style={[
              styles.input,
              {
                paddingRight: showPasswordToggle ? 50 : 16,
                color: isDark ? '#F9FAFB' : '#111827',
              },
              style,
            ]}
            placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
            secureTextEntry={showPasswordToggle ? !isPasswordVisible : secureTextEntry}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            {...props}
          />
          {showPasswordToggle && (
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setIsPasswordVisible(!isPasswordVisible)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={isPasswordVisible ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={isDark ? '#9CA3AF' : '#6B7280'}
              />
            </TouchableOpacity>
          )}
        </View>
      </View>
      {error && (
        <Text style={styles.errorText}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
    letterSpacing: 0.1,
  },
  inputWrapper: {
    position: 'relative',
  },
  inputContainer: {
    borderRadius: 6,
    overflow: 'hidden',
  },
  input: {
    height: 44,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: '400',
    letterSpacing: 0,
  },
  eyeIcon: {
    position: 'absolute',
    right: 14,
    top: 12,
    padding: 4,
    zIndex: 1,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 13,
    marginTop: 6,
    fontWeight: '400',
  },
});

