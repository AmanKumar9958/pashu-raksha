import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { useBackendUserProfile } from '../../lib/useBackendUserProfile';
import axios from 'axios';
import { API_URL } from '../../constants';
import ScreenTransition from '../../components/ScreenTransition';
import { useLanguage } from '../../lib/i18n';
import { useTheme } from '../../lib/theme';

type CaseItem = {
  _id: string;
  image: string;
  description: string;
  category?: string;
  status?: string;
  location?: { coordinates?: number[] };
};

export default function CitizenHome() {
  const router = useRouter();
  const { user, isLoaded: isUserLoaded } = useUser();
  const { getToken, isLoaded: isAuthLoaded, isSignedIn } = useAuth();
  const { profile, loading } = useBackendUserProfile();
  const { t, translateStatus } = useLanguage();
  const { colors } = useTheme();
  const [myCases, setMyCases] = useState<CaseItem[]>([]);
  const [stories, setStories] = useState<CaseItem[]>([]);
  const [savedThisMonth, setSavedThisMonth] = useState(0);
  const [storiesLoading, setStoriesLoading] = useState(true);
  const [casesRefreshing, setCasesRefreshing] = useState(false);
  const casesRequestIdRef = useRef(0);

  const statusColors = useMemo(() => ({
    PENDING: { bg: '#F3F4F6', text: '#6B7280', icon: 'time', label: 'PENDING' },
    'IN PROGRESS': { bg: '#FFF4E5', text: '#D97706', icon: 'car', label: 'IN PROGRESS' },
    RESOLVED: { bg: '#E1FBF2', text: '#059669', icon: 'checkmark-circle', label: 'RESOLVED' },
    TRANSFERRED: { bg: '#DBEAFE', text: '#2563EB', icon: 'swap-horizontal', label: 'TRANSFERRED' },
  }), []);

  const formatLocation = (coordinates?: number[]) => {
    if (!coordinates || coordinates.length < 2) return t('locationUnavailable');
    const [lng, lat] = coordinates;
    if (typeof lat !== 'number' || typeof lng !== 'number') return t('locationUnavailable');
    return `Lat ${lat.toFixed(3)}, Lng ${lng.toFixed(3)}`;
  };

  useEffect(() => {
    let isMounted = true;
    setStoriesLoading(true);

    axios
      .get(`${API_URL}/cases/success?limit=10`)
      .then((response) => {
        const payload = response.data?.data;
        if (!isMounted) return;
        setStories(payload?.stories || []);
        setSavedThisMonth(payload?.savedThisMonth || 0);
      })
      .catch(() => {
        if (!isMounted) return;
        setStories([]);
        setSavedThisMonth(0);
      })
      .finally(() => {
        if (!isMounted) return;
        setStoriesLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;

  const fetchMyCases = useCallback(async (showRefreshing = false) => {
    if (!isAuthLoaded || !isUserLoaded) return;
    if (!isSignedIn || !user?.id) {
      setMyCases([]);
      return;
    }

    const requestId = ++casesRequestIdRef.current;
    if (showRefreshing) setCasesRefreshing(true);

    try {
      const token = await getTokenRef.current();
      const response = await axios.get(`${API_URL}/cases/user/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 10000,
      });
      if (requestId !== casesRequestIdRef.current) return;
      setMyCases(response.data?.data || []);
    } catch (e) {
      if (requestId !== casesRequestIdRef.current) return;
      setMyCases([]);
    } finally {
      if (requestId !== casesRequestIdRef.current) return;
      if (showRefreshing) setCasesRefreshing(false);
    }
  }, [isAuthLoaded, isSignedIn, isUserLoaded, user?.id]);

  useEffect(() => {
    fetchMyCases();
  }, [fetchMyCases]);

  const renderCaseItem = (item: CaseItem) => {
    const normalizedStatus = String(item.status || 'PENDING').toUpperCase();
    const status = statusColors[normalizedStatus as keyof typeof statusColors] || statusColors.PENDING;

    return (
      <TouchableOpacity
        style={[styles.caseCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        activeOpacity={0.85}
        onPress={() => router.push('/(citizen)/cases')}
      >
        <Image source={{ uri: item.image }} style={styles.caseImg} />
        <View style={styles.caseInfo}>
          <View style={styles.caseTopRow}>
            <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
              <Text style={[styles.statusText, { color: status.text }]}>{translateStatus(normalizedStatus)}</Text>
            </View>
          </View>
          <Text style={[styles.caseTitle, { color: colors.text }]} numberOfLines={1}>{item.description}</Text>
          <View style={styles.caseMetaRow}>
            <Ionicons name="location-outline" size={12} color="#9CA3AF" />
            <Text style={styles.caseLocation} numberOfLines={1}>{formatLocation(item.location?.coordinates)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <ScreenTransition>
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#00F0D1" />
        </View>
      </ScreenTransition>
    );
  }

  return (
    <ScreenTransition>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.canvas }]}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Minimal Header */}
        <View style={styles.header}>
          <View style={styles.userInfo}>
            {user?.imageUrl ? (
              <Image source={{ uri: user.imageUrl }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatarPlaceholder, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Ionicons name="person-outline" size={20} color={colors.text} />
              </View>
            )}
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={[styles.welcomeText, { color: colors.textSubtle }]}>{t('welcomeBackComma')}</Text>
              <View style={styles.nameRow}>
                <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>{profile?.name || user?.fullName || 'there'}</Text>
                <Ionicons name="paw" size={15} color="#00F0D1" />
              </View>
            </View>
          </View>
          <TouchableOpacity style={[styles.notificationBtn, { backgroundColor: colors.surface, borderColor: colors.border }]} activeOpacity={0.7}>
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
            <View style={[styles.notifDot, { borderColor: colors.surface }]} />
          </TouchableOpacity>
        </View>

        {/* Minimal Hero Emergency Card */}
        <View style={[styles.emergencyCard, { backgroundColor: colors.heroBg }]}>
          <View style={styles.emergencyTopRow}>
            <View style={styles.emergencyIconWrap}>
              <Ionicons name="paw" size={18} color="#000" />
            </View>
            <View style={styles.liveChip}>
              <View style={styles.liveDot} />
              <Text style={styles.liveChipText}>{savedThisMonth} {t('savedThisMonth')}</Text>
            </View>
          </View>
          <Text style={styles.emergencyTitle}>{t('emergencyHelp')}</Text>
          <Text style={styles.emergencySub}>{t('emergencySub')}</Text>
          <TouchableOpacity
            style={styles.reportBtn}
            activeOpacity={0.85}
            onPress={() => router.push('/report')}
          >
            <Text style={styles.reportBtnText}>{t('reportEmergency')}</Text>
            <Ionicons name="arrow-forward" size={18} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Minimal Stats Strip */}
        <View style={[styles.statsRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: colors.text }]}>{myCases.length}</Text>
            <Text style={[styles.statLabel, { color: colors.textSubtle }]}>{t('reportsFiled')}</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: '#059669' }]}>{savedThisMonth}</Text>
            <Text style={[styles.statLabel, { color: colors.textSubtle }]}>{t('savedThisMonth')}</Text>
          </View>
        </View>

        {/* My Reported Cases */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('myReportedCases')}</Text>
          <View style={styles.sectionActions}>
            <TouchableOpacity
              style={[styles.refreshBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => fetchMyCases(true)}
              disabled={casesRefreshing}
            >
              {casesRefreshing ? (
                <ActivityIndicator size="small" color="#00F0D1" />
              ) : (
                <Ionicons name="refresh-outline" size={18} color={colors.textMuted} />
              )}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/(citizen)/cases')}>
              <Text style={styles.seeAll}>{t('seeAll')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {myCases.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="document-text-outline" size={26} color={colors.textSubtle} />
            <Text style={[styles.emptyText, { color: colors.textSubtle }]}>{t('noReportsYet')}</Text>
          </View>
        ) : (
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={myCases.slice(0, 6)}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => renderCaseItem(item)}
            contentContainerStyle={styles.horizontalList}
            decelerationRate="fast"
            nestedScrollEnabled
          />
        )}

        {/* Success Stories */}
        <View style={[styles.sectionHeader, { marginTop: 24 }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('successStories')}</Text>
          <Text style={[styles.savedCountText, { color: colors.textSubtle }]}>{stories.length}</Text>
        </View>

        {storiesLoading ? (
          <View style={styles.sectionLoader}>
            <ActivityIndicator size="small" color="#00F0D1" />
          </View>
        ) : stories.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="heart-outline" size={26} color={colors.textSubtle} />
            <Text style={[styles.emptyText, { color: colors.textSubtle }]}>{t('noSuccessStories')}</Text>
          </View>
        ) : (
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={stories}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.horizontalList}
            decelerationRate="fast"
            nestedScrollEnabled
            renderItem={({ item }) => (
              <View style={styles.storyCard}>
                <Image source={{ uri: item.image }} style={styles.storyImg} />
                <LinearGradient colors={['transparent', 'rgba(17,24,39,0.85)']} style={styles.storyOverlay}>
                  <View style={styles.storyTag}>
                    <Text style={styles.storyTagText}>{String(item.category || 'RESOLVED').toUpperCase()}</Text>
                  </View>
                  <Text style={styles.storyTitle} numberOfLines={1}>{t('rescueResolved')}</Text>
                  <Text style={styles.storyDesc} numberOfLines={2}>{item.description}</Text>
                </LinearGradient>
              </View>
            )}
          />
        )}
      </ScrollView>
    </ScreenTransition>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAF9' },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 32 },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 52, marginBottom: 22 },
  userInfo: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: '#00F0D1' },
  avatarPlaceholder: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' },
  welcomeText: { fontSize: 12, color: '#9CA3AF', fontWeight: '500' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 },
  userName: { fontSize: 18, fontWeight: '700', color: '#1A1C1E', flexShrink: 1 },
  notificationBtn: { width: 42, height: 42, backgroundColor: '#FFFFFF', borderRadius: 21, borderWidth: 1, borderColor: '#EEF2F0', alignItems: 'center', justifyContent: 'center' },
  notifDot: { position: 'absolute', top: 10, right: 11, width: 7, height: 7, backgroundColor: '#EF4444', borderRadius: 3.5, borderWidth: 1.5, borderColor: '#FFFFFF' },

  emergencyCard: { backgroundColor: '#1A1C1E', borderRadius: 28, padding: 22, marginBottom: 14 },
  emergencyTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  emergencyIconWrap: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#00F0D1', alignItems: 'center', justifyContent: 'center' },
  liveChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#00F0D1' },
  liveChipText: { fontSize: 11, color: '#E5E7EB', fontWeight: '600' },
  emergencyTitle: { fontSize: 22, fontWeight: '700', color: '#FFFFFF' },
  emergencySub: { fontSize: 13, color: '#9CA3AF', marginTop: 6, marginBottom: 20, lineHeight: 19 },
  reportBtn: { backgroundColor: '#00F0D1', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 15, paddingHorizontal: 20, borderRadius: 18 },
  reportBtnText: { fontWeight: '700', fontSize: 14, letterSpacing: 0.4, color: '#000000' },

  statsRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#EEF2F0', paddingVertical: 16, marginBottom: 26 },
  statCard: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, height: 28, backgroundColor: '#EEF2F0' },
  statValue: { fontSize: 20, fontWeight: '700', color: '#1A1C1E' },
  statLabel: { fontSize: 11, color: '#9CA3AF', marginTop: 3, fontWeight: '500' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#1A1C1E' },
  sectionLoader: { alignItems: 'center', justifyContent: 'center', paddingVertical: 24 },
  seeAll: { color: '#059669', fontSize: 13, fontWeight: '600' },
  sectionActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  refreshBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEF2F0', alignItems: 'center', justifyContent: 'center' },

  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EEF2F0', paddingVertical: 28, alignItems: 'center', gap: 8 },
  emptyText: { color: '#9CA3AF', fontSize: 13, fontWeight: '500' },

  horizontalList: { paddingRight: 10, paddingBottom: 4 },
  caseCard: { width: 260, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', padding: 12, borderRadius: 20, marginRight: 12, borderWidth: 1, borderColor: '#EEF2F0' },
  caseImg: { width: 62, height: 62, borderRadius: 14, backgroundColor: '#F3F4F6' },
  caseInfo: { flex: 1, marginLeft: 12 },
  caseTopRow: { flexDirection: 'row', marginBottom: 4 },
  caseTitle: { fontSize: 14, fontWeight: '600', color: '#1A1C1E' },
  caseMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  caseLocation: { fontSize: 11, color: '#9CA3AF', flex: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusText: { fontSize: 9, fontWeight: '700' },

  savedCountText: { fontSize: 12, color: '#9CA3AF', fontWeight: '600' },
  storyCard: { width: 240, height: 290, marginRight: 14, borderRadius: 24, overflow: 'hidden', backgroundColor: '#E5E7EB' },
  storyImg: { width: '100%', height: '100%' },
  storyOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '65%', justifyContent: 'flex-end', padding: 18 },
  storyTag: { backgroundColor: 'rgba(255,255,255,0.92)', alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, marginBottom: 8 },
  storyTagText: { fontSize: 9, fontWeight: '700', color: '#1A1C1E', letterSpacing: 0.4 },
  storyTitle: { fontSize: 17, fontWeight: '700', color: '#FFFFFF' },
  storyDesc: { fontSize: 12, color: 'rgba(255,255,255,0.82)', marginTop: 4, lineHeight: 17 },
});