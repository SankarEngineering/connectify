import { useEffect, useState } from 'react';
import { Dimensions, ScaledSize } from 'react-native';

export type DeviceType = 'phone' | 'tablet';

// Breakpoints for device classification
const TABLET_BREAKPOINT = 768; // Common tablet minimum width

export function useDeviceType(): DeviceType {
  const [deviceType, setDeviceType] = useState<DeviceType>(() => {
    const { width } = Dimensions.get('window');
    return width >= TABLET_BREAKPOINT ? 'tablet' : 'phone';
  });

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }: { window: ScaledSize }) => {
      setDeviceType(window.width >= TABLET_BREAKPOINT ? 'tablet' : 'phone');
    });

    return () => subscription?.remove();
  }, []);

  return deviceType;
}

export function useWindowDimensions() {
  const [dimensions, setDimensions] = useState(() => Dimensions.get('window'));

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }: { window: ScaledSize }) => {
      setDimensions(window);
    });

    return () => subscription?.remove();
  }, []);

  return dimensions;
}

