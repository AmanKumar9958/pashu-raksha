import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, ActivityIndicator, Modal, Linking, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useUser, useAuth } from '@clerk/clerk-expo'; // Logo fetch & API token
import { useBackendUserProfile } from '../../lib/useBackendUserProfile'; // Real-time DB data ke liye
import ScreenTransition from '../../components/ScreenTransition';
import HoldToRescueButton from '../../components/HoldToRescueButton';
import { useLanguage } from '../../lib/i18n';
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
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* 1. Dynamic Header (Logo from Email) */}
        <View style={styles.header}>
          <View style={styles.ngoInfo}>
            {/* Clerk se user ka profile picture (email logo) fetch kiya */}
            <Image
              source={{ uri: user?.imageUrl }}
              style={styles.logo}
            />
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.welcomeText}>{t('welcomeBackComma')}</Text>
              {/* Real-time Name from DB */}
              <Text style={styles.ngoName}>{profile?.name || user?.fullName} 🏠</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.notificationBtn} onPress={() => router.push('/(ngo)/notifications')}>
            <Ionicons name="notifications" size={24} color="#1A1C1E" />
            <View style={styles.notifDot} />
          </TouchableOpacity>
        </View>

        {/* 2. Main Action Card with Dog House Icon */}
        <View style={styles.nearbyCard}>
          <View style={styles.nearbyInfo}>
            <View style={styles.iconRow}>
              <Text style={styles.nearbyTitle}>{t('nearbyCases')}</Text>
            </View>
            <Text style={styles.nearbySub}>{t('nearbyCasesSub')}</Text>
          </View>
          <TouchableOpacity
            style={styles.checkBtn}
            onPress={() => router.push('/(ngo)/cases')}
          >
            <Text style={styles.checkBtnText}>{t('checkNow')}</Text>
            <Ionicons name="search" size={18} color="#000" />
          </TouchableOpacity>
        </View>

        {/* Urgent Reports Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t('urgentReports')}</Text>
          <TouchableOpacity onPress={() => { refetch(); fetchUrgentCases(); }}>
            <Ionicons name="refresh" size={20} color="#00F0D1" />
          </TouchableOpacity>
        </View>

        {urgentCases.length === 0 ? (
          <View style={{ alignItems: 'center', marginVertical: 30 }}>
            <Ionicons name="shield-checkmark" size={50} color="#E5E7EB" />
            <Text style={{ color: '#9CA3AF', marginTop: 10 }}>{t('noUrgentCases')}</Text>
          </View>
        ) : (
          urgentCases.map((caseItem) => {
            let distanceLabel = t('calculating');
            const myCoords = profile?.location?.coordinates;
            const caseCoords = caseItem.location?.coordinates;

            if (myCoords && myCoords.length === 2 && caseCoords && caseCoords.length === 2) {
              distanceLabel = getDistanceFromLatLonInKm(myCoords[1], myCoords[0], caseCoords[1], caseCoords[0]) + " km";
            }

            return (
              <TouchableOpacity
                key={caseItem._id}
                style={styles.urgentCaseCard}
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
                    <Text style={styles.caseTitle} numberOfLines={1}>
                      {caseItem.animalType ? `${caseItem.animalType} · ${caseItem.category || 'Rescue'}` : (caseItem.category || 'Rescue Case')}
                    </Text>
                    <View style={styles.distanceTag}>
                      <Text style={styles.distanceText}>{distanceLabel}</Text>
                    </View>
                  </View>
                  <Text style={styles.caseLoc} numberOfLines={1}>
                    <Ionicons name="pin" size={12} /> {caseItem.locationText || 'Location unknown'}
                  </Text>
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

        <Text style={styles.footerNote}>{t('fetchingRealtime')}</Text>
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
  container: { flex: 1, backgroundColor: '#F6F8F8', paddingHorizontal: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 50, marginBottom: 25 },
  ngoInfo: { flexDirection: 'row', alignItems: 'center' },
  logo: { width: 55, height: 55, borderRadius: 27.5, borderWidth: 2, borderColor: '#00F0D1' }, // Circular logo from email
  welcomeText: { fontSize: 14, color: '#666' },
  ngoName: { fontSize: 18, fontWeight: 'bold', color: '#1A1C1E' },
  notificationBtn: { padding: 10, backgroundColor: '#F9FAFB', borderRadius: 20 },
  notifDot: { position: 'absolute', top: 12, right: 12, width: 8, height: 8, backgroundColor: '#EF4444', borderRadius: 4, borderWidth: 2, borderColor: '#FFF' },
  nearbyCard: { backgroundColor: '#fff', borderRadius: 32, padding: 25, marginBottom: 25 },
  nearbyInfo: { marginBottom: 20 },
  iconRow: { flexDirection: 'row', alignItems: 'center' },
  nearbyTitle: { fontSize: 24, fontWeight: 'bold', color: '#1A1C1E' },
  nearbySub: { fontSize: 14, color: '#9CA3AF', marginTop: 8, marginBottom: 20 },
  checkBtn: { backgroundColor: '#00F0D1', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 16, borderRadius: 20, gap: 10 },
  checkBtnText: { fontWeight: 'bold', fontSize: 16, color: '#000' },
  statsContainer: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 25, paddingVertical: 20, marginBottom: 30 },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: 'bold', color: '#1A1C1E' },
  statLabel: { fontSize: 11, color: '#9CA3AF', marginTop: 4 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#1A1C1E' },
  urgentCaseCard: { backgroundColor: '#FFF', borderRadius: 25, padding: 12, flexDirection: 'row', borderWidth: 1, borderColor: '#F3F4F6', marginBottom: 20 },
  caseImg: { width: 90, height: 90, borderRadius: 20 },
  caseContent: { flex: 1, marginLeft: 15, justifyContent: 'space-between' },
  caseHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  caseTitle: { fontSize: 16, fontWeight: 'bold', color: '#1A1C1E' },
  distanceTag: { backgroundColor: '#E1FBF2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  distanceText: { fontSize: 10, color: '#059669', fontWeight: 'bold' },
  caseLoc: { fontSize: 13, color: '#666', marginTop: 4 },
  caseFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  timeText: { fontSize: 11, color: '#9CA3AF' },
  viewBtn: { backgroundColor: '#00F0D1', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 12 },
  viewBtnText: { fontSize: 12, fontWeight: 'bold', color: '#000' },
  footerNote: { textAlign: 'center', color: '#CCC', fontSize: 11, marginTop: 10, marginBottom: 40 },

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