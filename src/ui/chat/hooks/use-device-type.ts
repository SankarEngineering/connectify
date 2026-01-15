import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

export function useDeviceType() {
    const [deviceType, setDeviceType] = useState<'mobile' | 'desktop'>('mobile');

    useEffect(() => {
        if (Platform.OS === 'web') {
            setDeviceType(window.innerWidth > 768 ? 'desktop' : 'mobile');
        }
    }, []);

    return deviceType;
}
