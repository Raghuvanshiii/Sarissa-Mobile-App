import React from 'react';
import { Modal, View, Text, TouchableOpacity, Pressable, StyleSheet } from 'react-native';
import { BellOff, Check } from 'lucide-react-native';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';

interface MuteModalProps {
  isOpen: boolean;
  onClose: () => void;
  isMuted: boolean;
  currentDuration?: '8h' | '1w' | 'always';
  onSelect: (duration: '8h' | '1w' | 'always' | 'unmute') => void;
}

export const MuteModal: React.FC<MuteModalProps> = ({
  isOpen,
  onClose,
  isMuted,
  currentDuration,
  onSelect,
}) => {
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const options: { id: '8h' | '1w' | 'always'; label: string }[] = [
    { id: '8h', label: '8 Hours' },
    { id: '1w', label: '1 Week' },
    { id: 'always', label: 'Always' },
  ];

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.card, { backgroundColor: colors.background, borderColor: colors.borderCard }]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <View style={[styles.iconBox, { backgroundColor: colors.pinkLight }]}>
              <BellOff size={20} color={colors.pinkDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                Mute notifications
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                Other participants will not see this
              </Text>
            </View>
          </View>

          <View style={{ gap: 8, marginBottom: 12 }}>
            {options.map((opt) => {
              const active = currentDuration === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => {
                    onSelect(opt.id);
                    onClose();
                  }}
                  style={[
                    styles.row,
                    {
                      borderColor: active ? colors.pinkDark : colors.borderCard,
                      backgroundColor: active ? colors.pinkLight : colors.surface,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                    {opt.label}
                  </Text>
                  {active && <Check size={16} color={colors.pinkDark} />}
                </TouchableOpacity>
              );
            })}

            {isMuted && (
              <TouchableOpacity
                onPress={() => {
                  onSelect('unmute');
                  onClose();
                }}
                style={[styles.unmuteBtn, { backgroundColor: colors.pinkLight }]}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.pinkDark, fontFamily: FONTS.handwriting }}>
                  Unmute notifications
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
              Cancel
            </Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 },
  card: { borderRadius: 24, borderWidth: 1, padding: 20 },
  iconBox: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  row: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  unmuteBtn: { paddingVertical: 11, borderRadius: 14, alignItems: 'center', marginTop: 4 },
  cancelBtn: { paddingVertical: 8, alignItems: 'center' },
});
