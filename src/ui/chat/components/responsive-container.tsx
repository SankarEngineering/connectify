import React, { ReactNode } from 'react';
import { Platform, View, ViewStyle } from 'react-native';

interface ResponsiveContainerProps {
  children: ReactNode;
  style?: ViewStyle;
  maxWidth?: number;
}

export function ResponsiveContainer({ children, style, maxWidth = 600 }: ResponsiveContainerProps) {
  const containerStyle: ViewStyle = {
    flex: 1,
    width: '100%',
    ...(Platform.OS === 'web' && {
      alignItems: 'center',
      justifyContent: 'center',
    }),
    ...style,
  };

  const contentStyle: ViewStyle = {
    width: '100%',
    flex: 1,
    ...(Platform.OS === 'web' && {
      maxWidth: maxWidth,
      width: '100%',
      alignSelf: 'center',
    }),
  };

  return (
    <View style={containerStyle}>
      <View style={contentStyle}>
        {children}
      </View>
    </View>
  );
}
