import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, ActivityIndicator, Modal, Linking, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useUser, useAuth } from '@clerk/clerk-expo'; // Logo fetch & API token
import { useBackendUserProfile } from '../../lib/useBackendUserProfile'; // Real-time DB data ke liye
import ScreenTransition from '../../components/ScreenTransition';
import HoldToRescueButton from '../../components/HoldToRescueButton';
import { useLanguage } from '../../lib/i18n';
import { useTheme } from '../../lib/theme';
import axios from 'axios';
import { API_URL } from '../../constants';
import { Alert } from 'react-native';

const getDistanceFromLatLonInKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return (R * c).toFixed(1);
};

const parseCaseDetails = (raw?: string): { condition: string; notes: string } => {
  const text = String(raw || '').trim();
  if (!text) return { condition: '', notes: '' };
  const sepIndex = text.indexOf('. ');
  if (sepIndex > 0) {
    return {
      condition: text.slice(0, sepIndex).trim(),
      notes: text.slice(sepIndex + 2).trim(),
    };
  }
  return { condition: text, notes: '' };
};

export default function NGOHome() {
  const router = useRouter();
  const { user } = useUser();
  const { getToken } = useAuth();
  const { profile, loading, refetch } = useBackendUserProfile();
  const { t } = useLanguage();
  const { colors } = useTheme();

  const [urgentCases, setUrgentCases] = useState<any[]>([]);
  const [selectedCase, setSelectedCase] = useState<any>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const fetchUrgentCases = async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const coords = profile?.location?.coordinates;
      let url = `${API_URL}/cases/nearby`;
      if (coords && coords.length === 2) {
        url += `?lng=${coords[0]}&lat=${coords[1]}&distance=50`;
      }
      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const pendingCases = (res.data.data || []).filter((c: any) => c.status === 'PENDING');
      setUrgentCases(pendingCases);
    } catch (err) {
      console.error('Error fetching urgent cases', err);
    }
  };

  useEffect(() => {
    if (profile) {
      fetchUrgentCases();
      const interval = setInterval(fetchUrgentCases, 15000); // Real-time polling every 15s
      return () => clearInterval(interval);
    }
  }, [profile]);

  const handleRescue = async (caseId: string) => {
    try {
      const token = await getToken();
      await axios.put(`${API_URL}/cases/${caseId}/accept`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      Alert.alert(t('success'), t('caseAcceptedMsg'), [
        { text: t('viewOngoing'), onPress: () => router.push('/(ngo)/cases') },
        { text: t('ok') }
      ]);
      fetchUrgentCases();
      refetch(); // Update global DB stats
    } catch (err: any) {
      if (err.response?.status === 409) {
        Alert.alert(t('tooSlow'), t('alreadyAccepted'));
        fetchUrgentCases();
      } else {
        Alert.alert(t('error'), t('unableToAccept'));
      }
    }
  };

  // Loader jab tak DB se data na aa jaye
  if (loading) {
    return (
      <ScreenTransition>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' }}>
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
          <View style={styles.ngoInfo}>
            <Image source={{ uri: user?.imageUrl }} style={styles.logo} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={[styles.welcomeText, { color: colors.textSubtle }]}>{t('welcomeBackComma')}</Text>
              <View style={styles.nameRow}>
                <Text style={[styles.ngoName, { color: colors.text }]} numberOfLines={1}>{profile?.name || user?.fullName}</Text>
                <Ionicons name="paw" size={15} color="#00F0D1" />
              </View>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.notificationBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            activeOpacity={0.7}
            onPress={() => router.push('/(ngo)/notifications')}
          >
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
            <View style={[styles.notifDot, { borderColor: colors.surface }]} />
          </TouchableOpacity>
        </View>

        {/* Minimal Hero Nearby Card */}
        <View style={[styles.nearbyCard, { backgroundColor: colors.heroBg }]}>
          <View style={styles.nearbyTopRow}>
            <View style={styles.nearbyIconWrap}>
              <Ionicons name="compass-outline" size={18} color="#000" />
            </View>
            <View style={styles.liveChip}>
              <View style={styles.liveDot} />
              <Text style={styles.liveChipText}>{urgentCases.length} {t('urgentReports')}</Text>
            </View>
          </View>
          <Text style={styles.nearbyTitle}>{t('nearbyCases')}</Text>
          <Text style={styles.nearbySub}>{t('nearbyCasesSub')}</Text>
          <TouchableOpacity
            style={styles.checkBtn}
            activeOpacity={0.85}
            onPress={() => router.push('/(ngo)/cases')}
          >
            <Text style={styles.checkBtnText}>{t('checkNow')}</Text>
            <Ionicons name="arrow-forward" size={18} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Minimal Live Stats Strip */}
        <View style={[styles.statsContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: colors.text }]}>{urgentCases.length}</Text>
            <Text style={[styles.statLabel, { color: colors.textSubtle }]}>{t('statusPending')}</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#3B82F6' }]}>{profile?.stats?.active ?? 0}</Text>
            <Text style={[styles.statLabel, { color: colors.textSubtle }]}>{t('activeCases')}</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#059669' }]}>{profile?.stats?.solved ?? 0}</Text>
            <Text style={[styles.statLabel, { color: colors.textSubtle }]}>{t('casesSolved')}</Text>
          </View>
        </View>

        {/* Urgent Reports Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t('urgentReports')}</Text>
          <TouchableOpacity
            style={[styles.refreshBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => { refetch(); fetchUrgentCases(); }}
          >
            <Ionicons name="refresh-outline" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {urgentCases.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="shield-checkmark-outline" size={32} color={colors.textSubtle} />
            <Text style={[styles.emptyText, { color: colors.textSubtle }]}>{t('noUrgentCases')}</Text>
          </View>
        ) : (
          urgentCases.map((caseItem) => {
            let distanceLabel = t('calculating');
            const myCoords = profile?.location?.coordinates;
            const caseCoords = caseItem.location?.coordinates;

            if (myCoords && myCoords.length === 2 && caseCoords && caseCoords.length === 2) {
              distanceLabel = getDistanceFromLatLonInKm(myCoords[1], myCoords[0], caseCoords[1], caseCoords[0]) + ' km';
            }

            return (
              <TouchableOpacity
                key={caseItem._id}
                style={[styles.urgentCaseCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                activeOpacity={0.9}
                onPress={() => {
                  setSelectedCase(caseItem);
                  setModalVisible(true);
                }}
              >
                <Image
                  source={{ uri: caseItem.image || 'https://images.unsplash.com/photo-1544568100-847a948585b9' }}
                  style={styles.caseImg}
                />
                <View style={styles.caseContent}>
                  <View style={styles.caseHeader}>
                    <Text style={[styles.caseTitle, { color: colors.text }]} numberOfLines={1}>
                      {caseItem.animalType ? `${caseItem.animalType} · ${caseItem.category || 'Rescue'}` : (caseItem.category || 'Rescue Case')}
                    </Text>
                    <View style={styles.distanceTag}>
                      <Text style={styles.distanceText}>{distanceLabel}</Text>
                    </View>
                  </View>
                  <View style={styles.caseLocRow}>
                    <Ionicons name="location-outline" size={12} color="#9CA3AF" />
                    <Text style={styles.caseLoc} numberOfLines={1}>
                      {caseItem.locationText || t('locationUnknown')}
                    </Text>
                  </View>
                  <View style={styles.caseFooter}>
                    <Text style={styles.timeText}>{t('holdToRescueHint')}</Text>
                    <HoldToRescueButton
                      label={t('rescue')}
                      holdingLabel={t('holdShort')}
                      duration={1500}
                      onComplete={() => handleRescue(caseItem._id)}
                      style={styles.viewBtn}
                      textStyle={styles.viewBtnText}
                    />
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Case Details Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={{ flex: 1 }} onPress={() => setModalVisible(false)} />
          <View style={styles.modalBody}>
            <View style={styles.modalHandle} />

            <ScrollView style={{ flex: 1 }} nestedScrollEnabled showsVerticalScrollIndicator={true}>
              <Image
                source={{ uri: selectedCase?.image }}
                style={styles.modalImage}
              />

              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={styles.modalTitle}>{selectedCase?.animalType || 'Stray Animal'}</Text>
                    <View style={styles.categoryBadgeRow}>
                      <View style={styles.categoryPill}>
                        <Text style={styles.categoryPillText}>{selectedCase?.category || 'Other'} Case</Text>
                      </View>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.directionCircle}
                    onPress={() => {
                      const lat = selectedCase?.location?.coordinates?.[1];
                      const lng = selectedCase?.location?.coordinates?.[0];
                      if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
                        Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
                      }
                    }}
                  >
                    <Ionicons name="navigate" size={24} color="#FFF" />
                  </TouchableOpacity>
                </View>

                <View style={styles.detailGrid}>
                  <View style={styles.detailItem}>
                    <Ionicons name="calendar-outline" size={18} color="#00F0D1" />
                    <View style={{ marginLeft: 10, flex: 1 }}>
                      <Text style={styles.detailLabel}>{t('postedOn')}</Text>
                      <Text style={styles.detailValue}>
                        {selectedCase?.createdAt ? new Date(selectedCase.createdAt).toLocaleDateString() : t('na')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailItem}>
                    <Ionicons name="person-outline" size={18} color="#00F0D1" />
                    <View style={{ marginLeft: 10, flex: 1 }}>
                      <Text style={styles.detailLabel}>{t('reportedBy')}</Text>
                      <Text style={styles.detailValue} numberOfLines={2}>
                        {selectedCase?.reporterID?.name || (typeof selectedCase?.reporterID === 'string' ? t('loading') : t('anonymous'))}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={[styles.detailItem, { marginBottom: 15 }]}>
                  <Ionicons name="location-outline" size={18} color="#00F0D1" />
                  <View style={{ marginLeft: 10, flex: 1 }}>
                    <Text style={styles.detailLabel}>{t('location')}</Text>
                    <Text style={styles.detailValue}>{selectedCase?.locationText || t('locationNotSpecified')}</Text>
                  </View>
                </View>

                {(() => {
                  const parsed = parseCaseDetails(selectedCase?.description);
                  return (
                    <>
                      <Text style={styles.descriptionTitle}>{t('condition')}</Text>
                      <View style={styles.conditionBox}>
                        <Text style={styles.conditionText}>{parsed.condition || t('notSpecified')}</Text>
                      </View>

                      {parsed.notes ? (
                        <>
                          <Text style={[styles.descriptionTitle, { marginTop: 14 }]}>{t('additionalNotes')}</Text>
                          <Text style={styles.modalDescription}>{parsed.notes}</Text>
                        </>
                      ) : null}
                    </>
                  );
                })()}

                <View style={{ height: 24 }} />

                <HoldToRescueButton
                  label={t('holdToAcceptRescue')}
                  holdingLabel={t('keepHolding')}
                  duration={1500}
                  onComplete={() => {
                    if (selectedCase?._id) {
                      handleRescue(selectedCase._id);
                      setModalVisible(false);
                    }
                  }}
                  style={styles.modalRescueBtn}
                  textStyle={styles.modalRescueText}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenTransition>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAF9' },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 52, marginBottom: 22 },
  ngoInfo: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 12 },
  logo: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: '#00F0D1' },
  welcomeText: { fontSize: 12, color: '#9CA3AF', fontWeight: '500' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 },
  ngoName: { fontSize: 18, fontWeight: '700', color: '#1A1C1E', flexShrink: 1 },
  notificationBtn: { width: 42, height: 42, backgroundColor: '#FFFFFF', borderRadius: 21, borderWidth: 1, borderColor: '#EEF2F0', alignItems: 'center', justifyContent: 'center' },
  notifDot: { position: 'absolute', top: 10, right: 11, width: 7, height: 7, backgroundColor: '#EF4444', borderRadius: 3.5, borderWidth: 1.5, borderColor: '#FFFFFF' },

  nearbyCard: { backgroundColor: '#1A1C1E', borderRadius: 28, padding: 22, marginBottom: 14 },
  nearbyTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  nearbyIconWrap: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#00F0D1', alignItems: 'center', justifyContent: 'center' },
  liveChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#00F0D1' },
  liveChipText: { fontSize: 11, color: '#E5E7EB', fontWeight: '600' },
  nearbyTitle: { fontSize: 22, fontWeight: '700', color: '#FFFFFF' },
  nearbySub: { fontSize: 13, color: '#9CA3AF', marginTop: 6, marginBottom: 20, lineHeight: 19 },
  checkBtn: { backgroundColor: '#00F0D1', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, paddingHorizontal: 20, borderRadius: 18 },
  checkBtnText: { fontWeight: '700', fontSize: 14, letterSpacing: 0.4, color: '#000000' },

  statsContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#EEF2F0', paddingVertical: 16, marginBottom: 26 },
  statItem: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, height: 28, backgroundColor: '#EEF2F0' },
  statValue: { fontSize: 20, fontWeight: '700', color: '#1A1C1E' },
  statLabel: { fontSize: 11, color: '#9CA3AF', marginTop: 3, fontWeight: '500' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#1A1C1E' },
  refreshBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EEF2F0', alignItems: 'center', justifyContent: 'center' },

  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EEF2F0', paddingVertical: 32, alignItems: 'center', gap: 10 },
  emptyText: { color: '#9CA3AF', fontSize: 13, fontWeight: '500' },

  urgentCaseCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 12, flexDirection: 'row', borderWidth: 1, borderColor: '#EEF2F0', marginBottom: 12 },
  caseImg: { width: 84, height: 84, borderRadius: 16, backgroundColor: '#F3F4F6' },
  caseContent: { flex: 1, marginLeft: 14, justifyContent: 'space-between' },
  caseHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  caseTitle: { fontSize: 15, fontWeight: '700', color: '#1A1C1E', flex: 1 },
  distanceTag: { backgroundColor: '#E1FBF2', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  distanceText: { fontSize: 10, color: '#059669', fontWeight: '700' },
  caseLocRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  caseLoc: { fontSize: 12, color: '#9CA3AF', flex: 1 },
  caseFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  timeText: { fontSize: 11, color: '#9CA3AF', fontWeight: '500' },
  viewBtn: { backgroundColor: '#00F0D1', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12 },
  viewBtnText: { fontSize: 12, fontWeight: '700', color: '#000000' },

  // Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalBody: { backgroundColor: '#FFF', borderTopLeftRadius: 30, borderTopRightRadius: 30, height: '85%', overflow: 'hidden' },
  modalHandle: { width: 40, height: 5, backgroundColor: '#E5E7EB', borderRadius: 3, alignSelf: 'center', marginVertical: 15 },
  modalImage: { width: '100%', height: 250 },
  modalContent: { padding: 25, paddingBottom: 50 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  modalTitle: { fontSize: 24, fontWeight: 'bold', color: '#1A1C1E' },
  modalSubtitle: { fontSize: 14, color: '#9CA3AF' },
  directionCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#00F0D1', justifyContent: 'center', alignItems: 'center', elevation: 5 },
  detailGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  detailItem: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  detailLabel: { fontSize: 12, color: '#9CA3AF' },
  detailValue: { fontSize: 14, fontWeight: '600', color: '#4B5563', marginTop: 2 },
  categoryBadgeRow: { flexDirection: 'row', marginTop: 6 },
  categoryPill: { backgroundColor: '#E1FBF2', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  categoryPillText: { fontSize: 12, fontWeight: 'bold', color: '#059669' },
  conditionBox: { backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  conditionText: { fontSize: 14, fontWeight: '600', color: '#1A1C1E' },
  divider: { height: 1, backgroundColor: '#F3F4F6', marginVertical: 15 },
  descriptionTitle: { fontSize: 16, fontWeight: 'bold', color: '#1A1C1E', marginBottom: 8 },
  modalDescription: { fontSize: 15, color: '#4B5563', lineHeight: 22 },
  modalRescueBtn: { backgroundColor: '#00F0D1', padding: 18, borderRadius: 15, alignItems: 'center', marginTop: 20 },
  modalRescueText: { fontSize: 16, fontWeight: 'bold', color: '#1A1C1E' },
  closeBtn: { padding: 18, alignItems: 'center' },
  closeBtnText: { color: '#9CA3AF', fontWeight: '600' }
});