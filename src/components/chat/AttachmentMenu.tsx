import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Pressable,
  StyleSheet,
} from 'react-native';
import {
  FileText,
  Image as ImageIcon,
  Camera,
  Headphones,
  User,
  BarChart2,
  Sticker,
} from 'lucide-react-native';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';

interface AttachmentMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectDocument: () => void;
  onSelectPhotosVideos: () => void;
  onSelectCamera: () => void;
  onSelectAudio: () => void;
  onSelectContact: () => void;
  onSelectPoll: () => void;
  onSelectNewSticker: () => void;
}

export const AttachmentMenu: React.FC<AttachmentMenuProps> = ({
  isOpen,
  onClose,
  onSelectDocument,
  onSelectPhotosVideos,
  onSelectCamera,
  onSelectAudio,
  onSelectContact,
  onSelectPoll,
  onSelectNewSticker,
}) => {
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const items = [
    { id: 'document', label: 'Document', color: '#7F66FF', Icon: FileText, action: onSelectDocument },
    {
      id: 'photos_videos',
      label: 'Photos & videos',
      color: '#007BFC',
      Icon: ImageIcon,
      action: onSelectPhotosVideos,
    },
    { id: 'camera', label: 'Camera', color: '#FF2E74', Icon: Camera, action: onSelectCamera },
    { id: 'audio', label: 'Audio', color: '#FF6B00', Icon: Headphones, action: onSelectAudio },
    { id: 'contact', label: 'Contact', color: '#00A884', Icon: User, action: onSelectContact },
    { id: 'poll', label: 'Poll', color: '#FFBC00', Icon: BarChart2, action: onSelectPoll },
    {
      id: 'new_sticker',
      label: 'New sticker',
      color: '#00A884',
      Icon: Sticker,
      action: onSelectNewSticker,
    },
  ];

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.card,
            {
              backgroundColor: colors.background,
              borderColor: colors.borderCard,
            },
          ]}
        >
          {items.map((item) => {
            const Icon = item.Icon;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => {
                  onClose();
                  item.action();
                }}
                activeOpacity={0.7}
                style={styles.row}
              >
                <View style={[styles.iconWrap, { backgroundColor: `${item.color}18` }]}>
                  <Icon size={20} color={item.color} strokeWidth={2.2} />
                </View>
                <Text style={[styles.label, { color: colors.textPrimary }]}>{item.label}</Text>
              </TouchableOpacity>
            );
          })}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-end',
    padding: 16,
    paddingBottom: 78,
  },
  card: {
    width: 240,
    borderRadius: 20,
    borderWidth: 1,
    padding: 8,
    shadowColor: '#C24A68',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: FONTS.handwriting,
  },
});
