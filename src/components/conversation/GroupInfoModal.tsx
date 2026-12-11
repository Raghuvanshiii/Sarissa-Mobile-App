import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import {
  X,
  Search,
  UserPlus,
  Pencil,
  Check,
  Camera,
  ShieldCheck,
  LogOut,
  Crown,
  UserMinus,
  MessageSquare,
} from 'lucide-react-native';
import { useChatStore } from '../../store/useChatStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import { apiService } from '../../services/api';
import { getThemeColors, FONTS } from '../../constants/theme';
import { Avatar } from '../common/Avatar';
import { AddMembersModal } from './AddMembersModal';

export const GroupInfoModal: React.FC = () => {
  const {
    activeConversation,
    isGroupInfoDrawerOpen,
    closeGroupInfoDrawer,
    updateGroupInfo,
    addGroupMembers,
    removeGroupMember,
    getParticipantPresence,
    startDirectChat,
  } = useChatStore();

  const { user: currentUser } = useAuthStore();
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [editedDesc, setEditedDesc] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  if (!isGroupInfoDrawerOpen || !activeConversation || activeConversation.type !== 'group') {
    return null;
  }

  const participants = activeConversation.participants || [];
  const adminIds = (activeConversation.admins || [])
    .map((a) => (typeof a === 'string' ? a : (a as { _id?: string })._id || String(a)))
    .filter(Boolean);

  const creatorId = activeConversation.createdBy
    ? typeof activeConversation.createdBy === 'string'
      ? activeConversation.createdBy
      : String((activeConversation.createdBy as { _id?: string })._id || activeConversation.createdBy)
    : '';

  if (creatorId && !adminIds.includes(creatorId)) adminIds.push(creatorId);

  const currentUserId = currentUser?._id ? String(currentUser._id) : '';
  const isCurrentUserAdmin = Boolean(currentUserId && adminIds.includes(currentUserId));

  const filteredParticipants = participants.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.fullName?.toLowerCase().includes(q) ||
      p.username?.toLowerCase().includes(q) ||
      p.email?.toLowerCase().includes(q)
    );
  });

  const handlePickAvatar = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) return;
    setIsUploadingAvatar(true);
    try {
      const a = res.assets[0];
      const up = await apiService.uploadSingle({
        uri: a.uri,
        name: a.fileName || `group_${Date.now()}.jpg`,
        type: a.mimeType || 'image/jpeg',
      });
      if (up.success && up.attachment?.url) {
        await updateGroupInfo(activeConversation._id, { avatar: up.attachment.url });
      }
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const saveName = async () => {
    if (!editedName.trim() || editedName.trim() === activeConversation.name) {
      setIsEditingName(false);
      return;
    }
    setIsSaving(true);
    try {
      await updateGroupInfo(activeConversation._id, { name: editedName.trim() });
      setIsEditingName(false);
    } finally {
      setIsSaving(false);
    }
  };

  const saveDesc = async () => {
    setIsSaving(true);
    try {
      await updateGroupInfo(activeConversation._id, { description: editedDesc.trim() });
      setIsEditingDesc(false);
    } finally {
      setIsSaving(false);
    }
  };

  const confirmRemove = (memberId: string, name: string) => {
    Alert.alert('Remove from Group?', `Remove ${name} from ${activeConversation.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => removeGroupMember(activeConversation._id, memberId),
      },
    ]);
  };

  const confirmExit = () => {
    if (!currentUser) return;
    Alert.alert('Exit this group?', `You will leave ${activeConversation.name}.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Exit Group',
        style: 'destructive',
        onPress: async () => {
          await removeGroupMember(activeConversation._id, currentUser._id);
          closeGroupInfoDrawer();
        },
      },
    ]);
  };

  return (
    <Modal visible={isGroupInfoDrawerOpen} animationType="slide" onRequestClose={closeGroupInfoDrawer}>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { backgroundColor: colors.pinkRose }]}>
          <Text style={styles.headerTitle}>Conversation info</Text>
          <TouchableOpacity onPress={closeGroupInfoDrawer} style={{ padding: 6 }}>
            <X size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <ScrollView>
          {/* Hero */}
          <View style={[styles.hero, { backgroundColor: colors.surfaceMuted, borderBottomColor: colors.borderSubtle }]}>
            <View style={{ position: 'relative', marginBottom: 12 }}>
              <Avatar uri={activeConversation.avatar} name={activeConversation.name || 'GP'} size={92} />
              <TouchableOpacity
                onPress={handlePickAvatar}
                disabled={isUploadingAvatar}
                style={[styles.camBadge, { backgroundColor: colors.pinkDark }]}
              >
                {isUploadingAvatar ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Camera size={15} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>

            {isEditingName ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%', paddingHorizontal: 16 }}>
                <TextInput
                  value={editedName}
                  onChangeText={setEditedName}
                  maxLength={60}
                  style={[styles.editInput, { flex: 1, backgroundColor: colors.surface, borderColor: colors.pinkDark, color: colors.textPrimary }]}
                />
                <TouchableOpacity onPress={saveName} disabled={isSaving} style={[styles.smallBtn, { backgroundColor: colors.pinkDark }]}>
                  <Check size={16} color="#FFFFFF" />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setIsEditingName(false)} style={[styles.smallBtn, { borderWidth: 1, borderColor: colors.borderCard }]}>
                  <X size={16} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => {
                  setEditedName(activeConversation.name || '');
                  setIsEditingName(true);
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
              >
                <Text style={[styles.groupName, { color: colors.textPrimary }]}>
                  {activeConversation.name || 'Group Conversation'}
                </Text>
                <Pencil size={15} color={colors.textSecondary} />
              </TouchableOpacity>
            )}

            <Text style={{ fontSize: 13, color: colors.textSecondary, marginTop: 4, fontFamily: FONTS.handwriting }}>
              Group • <Text style={{ color: colors.pinkDark, fontWeight: '700' }}>{participants.length} members</Text>
            </Text>

            <View style={{ flexDirection: 'row', gap: 24, marginTop: 18 }}>
              <TouchableOpacity onPress={() => setIsAddOpen(true)} style={{ alignItems: 'center', gap: 6 }}>
                <View style={[styles.actionCircle, { backgroundColor: colors.pinkLight, borderColor: colors.borderCard }]}>
                  <UserPlus size={18} color={colors.pinkDark} />
                </View>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                  Add
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setIsSearchActive((p) => !p);
                  if (isSearchActive) setSearchQuery('');
                }}
                style={{ alignItems: 'center', gap: 6 }}
              >
                <View
                  style={[
                    styles.actionCircle,
                    {
                      backgroundColor: isSearchActive ? colors.pinkDark : colors.pinkLight,
                      borderColor: isSearchActive ? colors.pinkDark : colors.borderCard,
                    },
                  ]}
                >
                  <Search size={18} color={isSearchActive ? '#FFFFFF' : colors.pinkDark} />
                </View>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                  Search
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Description */}
          <View style={[styles.section, { borderBottomColor: colors.borderSubtle }]}>
            {isEditingDesc ? (
              <View style={{ gap: 8 }}>
                <TextInput
                  value={editedDesc}
                  onChangeText={setEditedDesc}
                  multiline
                  rows={3}
                  maxLength={500}
                  placeholder="Add description..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.editInput, { backgroundColor: colors.surface, borderColor: colors.pinkDark, color: colors.textPrimary, minHeight: 70 }]}
                />
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
                  <TouchableOpacity onPress={() => setIsEditingDesc(false)} style={{ padding: 8 }}>
                    <Text style={{ color: colors.textSecondary, fontFamily: FONTS.handwriting }}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={saveDesc} style={[styles.saveDescBtn, { backgroundColor: colors.pinkDark }]}>
                    <Text style={{ color: '#FFFFFF', fontWeight: '700', fontFamily: FONTS.handwriting }}>Save</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => {
                  setEditedDesc(activeConversation.description || '');
                  setIsEditingDesc(true);
                }}
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.pinkDark, textTransform: 'uppercase', marginBottom: 4 }}>
                    Group Description
                  </Text>
                  <Text style={{ fontSize: 14, color: activeConversation.description ? colors.textPrimary : colors.pinkDark, fontFamily: FONTS.handwriting }}>
                    {activeConversation.description || 'Add group description'}
                  </Text>
                </View>
                <Pencil size={15} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          {isSearchActive && (
            <View style={{ padding: 12, backgroundColor: colors.surfaceMuted }}>
              <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
                <Search size={15} color={colors.textMuted} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search people in this group..."
                  placeholderTextColor={colors.textMuted}
                  style={{ flex: 1, fontSize: 13, color: colors.textPrimary, fontFamily: FONTS.handwriting }}
                />
              </View>
            </View>
          )}

          {/* Members */}
          <View style={styles.section}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.pinkDark, textTransform: 'uppercase', marginBottom: 10 }}>
              {participants.length} {participants.length === 1 ? 'Member' : 'Members'}
            </Text>

            {isCurrentUserAdmin && (
              <View style={[styles.adminBanner, { backgroundColor: colors.pinkLight, borderColor: colors.borderCard }]}>
                <ShieldCheck size={16} color={colors.pinkDark} />
                <Text style={{ flex: 1, fontSize: 12, color: colors.berryInk, fontFamily: FONTS.handwriting }}>
                  You have Admin Authority to add and remove members.
                </Text>
              </View>
            )}

            <View style={{ gap: 8 }}>
              {filteredParticipants.map((member) => {
                const memberId = String(member._id);
                const isMemberAdmin = adminIds.includes(memberId);
                const isSelf = currentUserId === memberId;
                const isCreator = Boolean(creatorId && creatorId === memberId);
                const presence = getParticipantPresence(member._id, member.status);

                return (
                  <View
                    key={member._id}
                    style={[styles.memberCard, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}
                  >
                    <Avatar uri={member.avatar} name={member.fullName} size={40} status={presence.status} showStatus />
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                          {member.fullName}
                        </Text>
                        {isSelf && (
                          <Text style={[styles.roleBadge, { backgroundColor: colors.pinkLight, color: colors.pinkDark }]}>
                            You
                          </Text>
                        )}
                        {isCreator ? (
                          <View style={[styles.roleBadge, { backgroundColor: '#FEF3C7', flexDirection: 'row', alignItems: 'center', gap: 3 }]}>
                            <Crown size={10} color="#D97706" />
                            <Text style={{ fontSize: 10, fontWeight: '700', color: '#92400E' }}>Creator</Text>
                          </View>
                        ) : isMemberAdmin ? (
                          <Text style={[styles.roleBadge, { backgroundColor: colors.pinkLight, color: colors.pinkDark }]}>
                            Admin
                          </Text>
                        ) : null}
                      </View>
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>@{member.username}</Text>
                    </View>

                    {!isSelf && (
                      <TouchableOpacity
                        onPress={() => {
                          startDirectChat(member._id);
                          closeGroupInfoDrawer();
                        }}
                        style={{ padding: 6 }}
                      >
                        <MessageSquare size={17} color={colors.textSecondary} />
                      </TouchableOpacity>
                    )}

                    {isCurrentUserAdmin && !isSelf && !isCreator && (
                      <TouchableOpacity
                        onPress={() => confirmRemove(member._id, member.fullName)}
                        style={{ padding: 6 }}
                      >
                        <UserMinus size={17} color={colors.danger} />
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}
            </View>
          </View>

          <View style={{ padding: 16 }}>
            <TouchableOpacity onPress={confirmExit} style={styles.exitBtn}>
              <LogOut size={16} color="#BE123C" />
              <Text style={{ color: '#BE123C', fontWeight: '700', fontFamily: FONTS.handwriting }}>
                Exit Group
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <AddMembersModal
          isOpen={isAddOpen}
          onClose={() => setIsAddOpen(false)}
          currentParticipantIds={participants.map((p) => p._id)}
          groupName={activeConversation.name}
          onAddMembers={async (ids) => {
            const ok = await addGroupMembers(activeConversation._id, ids);
            if (!ok) throw new Error('Failed to add members');
          }}
        />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { height: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700', fontFamily: FONTS.handwriting },
  hero: { padding: 22, alignItems: 'center', borderBottomWidth: 1 },
  camBadge: { position: 'absolute', bottom: 0, right: 0, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  groupName: { fontSize: 20, fontWeight: '700', fontFamily: FONTS.handwriting },
  editInput: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14, fontFamily: FONTS.handwriting },
  smallBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  actionCircle: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  section: { padding: 16, borderBottomWidth: 1 },
  saveDescBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8 },
  adminBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, borderWidth: 1, marginBottom: 12 },
  memberCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 14, borderWidth: 1 },
  roleBadge: { fontSize: 10, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  exitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 13, borderRadius: 14, backgroundColor: '#FFF1F2', borderWidth: 1, borderColor: '#FECDD3' },
});
