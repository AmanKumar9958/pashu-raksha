import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../../lib/i18n';
import { useTheme } from '../../lib/theme';

export default function NgoLayout() {
	const insets = useSafeAreaInsets();
	const { t } = useLanguage();
	const { colors } = useTheme();

	return (
		<Tabs
			screenOptions={{
				// Active tab ka color wahi cyan (#00F0D1)
				tabBarActiveTintColor: '#00F0D1',
				// Inactive tabs ka color gray (#9CA3AF)
				tabBarInactiveTintColor: '#9CA3AF',
				headerShown: false,
				sceneStyle: { backgroundColor: colors.canvas },
				tabBarStyle: {
					backgroundColor: colors.tabBar,
					borderTopWidth: 1,
					borderTopColor: colors.tabBorder,
					height: 65 + insets.bottom,
					paddingBottom: 10 + insets.bottom,
					paddingTop: 10,
				},
				tabBarLabelStyle: {
					fontSize: 12,
					fontWeight: '600',
				},
			}}
		>
			{/* 1. Home Tab */}
			<Tabs.Screen
				name="home"
				options={{
					title: t('tabHome'),
					tabBarIcon: ({ color, size }) => (
						<Ionicons name="home" size={size} color={color} />
					),
				}}
			/>

			{/* 2. Map/Cases Tab (Dog House Icon as requested) */}
			<Tabs.Screen
				name="cases"
				options={{
					title: t('tabCases'),
					tabBarIcon: ({ color, size }) => (
						// Shield ki jagah Dog House (paw) ya business icon use kar sakte hain
						<Ionicons name="paw" size={size} color={color} />
					),
				}}
			/>

			<Tabs.Screen
				name="profile"
				options={{
					title: t('tabProfile'),
					tabBarIcon: ({ color, size }) => (
						<Ionicons name="person" size={size} color={color} />
					),
				}}
			/>

			{/* 4. Hide Notifications from Tab Bar */}
			<Tabs.Screen
				name="notifications"
				options={{
					href: null,
				}}
			/>
		</Tabs>
	);
}