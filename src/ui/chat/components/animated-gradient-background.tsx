import { useColorScheme } from '@/hooks/use-color-scheme';
import React, { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

interface AnimatedGradientBackgroundProps {
  children: React.ReactNode;
}

export function AnimatedGradientBackground({ children }: AnimatedGradientBackgroundProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const progress1 = useSharedValue(0);
  const progress2 = useSharedValue(0);
  const progress3 = useSharedValue(0);

  useEffect(() => {
    progress1.value = withRepeat(
      withTiming(1, {
        duration: 10000,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true
    );
    progress2.value = withRepeat(
      withTiming(1, {
        duration: 12000,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true
    );
    progress3.value = withRepeat(
      withTiming(1, {
        duration: 15000,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true
    );
  }, []);

  // Light mode: Slack-like solid background (teal/cyan shades)
  const lightGradients = [
    { start: '#E8F5F3', end: '#D1EBE8' }, // Light teal
    { start: '#F0F9F7', end: '#E0F3F0' }, // Very light teal
    { start: '#F5FBF9', end: '#EBF7F4' }, // Pale teal
  ];

  // Dark mode: Slack-like dark background
  const darkGradients = [
    { start: '#1A1D21', end: '#1F2328' }, // Dark gray-blue
    { start: '#1F2328', end: '#25282D' }, // Slightly lighter
    { start: '#25282D', end: '#2A2E33' }, // Even lighter
  ];

  const gradients = isDark ? darkGradients : lightGradients;

  const getAnimatedStyle = (progress: Animated.SharedValue<number>, index: number) => {
    return useAnimatedStyle(() => {
      const cycle = (progress.value * gradients.length) % gradients.length;
      const currentIndex = Math.floor(cycle);
      const nextIndex = (currentIndex + 1) % gradients.length;
      const localProgress = cycle % 1;

      const currentGradient = gradients[currentIndex];
      const nextGradient = gradients[nextIndex];

      const opacity = interpolate(
        localProgress,
        [0, 0.5, 1],
        [0.6 + index * 0.1, 0.8 + index * 0.1, 0.6 + index * 0.1]
      );

      const scale = interpolate(
        localProgress,
        [0, 0.5, 1],
        [1, 1.1, 1]
      );

      return {
        opacity,
        transform: [{ scale }],
      };
    });
  };

  const animatedStyle1 = getAnimatedStyle(progress1, 0);
  const animatedStyle2 = getAnimatedStyle(progress2, 1);
  const animatedStyle3 = getAnimatedStyle(progress3, 2);

  // For web, use solid Slack-like background
  if (Platform.OS === 'web') {
    const webGradientStyle: any = {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: isDark ? '#1A1D21' : '#F8F9FA', // Solid Slack-like colors
    };

    return (
      <View style={styles.container}>
        {typeof document !== 'undefined' && (
          <style>
            {`
              @keyframes gradientShift {
                0% { background-position: 0% 50%; }
                50% { background-position: 100% 50%; }
                100% { background-position: 0% 50%; }
              }
            `}
          </style>
        )}
        <View style={webGradientStyle} />
        <View style={styles.overlay} />
        <View style={styles.content}>{children}</View>
      </View>
    );
  }

  // For native, use animated gradient layers
  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.gradientLayer,
          {
            backgroundColor: gradients[0].start,
          },
          animatedStyle1,
        ]}
      />
      <Animated.View
        style={[
          styles.gradientLayer,
          {
            backgroundColor: gradients[1].end,
          },
          animatedStyle2,
        ]}
      />
      <Animated.View
        style={[
          styles.gradientLayer,
          {
            backgroundColor: gradients[2].start,
          },
          animatedStyle3,
        ]}
      />
      <View style={styles.overlay} />
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  gradientLayer: {
    position: 'absolute',
    top: -50,
    left: -50,
    right: -50,
    bottom: -50,
    borderRadius: 1000,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent', // No overlay for solid background
  },
  content: {
    flex: 1,
    zIndex: 1,
  },
});
