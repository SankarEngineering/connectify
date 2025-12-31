import { ThemedText } from '@/components/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';

export interface ToastData {
  senderName: string;
  message: string;
  firstName: string;
  lastName: string;
}

interface MessageToastProps {
  toastData: ToastData | null;
  visible: boolean;
  onHide: () => void;
}

export function MessageToast({ toastData, visible, onHide }: MessageToastProps) {
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 7,
      }).start();

      const timer = setTimeout(() => {
        Animated.timing(slideAnim, {
          toValue: -100,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          onHide();
        });
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [visible, slideAnim, onHide]);

  if (!visible || !toastData) return null;

  const avatarInitials = `${toastData.firstName.charAt(0)}${toastData.lastName.charAt(0)}`.toUpperCase();

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 12,
          left: '50%',
          marginLeft: -100,
          width: 200,
          backgroundColor: isDark ? '#27272a' : '#ffffff',
          paddingHorizontal: 10,
          paddingVertical: 8,
          borderRadius: 8,
          zIndex: 10000,
          transform: [{ translateY: slideAnim }],
          elevation: 6,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          shadowRadius: 4,
          borderWidth: 1,
          borderColor: isDark ? '#3f3f46' : '#e4e4e7',
        },
      ]}
    >
      {/* Username in corner - small text */}
      <View style={{ position: 'absolute', top: 6, right: 8 }}>
        <ThemedText
          style={{
            color: isDark ? '#71717a' : '#a1a1aa',
            fontSize: 9,
            fontWeight: '500',
          }}
          numberOfLines={1}
        >
          {toastData.senderName}
        </ThemedText>
      </View>
      
      {/* Main content: Avatar and Message */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
        {/* User Avatar - smaller */}
        <View
          style={{
            width: 24,
            height: 24,
            borderRadius: 12,
            backgroundColor: '#1DB9A6',
            justifyContent: 'center',
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          <ThemedText style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '600' }}>
            {avatarInitials}
          </ThemedText>
        </View>
        
        {/* Message Content */}
        <View style={{ flex: 1, minWidth: 0 }}>
          <ThemedText
            style={{
              color: isDark ? '#fafafa' : '#09090b',
              fontSize: 11,
            }}
            numberOfLines={2}
          >
            {toastData.message}
          </ThemedText>
        </View>
      </View>
    </Animated.View>
  );
}

