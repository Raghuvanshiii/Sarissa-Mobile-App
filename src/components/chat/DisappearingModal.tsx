import React, { useState, useEffect } from 'react';
import { Modal, View, Text, TouchableOpacity, Pressable, StyleSheet } from 'react-native';
import { Clock } from 'lucide-react-native';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';

interface DisappearingModalProps {
  isOpen: boolean;
  onClose: () => void;
  disappearingTimer?: string;
  onSetDisappearingTimer: (timer: 'off' | '24h' | '7d' | '90d') => void;
}

export const DisappearingModal: React.FC<DisappearingModalProps> = ({
  isOpen,
  onClose,
  disappearingTimer = 'off',
  onSetDisappearingTimer,
}) => {
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);
  const [selected, setSelected] = useState<'off' | '24h' | '7d' | '90d'>(
    (disappearingTimer as 'off' | '24h' | '7d' | '90d') || 'off'
  );

  useEffect(() => {
    if (isOpen) {
      setSelected((disappearingTimer as 'off' | '24h' | '7d' | '90d') || 'off');
    }
  }, [isOpen, disappearingTimer]);

  const options: { id: '24h' | '7d' | '90d' | 'off'; label: string }[] = [
    { id: '24h', label: '24 Hours' },
    { id: '7d', label: '7 Days' },
    { id: '90d', label: '90 Days' },
    { id: 'off', label: 'Off' },
  ];

  const handleDone = () => {
    if (selected !== disappearingTimer) {
      onSetDisappearingTimer(selected);
    }
    onClose();
  };

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.card, { backgroundColor: colors.background, borderColor: colors.borderCard }]}
        >
          <View style={[styles.iconCircle, { backgroundColor: colors.pinkLight }]}>
            <Clock size={26} color={colors.pinkDark} />
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Disappearing messages</Text>
          <Text style={[styles.sub, { color: colors.textSecondary }]}>
            Make messages in this chat disappear after a set period of time.
          </Text>

          <View style={{ width: '100%', gap: 10, marginVertical: 18 }}>
            {options.map((opt) => {
              const isSelected = selected === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => setSelected(opt.id)}
                  style={[
                    styles.optRow,
                    {
                      borderColor: isSelected ? colors.pinkDark : colors.borderCard,
                      borderWidth: isSelected ? 2 : 1,
                      backgroundColor: isSelected ? colors.pinkLight : colors.surface,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: isSelected ? '700' : '500',
                      color: isSelected ? colors.pinkDark : colors.textPrimary,
                      fontFamily: FONTS.handwriting,
                    }}
                  >
                    {opt.label}
                  </Text>
                  <View
                    style={[
                      styles.radio,
                      {
                        borderColor: isSelected ? colors.pinkDark : colors.borderCard,
                        backgroundColor: isSelected ? colors.pinkDark : 'transparent',
                      },
                    ]}
                  />
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            onPress={handleDone}
            style={[styles.doneBtn, { backgroundColor: colors.pinkDark }]}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700', fontFamily: FONTS.handwriting }}>
              Done
            </Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  card: { borderRadius: 26, borderWidth: 1, padding: 22, alignItems: 'center' },
  iconCircle: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '700', fontFamily: FONTS.handwriting, marginBottom: 4 },
  sub: { fontSize: 13, fontFamily: FONTS.handwriting, textAlign: 'center' },
  optRow: { width: '100%', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  radio: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5 },
  doneBtn: { width: '100%', paddingVertical: 12, borderRadius: 14, alignItems: 'center' },
});
