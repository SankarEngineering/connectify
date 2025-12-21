/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

// shadcn/ui color scheme
const accentColor = '#1DB9A6'; // Teal accent (keeping your brand color)

export const Colors = {
  light: {
    // shadcn light mode colors
    text: '#09090b',
    background: '#ffffff',
    sidebar: '#fafafa',
    sidebarText: '#09090b',
    sidebarHover: '#f4f4f5',
    tint: accentColor,
    icon: '#71717a',
    tabIconDefault: '#71717a',
    tabIconSelected: accentColor,
    border: '#e4e4e7',
    inputBackground: '#ffffff',
    cardBackground: '#ffffff',
    muted: '#f4f4f5',
    mutedForeground: '#71717a',
    primary: accentColor,
    primaryForeground: '#ffffff',
    secondary: '#f4f4f5',
    secondaryForeground: '#09090b',
    destructive: '#ef4444',
    destructiveForeground: '#ffffff',
    ring: accentColor,
  },
  dark: {
    // shadcn dark mode colors
    text: '#fafafa',
    background: '#09090b',
    sidebar: '#18181b',
    sidebarText: '#fafafa',
    sidebarHover: '#27272a',
    tint: accentColor,
    icon: '#a1a1aa',
    tabIconDefault: '#a1a1aa',
    tabIconSelected: accentColor,
    border: '#27272a',
    inputBackground: '#18181b',
    cardBackground: '#18181b',
    muted: '#27272a',
    mutedForeground: '#a1a1aa',
    primary: accentColor,
    primaryForeground: '#09090b',
    secondary: '#27272a',
    secondaryForeground: '#fafafa',
    destructive: '#ef4444',
    destructiveForeground: '#fafafa',
    ring: accentColor,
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
