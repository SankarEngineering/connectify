import { API_BASE_URL } from '@/config/api.config';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { storage } from './storage';

// Complete the OAuth session when the browser is dismissed
WebBrowser.maybeCompleteAuthSession();

// OAuth Configuration
// Note: The redirect URI must match one of the registered redirect URIs in the backend
const getRedirectUri = (): string => {
  if (Platform.OS === 'web') {
    // For web, use the frontend callback URL
    return 'http://localhost:8081/oauth/callback';
  }
  // For mobile, use the backend redirect URI (Spring Security will handle it)
  return `${API_BASE_URL}/login/oauth2/code/my-app`;
};

const OAUTH_CONFIG = {
  clientId: 'client',
  clientSecret: 'secret', // In production, this should be stored securely
  authorizationEndpoint: `${API_BASE_URL}/oauth2/authorize`,
  tokenEndpoint: `${API_BASE_URL}/oauth2/token`,
  get redirectUri() {
    return getRedirectUri();
  },
  scopes: ['openid', 'profile', 'read', 'write'],
};

export interface OAuthTokenResponse {
  access_token: string;
  token_type: string;
  expires_in?: number;
  refresh_token?: string;
  scope?: string;
  id_token?: string;
}

// Store OAuth state temporarily
const OAUTH_STATE_STORAGE_KEY = 'oauth_state';

/**
 * Generate a random state parameter for OAuth security
 */
function generateState(): string {
  const array = new Uint8Array(32);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  } else {
    // Fallback for environments without crypto
    for (let i = 0; i < array.length; i++) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Build the authorization URL with all required parameters
 */
function buildAuthorizationUrl(state: string): string {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: OAUTH_CONFIG.clientId,
    redirect_uri: OAUTH_CONFIG.redirectUri,
    scope: OAUTH_CONFIG.scopes.join(' '),
    state: state,
  });

  return `${OAUTH_CONFIG.authorizationEndpoint}?${params.toString()}`;
}

/**
 * Open OAuth popup window and handle callback (web only)
 */
function openOAuthPopup(authUrl: string, redirectUri: string): Promise<{ code: string; state: string }> {
  return new Promise((resolve, reject) => {
    // Extract the callback URL path for matching
    const callbackPath = new URL(redirectUri).pathname;
    
    // Calculate popup position (centered)
    const width = 500;
    const height = 600;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;
    
    // Window features to force popup (not tab)
    // Important: All features must be specified to force popup behavior
    const windowFeatures = [
      `width=${width}`,
      `height=${height}`,
      `left=${Math.max(0, left)}`,
      `top=${Math.max(0, top)}`,
      'toolbar=no',
      'menubar=no',
      'scrollbars=yes',
      'resizable=yes',
      'status=no',
      'location=no',
      'directories=no',
      'copyhistory=no'
    ].join(',');

    // Open popup window with specific features to force popup behavior
    const popup = window.open(
      authUrl,
      'oauth-login-popup',
      windowFeatures
    );

    if (!popup || popup.closed || typeof popup.closed === 'undefined') {
      reject(new Error('Popup blocked. Please allow popups for this site.'));
      return;
    }

    // Focus the popup window
    popup.focus();

    // Timeout after 5 minutes
    let timeoutId: ReturnType<typeof setTimeout> | null = setTimeout(() => {
      if (checkPopupInterval) {
        clearInterval(checkPopupInterval);
      }
      timeoutId = null;
      try {
        if (!popup.closed) {
          popup.close();
        }
      } catch (e) {
        // Ignore errors closing popup
      }
      reject(new Error('OAuth popup timeout'));
    }, 300000);

    // Wrap resolve/reject to clear timeout
    const wrappedResolve = (value: { code: string; state: string }) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      resolve(value);
    };

    const wrappedReject = (error: Error) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      reject(error);
    };

    // Poll for popup to redirect to callback URL
    const checkPopupInterval = setInterval(() => {
      try {
        if (popup.closed) {
          clearInterval(checkPopupInterval);
          wrappedReject(new Error('OAuth popup was closed by user'));
          return;
        }

        // Check if popup has navigated to callback URL
        let popupUrl: string;
        try {
          popupUrl = popup.location.href;
        } catch (e) {
          // Cross-origin error - popup hasn't redirected yet or is on different domain
          // This is normal during OAuth flow
          return;
        }

        const url = new URL(popupUrl);
        
        // Check if we're on the callback path
        if (url.pathname === callbackPath || url.href.startsWith(redirectUri)) {
          clearInterval(checkPopupInterval);
          
          const code = url.searchParams.get('code');
          const state = url.searchParams.get('state');
          const error = url.searchParams.get('error');

          // Close popup before resolving/rejecting
          try {
            popup.close();
          } catch (e) {
            // Ignore errors closing popup
          }

          if (error) {
            const errorDescription = url.searchParams.get('error_description') || error;
            wrappedReject(new Error(`OAuth error: ${errorDescription}`));
            return;
          }

          if (!code || !state) {
            wrappedReject(new Error('Missing OAuth parameters in callback'));
            return;
          }

          wrappedResolve({ code, state });
        }
      } catch (error: any) {
        // Ignore cross-origin errors while popup is on OAuth provider
        if (error.message?.includes('cross-origin') || 
            error.message?.includes('Blocked a frame') ||
            error.name === 'SecurityError') {
          return;
        }
        clearInterval(checkPopupInterval);
        try {
          popup.close();
        } catch (e) {
          // Ignore errors closing popup
        }
        wrappedReject(error);
      }
    }, 100);
  });
}

/**
 * Exchange authorization code for access token
 */
async function exchangeCodeForToken(
  code: string,
  state: string,
  storedState: string,
  redirectUri?: string
): Promise<OAuthTokenResponse> {
  // Verify state parameter
  if (state !== storedState) {
    throw new Error('Invalid state parameter. Possible CSRF attack.');
  }

  // Use provided redirect URI or default to config
  const redirectUriToUse = redirectUri || OAUTH_CONFIG.redirectUri;

  // Prepare the token request
  const tokenParams = new URLSearchParams({
    grant_type: 'authorization_code',
    code: code,
    redirect_uri: redirectUriToUse,
  });

  // For client_secret_basic, we need to send credentials in Authorization header
  const credentials = `${OAUTH_CONFIG.clientId}:${OAUTH_CONFIG.clientSecret}`;
  const basicAuth = `Basic ${btoa(credentials)}`;

  const response = await fetch(OAUTH_CONFIG.tokenEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': basicAuth,
    },
    body: tokenParams.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Token exchange failed: ${response.status} ${errorText}`);
  }

  return response.json();
}

/**
 * Initiate OAuth 2.0 Authorization Code flow
 * Returns the access token and refresh token
 */
export async function initiateOAuthFlow(): Promise<{
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
}> {
  const state = generateState();
  
  // Store state securely for verification
  await storage.setItem(OAUTH_STATE_STORAGE_KEY, state);
  
  try {
    // Build authorization URL
    const authUrl = buildAuthorizationUrl(state);
    
    // For web, use popup window (like Google login)
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') {
        throw new Error('Window object not available');
      }

      // Open OAuth in popup and wait for callback
      const { code, state: returnedState } = await openOAuthPopup(authUrl, OAUTH_CONFIG.redirectUri);

      // Get stored state
      const storedState = await storage.getItem(OAUTH_STATE_STORAGE_KEY);
      if (!storedState) {
        throw new Error('No stored state found');
      }

      // Exchange code for token (use same redirect URI as authorization request)
      const tokenResponse = await exchangeCodeForToken(code, returnedState, storedState, OAUTH_CONFIG.redirectUri);

      // Clean up stored state
      await storage.removeItem(OAUTH_STATE_STORAGE_KEY);

      return {
        accessToken: tokenResponse.access_token,
        refreshToken: tokenResponse.refresh_token,
        expiresIn: tokenResponse.expires_in,
      };
    } else {
      // On mobile, use auth session
      const redirectUri = Linking.createURL('/oauth/callback');
      const result = await WebBrowser.openAuthSessionAsync(
        authUrl,
        redirectUri
      );

      if (result.type === 'success' && result.url) {
        // Parse the callback URL
        const url = new URL(result.url);
        const code = url.searchParams.get('code');
        const returnedState = url.searchParams.get('state');
        const error = url.searchParams.get('error');

        if (error) {
          const errorDescription = url.searchParams.get('error_description') || error;
          throw new Error(`OAuth error: ${errorDescription}`);
        }

        if (!code) {
          throw new Error('No authorization code received');
        }

        if (!returnedState) {
          throw new Error('No state parameter received');
        }

        // Get stored state
        const storedState = await storage.getItem(OAUTH_STATE_STORAGE_KEY);
        if (!storedState) {
          throw new Error('No stored state found');
        }

        // Exchange code for token (use same redirect URI as authorization request)
        const tokenResponse = await exchangeCodeForToken(code, returnedState, storedState, OAUTH_CONFIG.redirectUri);

        // Clean up stored state
        await storage.removeItem(OAUTH_STATE_STORAGE_KEY);

        return {
          accessToken: tokenResponse.access_token,
          refreshToken: tokenResponse.refresh_token,
          expiresIn: tokenResponse.expires_in,
        };
      } else if (result.type === 'cancel') {
        await storage.removeItem(OAUTH_STATE_STORAGE_KEY);
        throw new Error('OAuth flow cancelled by user');
      } else {
        await storage.removeItem(OAUTH_STATE_STORAGE_KEY);
        throw new Error('OAuth flow failed');
      }
    }
  } catch (error: any) {
    // Clean up on error
    await storage.removeItem(OAUTH_STATE_STORAGE_KEY).catch(() => {});
    throw new Error(`OAuth flow error: ${error.message}`);
  }
}

/**
 * Handle OAuth callback (called from callback route)
 */
export async function handleOAuthCallback(url: string): Promise<{
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
}> {
  try {
    const parsedUrl = new URL(url);
    const code = parsedUrl.searchParams.get('code');
    const state = parsedUrl.searchParams.get('state');
    const error = parsedUrl.searchParams.get('error');

    if (error) {
      const errorDescription = parsedUrl.searchParams.get('error_description') || error;
      throw new Error(`OAuth error: ${errorDescription}`);
    }

    if (!code) {
      throw new Error('No authorization code received');
    }

    if (!state) {
      throw new Error('No state parameter received');
    }

    // Get stored state
    const storedState = await storage.getItem(OAUTH_STATE_STORAGE_KEY);
    if (!storedState) {
      throw new Error('No stored state found');
    }

    // Exchange code for token (use same redirect URI as authorization request)
    // For web, this will be the frontend callback URL; for mobile, backend redirect URI
    const redirectUri = typeof window !== 'undefined' 
      ? 'http://localhost:8081/oauth/callback'
      : `${API_BASE_URL}/login/oauth2/code/my-app`;
    const tokenResponse = await exchangeCodeForToken(code, state, storedState, redirectUri);

    // Clean up stored state
    await storage.removeItem(OAUTH_STATE_STORAGE_KEY);

    return {
      accessToken: tokenResponse.access_token,
      refreshToken: tokenResponse.refresh_token,
      expiresIn: tokenResponse.expires_in,
    };
  } catch (error: any) {
    // Clean up on error
    await storage.removeItem(OAUTH_STATE_STORAGE_KEY).catch(() => {});
    throw error;
  }
}

/**
 * Refresh OAuth access token using refresh token
 */
export async function refreshOAuthToken(refreshToken: string): Promise<{
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
}> {
  const tokenParams = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  // For client_secret_basic, send credentials in Authorization header
  const credentials = `${OAUTH_CONFIG.clientId}:${OAUTH_CONFIG.clientSecret}`;
  const basicAuth = `Basic ${btoa(credentials)}`;

  const response = await fetch(OAUTH_CONFIG.tokenEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': basicAuth,
    },
    body: tokenParams.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Token refresh failed: ${response.status} ${errorText}`);
  }

  const tokenResponse: OAuthTokenResponse = await response.json();

  return {
    accessToken: tokenResponse.access_token,
    refreshToken: tokenResponse.refresh_token || refreshToken, // Use new refresh token if provided, otherwise keep old one
    expiresIn: tokenResponse.expires_in,
  };
}

