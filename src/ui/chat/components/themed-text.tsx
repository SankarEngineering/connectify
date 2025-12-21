import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts } from '@/constants/theme';
import { useThemeColor } from '@/hooks/use-theme-color';

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link';
};

export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  ...rest
}: ThemedTextProps) {
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');

  return (
    <Text
      style={[
        { color },
        type === 'default' ? styles.default : undefined,
        type === 'title' ? styles.title : undefined,
        type === 'defaultSemiBold' ? styles.defaultSemiBold : undefined,
        type === 'subtitle' ? styles.subtitle : undefined,
        type === 'link' ? styles.link : undefined,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: Fonts.text,
    fontWeight: '400',
    letterSpacing: 0,
  },
  defaultSemiBold: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: Fonts.text,
    fontWeight: '600',
    letterSpacing: 0,
  },
  title: {
    fontSize: 28,
    lineHeight: 36,
    fontFamily: Fonts.display,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 20,
    lineHeight: 28,
    fontFamily: Fonts.display,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  link: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: Fonts.text,
    fontWeight: '500',
    color: '#1DB9A6',
    letterSpacing: 0,
  },
});
