import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { ClerkProvider, useAuth } from '@clerk/clerk-expo';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import axios from 'axios';
import { useBackendUserProfile } from '../lib/useBackendUserProfile';
import { LanguageProvider } from '../lib/i18n';
import { ThemeProvider, useTheme } from '../lib/theme';
import { API_URL } from '../constants';

// Ensure OAuth deep linking works on native platforms
WebBrowser.maybeCompleteAuthSession();

const CLERK_PUBLISHABLE_KEY = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

if (!CLERK_PUBLISHABLE_KEY) {
  throw new Error('Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY environment variable.');
}

const tokenCache = {
  async getToken(key: string) {
    try {
      return SecureStore.getItemAsync(key);
    } catch (err) {
      return null;
    }
  },
  async saveToken(key: string, value: string) {
    try {
      return SecureStore.setItemAsync(key, value);
    } catch (err) {
      return;
    }
  },
};

function InitialLayout() {
  const { isLoaded, isSignedIn } = useAuth();
  const { profile, role, loading } = useBackendUserProfile();
  const { colors, isDark } = useTheme();
  const segments = useSegments();
  const router = useRouter();
  const [isNavigationReady, setIsNavigationReady] = useState(false);

  // Ping backend to wake up sleeping Render instance early
  useEffect(() => {
    try {
      const pingUrl = API_URL.replace(/\/api\/?$/, '');
      axios.get(pingUrl, { timeout: 5000 }).catch(() => {});
    } catch (e) {
      // Ignore ping errors
    }
  }, []);

  const inTabsGroup = segments[0] === '(citizen)' || segments[0] === '(ngo)';
  const inDetailsPage = segments[0] === 'details';
  const inReportPage = segments[0] === 'report';
  const onLoginScreen = !inTabsGroup && !inDetailsPage && !inReportPage;

  // Determine if we should wait for backend profile
  // Only wait if signed in AND profile is still loading
  const waitingForProfile = isSignedIn && loading;

  // Hide the login screen flash while resolving an existing session's destination
  const showRedirectOverlay = Boolean(isSignedIn && onLoginScreen);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isNavigationReady) return;
    // Don't navigate while profile is still loading — wait for it
    if (waitingForProfile) return;

    if (!isSignedIn && (inTabsGroup || inDetailsPage)) {
      router.replace('/');
    } 
    else if (isSignedIn) {
      const hasPhone = Boolean(profile?.phone);
      // 🚨 AGAR PROFILE MISSING HAI (phone null hai), TOH DETAILS PAR BHEJO
      if (!hasPhone) {
        if (!inDetailsPage && !inReportPage) {
          router.replace('/details');
        }
      } 
      // Agar profile complete hai, toh role ke hisab se bhejo
      else if (!inReportPage) {
        if (role === 'NGO' && segments[0] !== '(ngo)') {
          router.replace('/(ngo)/home');
        } else if (role === 'citizen' && segments[0] !== '(citizen)') {
          router.replace('/(citizen)/home');
        }
      }
    }
  }, [isSignedIn, isLoaded, profile?.phone, role, waitingForProfile, segments, isNavigationReady, inTabsGroup, inDetailsPage, inReportPage, router]);

  // Only block on Clerk auth loading — NOT on backend profile
  if (!isLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.brand} />
        <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={colors.bg} />
      </View>
    );
  }

  return (
    <>
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}
        screenListeners={{
          state: () => {
            if (!isNavigationReady) setIsNavigationReady(true);
          },
        }}
      >
        {/* Root index hi hamara login page hai */}
        <Stack.Screen name="index" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="(citizen)" options={{ headerShown: false }} />
        <Stack.Screen name="(ngo)" options={{ headerShown: false }} />
        <Stack.Screen name="details" options={{ headerShown: false }} />
        <Stack.Screen name="report/index" options={{ headerShown: false, animation: 'slide_from_right' }} />
      </Stack>
      {showRedirectOverlay && (
        <View style={[styles.redirectOverlay, { backgroundColor: colors.bg }]}>
          <ActivityIndicator size="large" color={colors.brand} />
        </View>
      )}
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={colors.bg} />
    </>
  );
}

const styles = StyleSheet.create({
  redirectOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    zIndex: 10,
  },
});

export default function RootLayout() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ClerkProvider 
          publishableKey={CLERK_PUBLISHABLE_KEY} 
          tokenCache={tokenCache}
        >
          <InitialLayout />
        </ClerkProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}