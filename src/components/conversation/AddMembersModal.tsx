import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { X, Search, UserPlus, Check, AlertCircle } from 'lucide-react-native';
import { apiService } from '../../services/api';
import { User } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { Avatar } from '../common/Avatar';

interface AddMembersModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentParticipantIds: string[];
  groupName?: string;
  onAddMembers: (selectedIds: string[]) => Promise<void>;
}

export const AddMembersModal: React.FC<AddMembersModalProps> = ({
  isOpen,
  onClose,
  currentParticipantIds,
  groupName,
  onAddMembers,
}) => {
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const [searchTerm, setSearchTerm] = useState('');
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setSearchTerm('');
      setSelectedIds([]);
      setError(null);
      return;
    }
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await apiService.searchUsers(searchTerm.trim());
        const existingSet = new Set(currentParticipantIds);
        setAvailableUsers(res.users.filter((u) => !existingSet.has(u._id)));
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Failed to search users');
      } finally {
        setIsLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [isOpen, searchTerm, currentParticipantIds]);

  const toggleUser = (uid: string) => {
    setSelectedIds((p) => (p.includes(uid) ? p.filter((id) => id !== uid) : [...p, uid]));
  };

  const handleSubmit = async () => {
    if (selectedIds.length === 0) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await onAddMembers(selectedIds);
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to add members');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={isOpen} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={[styles.iconBox, { backgroundColor: colors.pinkLight, borderColor: colors.borderCard }]}>
              <UserPlus size={18} color={colors.pinkDark} />
            </View>
            <View>
              <Text style={[styles.title, { color: colors.textPrimary }]}>Add Members</Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                to {groupName || 'Group'}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={{ padding: 6 }}>
            <X size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle }}>
          <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
            <Search size={15} color={colors.textMuted} />
            <TextInput
              value={searchTerm}
              onChangeText={setSearchTerm}
              placeholder="Search by name, @username, or email..."
              placeholderTextColor={colors.textMuted}
              style={{ flex: 1, fontSize: 13, color: colors.textPrimary, fontFamily: FONTS.handwriting }}
            />
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 12, gap: 8 }}>
          {error && (
            <View style={[styles.errBox, { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder }]}>
              <AlertCircle size={15} color={colors.danger} />
              <Text style={{ flex: 1, fontSize: 12, color: colors.danger }}>{error}</Text>
            </View>
          )}
          {isLoading ? (
            <ActivityIndicator size="small" color={colors.pinkDark} style={{ marginTop: 28 }} />
          ) : availableUsers.length === 0 ? (
            <Text style={{ textAlign: 'center', marginTop: 28, fontSize: 13, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
              {searchTerm ? 'No new users match search' : 'All directory users are already in this group'}
            </Text>
          ) : (
            availableUsers.map((u) => {
              const isSelected = selectedIds.includes(u._id);
              return (
                <TouchableOpacity
                  key={u._id}
                  onPress={() => toggleUser(u._id)}
                  style={[
                    styles.userCard,
                    {
                      backgroundColor: isSelected ? colors.pinkLight : colors.surface,
                      borderColor: isSelected ? colors.pinkDark : colors.borderCard,
                    },
                  ]}
                >
                  <Avatar uri={u.avatar} name={u.fullName} size={38} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                      {u.fullName}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.pinkDark }}>@{u.username}</Text>
                  </View>
                  <View
                    style={[
                      styles.checkCircle,
                      {
                        backgroundColor: isSelected ? colors.pinkDark : colors.surface,
                        borderColor: isSelected ? colors.pinkDark : colors.borderCard,
                      },
                    ]}
                  >
                    {isSelected && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>

        <View style={[styles.footer, { backgroundColor: colors.surfaceMuted, borderTopColor: colors.borderSubtle }]}>
          <TouchableOpacity onPress={onClose} style={[styles.cancelBtn, { borderColor: colors.borderCard }]}>
            <Text style={{ color: colors.textSecondary, fontWeight: '700', fontFamily: FONTS.handwriting }}>
              Cancel
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            disabled={selectedIds.length === 0 || isSubmitting}
            onPress={handleSubmit}
            style={[
              styles.addBtn,
              {
                backgroundColor: colors.pinkDark,
                opacity: selectedIds.length === 0 || isSubmitting ? 0.5 : 1,
              },
            ]}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <UserPlus size={15} color="#FFFFFF" />
            )}
            <Text style={{ color: '#FFFFFF', fontWeight: '700', fontFamily: FONTS.handwriting }}>
              Add {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderBottomWidth: 1 },
  iconBox: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700', fontFamily: FONTS.handwriting },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8 },
  errBox: { padding: 10, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, borderWidth: 1 },
  checkCircle: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: 14, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
});
