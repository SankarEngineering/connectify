/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

// Slack-like color scheme with teal/cyan shades instead of purple
const tintColorLight = '#1DB9A6'; // Teal accent
const tintColorDark = '#1DB9A6';

export const Colors = {
  light: {
    text: '#1D1C1D', // Slack's dark text
    background: '#FFFFFF',
    sidebar: '#3F0E40', // Dark sidebar (Slack uses purple, we use dark teal-ish)
    sidebarText: '#FFFFFF',
    sidebarHover: '#350D36',
    tint: tintColorLight,
    icon: '#616061',
    tabIconDefault: '#616061',
    tabIconSelected: tintColorLight,
    border: '#E8E8E8',
    inputBackground: '#F8F8F8',
    cardBackground: '#FFFFFF',
  },
  dark: {
    text: '#D1D2D3', // Slack's light text
    background: '#1A1D21', // Dark background
    sidebar: '#2D2D2D', // Dark sidebar
    sidebarText: '#D1D2D3',
    sidebarHover: '#3A3A3A',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
    border: '#3A3A3A',
    inputBackground: '#2D2D2D',
    cardBackground: '#25282D',
  },
};

// Professional system fonts
export const Fonts = Platform.select({
  ios: {
    display: 'System',
    text: 'System',
    rounded: 'System',
    mono: 'Menlo',
  },
  android: {
    display: 'Roboto',
    text: 'Roboto',
    rounded: 'Roboto',
    mono: 'monospace',
  },
  web: {
    display: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Helvetica Neue', Arial, sans-serif",
    text: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Helvetica Neue', Arial, sans-serif",
    rounded: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Helvetica Neue', Arial, sans-serif",
    mono: "'SF Mono', 'SFMono-Regular', Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
  default: {
    display: 'System',
    text: 'System',
    rounded: 'System',
    mono: 'monospace',
  },
});

// Apple font weights matching SF Pro
export const FontWeights = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};
