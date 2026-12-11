import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { X, Search, Users, Check, Camera, AlertCircle } from 'lucide-react-native';
import { useChatStore } from '../../store/useChatStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import { apiService } from '../../services/api';
import { User } from '../../types';
import { getThemeColors, FONTS } from '../../constants/theme';
import { getMediaUrl } from '../../utils/media';
import { Avatar } from '../common/Avatar';

export const CreateGroupModal: React.FC = () => {
  const {
    isCreateGroupModalOpen,
    closeCreateGroupModal,
    searchResults,
    isSearching,
    searchUsers,
    createGroup,
  } = useChatStore();

  const { user: currentUser } = useAuthStore();
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [groupAvatar, setGroupAvatar] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isCreateGroupModalOpen) return;
    const t = setTimeout(() => searchUsers(searchTerm.trim()), 250);
    return () => clearTimeout(t);
  }, [searchTerm, isCreateGroupModalOpen, searchUsers]);

  useEffect(() => {
    if (isCreateGroupModalOpen) {
      setGroupName('');
      setGroupDescription('');
      setSearchTerm('');
      setSelectedIds([]);
      setSelectedUsers([]);
      setGroupAvatar('');
      setErrorMsg(null);
      setIsSubmitting(false);
    }
  }, [isCreateGroupModalOpen]);

  const availableUsers = searchResults.filter((u) => u._id !== currentUser?._id);

  const toggleUser = (u: User) => {
    setErrorMsg(null);
    if (selectedIds.includes(u._id)) {
      setSelectedIds((p) => p.filter((id) => id !== u._id));
      setSelectedUsers((p) => p.filter((x) => x._id !== u._id));
    } else {
      setSelectedIds((p) => [...p, u._id]);
      setSelectedUsers((p) => [...p, u]);
    }
  };

  const handlePickAvatar = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    setIsUploadingAvatar(true);
    try {
      const up = await apiService.uploadSingle({
        uri: asset.uri,
        name: asset.fileName || `group_${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
      if (up.success && up.attachment?.url) {
        setGroupAvatar(up.attachment.url);
      }
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : 'Failed to upload icon');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    const trimmed = groupName.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a group name');
      return;
    }
    if (selectedIds.length === 0) {
      setErrorMsg('Please select at least 1 participant');
      return;
    }
    setIsSubmitting(true);
    try {
      const conv = await createGroup({
        name: trimmed,
        description: groupDescription.trim() || undefined,
        participantIds: selectedIds,
        avatar: groupAvatar || undefined,
      });
      if (!conv) setErrorMsg('Failed to create group.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={isCreateGroupModalOpen} animationType="slide" onRequestClose={closeCreateGroupModal}>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={[styles.iconBox, { backgroundColor: colors.pinkLight, borderColor: colors.borderCard }]}>
              <Users size={18} color={colors.pinkDark} />
            </View>
            <View>
              <Text style={[styles.title, { color: colors.textPrimary }]}>Create New Group</Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                Add members to start a group conversation
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={closeCreateGroupModal} style={{ padding: 6 }}>
            <X size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {errorMsg && (
          <View style={[styles.errBox, { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder }]}>
            <AlertCircle size={16} color={colors.danger} />
            <Text style={{ flex: 1, fontSize: 12, color: colors.danger, fontFamily: FONTS.handwriting }}>
              {errorMsg}
            </Text>
          </View>
        )}

        <View style={[styles.metaWrap, { backgroundColor: colors.surfaceMuted, borderBottomColor: colors.borderSubtle }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <TouchableOpacity
              onPress={handlePickAvatar}
              disabled={isUploadingAvatar}
              style={[styles.avatarBtn, { backgroundColor: colors.pinkLight, borderColor: colors.borderCard }]}
            >
              {isUploadingAvatar ? (
                <ActivityIndicator size="small" color={colors.pinkDark} />
              ) : groupAvatar ? (
                <Image source={{ uri: getMediaUrl(groupAvatar) }} style={{ width: 52, height: 52, borderRadius: 16 }} />
              ) : (
                <Camera size={22} color={colors.pinkDark} />
              )}
            </TouchableOpacity>

            <TextInput
              value={groupName}
              onChangeText={setGroupName}
              maxLength={60}
              placeholder="Group name (e.g. Design collective)"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { flex: 1, backgroundColor: colors.surface, borderColor: colors.borderCard, color: colors.textPrimary }]}
            />
          </View>

          <TextInput
            value={groupDescription}
            onChangeText={setGroupDescription}
            maxLength={200}
            placeholder="Optional group description..."
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.borderCard, color: colors.textPrimary }]}
          />
        </View>

        {selectedUsers.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={[styles.chipsBar, { backgroundColor: colors.surface, borderBottomColor: colors.borderSubtle }]}
            contentContainerStyle={{ paddingHorizontal: 12, gap: 8, alignItems: 'center' }}
          >
            {selectedUsers.map((u) => (
              <TouchableOpacity
                key={u._id}
                onPress={() => toggleUser(u)}
                style={[styles.chip, { backgroundColor: colors.pinkLight, borderColor: colors.borderCard }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.berryInk, fontFamily: FONTS.handwriting }}>
                  {u.fullName.split(' ')[0]}
                </Text>
                <X size={12} color={colors.pinkDark} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        <View style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle }}>
          <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
            <Search size={15} color={colors.textMuted} />
            <TextInput
              value={searchTerm}
              onChangeText={setSearchTerm}
              placeholder="Filter colleagues to invite..."
              placeholderTextColor={colors.textMuted}
              style={{ flex: 1, fontSize: 13, color: colors.textPrimary, fontFamily: FONTS.handwriting }}
            />
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 12, gap: 8 }}>
          {isSearching ? (
            <ActivityIndicator size="small" color={colors.pinkDark} style={{ marginTop: 24 }} />
          ) : (
            availableUsers.map((u) => {
              const isSelected = selectedIds.includes(u._id);
              return (
                <TouchableOpacity
                  key={u._id}
                  onPress={() => toggleUser(u)}
                  style={[
                    styles.userCard,
                    {
                      backgroundColor: isSelected ? colors.pinkLight : colors.surface,
                      borderColor: isSelected ? colors.pinkDark : colors.borderCard,
                    },
                  ]}
                >
                  <Avatar uri={u.avatar} name={u.fullName} size={36} status={u.status} showStatus />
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
          <Text style={{ fontSize: 13, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
            {selectedIds.length} member{selectedIds.length === 1 ? '' : 's'} selected
          </Text>
          <TouchableOpacity
            disabled={isSubmitting || !groupName.trim() || selectedIds.length === 0}
            onPress={handleSubmit}
            style={[
              styles.createBtn,
              {
                backgroundColor: colors.pinkDark,
                opacity: isSubmitting || !groupName.trim() || selectedIds.length === 0 ? 0.5 : 1,
              },
            ]}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Check size={15} color="#FFFFFF" strokeWidth={2.5} />
            )}
            <Text style={{ color: '#FFFFFF', fontWeight: '700', fontFamily: FONTS.handwriting }}>
              Create Group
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
  title: { fontSize: 17, fontWeight: '700', fontFamily: FONTS.handwriting },
  errBox: { margin: 12, padding: 10, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  metaWrap: { padding: 12, borderBottomWidth: 1, gap: 10 },
  avatarBtn: { width: 52, height: 52, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, fontFamily: FONTS.handwriting },
  chipsBar: { maxHeight: 48, borderBottomWidth: 1 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, borderWidth: 1 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8 },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, borderWidth: 1 },
  checkCircle: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: 14, borderTopWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  createBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
});
