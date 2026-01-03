import { Platform } from 'react-native';

/**
 * API Configuration
 * 
 * For Docker: The frontend is served by nginx which proxies /api/* to the backend
 * For mobile device testing:
 * 1. Find your local IP address:
 *    - Mac/Linux: Run `ifconfig | grep "inet " | grep -v 127.0.0.1` or `ipconfig getifaddr en0`
 *    - Windows: Run `ipconfig` and look for IPv4 Address
 * 
 * 2. Update DEVICE_API_URL below with your local IP (e.g., 'http://192.168.1.100:9090')
 * 
 * 3. Make sure your mobile device and computer are on the same WiFi network
 * 
 * 4. Ensure your backend server allows connections from your local network
 */

// For Docker/web: Use relative path (nginx will proxy to backend)
// For local development: Use 127.0.0.1:9090
const WEB_API_URL = typeof window !== 'undefined' && window.location.port === '80' 
  ? '' // Empty string = relative path, nginx proxies /api/* to backend
  : 'http://127.0.0.1:9090';

// For mobile devices - replace with your local network IP address
// Example: 'http://192.168.1.100:9090'
// To find your IP: 
//   Mac: `ipconfig getifaddr en0` or check System Preferences > Network
//   Windows: `ipconfig` in Command Prompt
//   Linux: `hostname -I` or `ip addr show`
// 
// ⚠️ IMPORTANT: Update this with your actual local IP address!
// Detected IP on this machine: 192.168.31.224 (update if different)
const DEVICE_API_URL = 'http://192.168.31.224:9090'; // ⚠️ UPDATE THIS WITH YOUR LOCAL IP

// You can also set this via environment variable
// For Expo: Use expo-constants to read from app.json extra config
const getApiUrl = (): string => {
  // Check for environment variable first (useful for CI/CD and Docker)
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // Use different URLs based on platform
  if (Platform.OS === 'web') {
    return WEB_API_URL;
  }

  // For iOS/Android, use device URL
  return DEVICE_API_URL;
};

export const API_BASE_URL = getApiUrl();

// Log the API URL being used (helpful for debugging)
if (__DEV__) {
  console.log(`[API Config] Using API URL: ${API_BASE_URL} (Platform: ${Platform.OS})`);
  if (Platform.OS !== 'web') {
    console.log(`[API Config] Make sure your backend is running and accessible at: ${API_BASE_URL}`);
  }
}

// Helper to get your local IP (for development)
export const getLocalIP = async (): Promise<string | null> => {
  if (Platform.OS === 'web') {
    return '127.0.0.1';
  }

  try {
    // This is a helper - you'll need to manually set your IP
    // or use a library like react-native-network-info
    return null;
  } catch (error) {
    console.error('Error getting local IP:', error);
    return null;
  }
};

