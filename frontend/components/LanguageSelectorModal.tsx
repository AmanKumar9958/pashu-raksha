import React from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Language, useLanguage } from '../lib/i18n';
import { useTheme } from '../lib/theme';

interface LanguageSelectorModalProps {
  visible: boolean;
  onClose: () => void;
}

const OPTIONS: { code: Language; label: string; sub: string }[] = [
  { code: 'en', label: 'English', sub: 'Default language' },
  { code: 'hi', label: 'हिन्दी', sub: 'Hindi' },
];

export default function LanguageSelectorModal({ visible, onClose }: LanguageSelectorModalProps) {
  const { language, setLanguage, t } = useLanguage();
  const { colors } = useTheme();

  const handleSelect = (code: Language) => {
    setLanguage(code);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[styles.overlay, { backgroundColor: colors.overlay }]} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: colors.surface }]} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{t('selectLanguage')}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          {OPTIONS.map((opt) => {
            const active = language === opt.code;
            return (
              <TouchableOpacity
                key={opt.code}
                style={[
                  styles.option,
                  { backgroundColor: colors.inputBg, borderColor: colors.border },
                  active && { backgroundColor: colors.brandSoft, borderColor: colors.brand },
                ]}
                onPress={() => handleSelect(opt.code)}
              >
                <View>
                  <Text style={[styles.optionLabel, { color: colors.text }, active && { color: '#059669' }]}>
                    {opt.label}
                  </Text>
                  <Text style={[styles.optionSub, { color: colors.textSubtle }]}>{opt.sub}</Text>
                </View>
                {active && <Ionicons name="checkmark-circle" size={22} color={colors.brand} />}
              </TouchableOpacity>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  sheet: {
    width: '100%',
    backgroundColor: '#FFF',
    borderRadius: 24,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1A1C1E',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
    backgroundColor: '#F9FAFB',
    marginBottom: 10,
  },
  optionActive: {
    backgroundColor: '#E6FBF8',
    borderColor: '#00F0D1',
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1C1E',
  },
  optionLabelActive: {
    color: '#0F766E',
  },
  optionSub: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
});
