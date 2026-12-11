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
import { X, Search, UserPlus, MessageSquare, Users, Sparkles } from 'lucide-react-native';
import { useChatStore } from '../../store/useChatStore';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { Avatar } from '../common/Avatar';

export const NewChatModal: React.FC = () => {
  const {
    isNewChatModalOpen,
    closeNewChatModal,
    openCreateGroupModal,
    searchResults,
    isSearching,
    searchUsers,
    startDirectChat,
  } = useChatStore();

  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const [searchTerm, setSearchTerm] = useState('');
  const [startingId, setStartingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isNewChatModalOpen) return;
    const t = setTimeout(() => {
      searchUsers(searchTerm.trim());
    }, 250);
    return () => clearTimeout(t);
  }, [searchTerm, isNewChatModalOpen, searchUsers]);

  const handleStart = async (recipientId: string) => {
    setStartingId(recipientId);
    try {
      await startDirectChat(recipientId);
    } finally {
      setStartingId(null);
    }
  };

  return (
    <Modal visible={isNewChatModalOpen} animationType="slide" onRequestClose={closeNewChatModal}>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View
          style={[
            styles.header,
            { backgroundColor: colors.surface, borderBottomColor: colors.borderSubtle },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={[styles.iconBox, { backgroundColor: colors.pinkLight, borderColor: colors.borderCard }]}>
              <UserPlus size={19} color={colors.pinkDark} />
            </View>
            <View>
              <Text style={[styles.title, { color: colors.textPrimary }]}>New Conversation</Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                Search directory by name, @username, or email
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={closeNewChatModal} style={{ padding: 6 }}>
            <X size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={[styles.searchBarWrap, { backgroundColor: colors.surfaceMuted, borderBottomColor: colors.borderSubtle }]}>
          <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
            <Search size={16} color={colors.textMuted} />
            <TextInput
              value={searchTerm}
              onChangeText={setSearchTerm}
              placeholder="Search by name, @username, or email..."
              placeholderTextColor={colors.textMuted}
              style={{ flex: 1, fontSize: 14, color: colors.textPrimary, fontFamily: FONTS.handwriting }}
            />
            {!!searchTerm && (
              <TouchableOpacity onPress={() => setSearchTerm('')}>
                <X size={15} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={{ padding: 12, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle }}>
          <TouchableOpacity
            onPress={() => {
              closeNewChatModal();
              openCreateGroupModal();
            }}
            style={[
              styles.groupBtn,
              { backgroundColor: colors.pinkBaby, borderColor: colors.borderCard },
            ]}
          >
            <View style={[styles.groupIcon, { backgroundColor: colors.pinkLight }]}>
              <Users size={18} color={colors.pinkDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                Create New Group
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                Collaborate with multiple members, share files and polls
              </Text>
            </View>
            <Sparkles size={16} color={colors.pinkDark} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 12, gap: 8 }}>
          {isSearching ? (
            <View style={{ paddingVertical: 40, alignItems: 'center', gap: 8 }}>
              <ActivityIndicator size="small" color={colors.pinkDark} />
              <Text style={{ fontSize: 13, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                Searching directory...
              </Text>
            </View>
          ) : searchResults.length === 0 ? (
            <View style={{ paddingVertical: 40, alignItems: 'center', gap: 8 }}>
              <Users size={28} color={colors.pinkDark} />
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                {searchTerm ? 'No users found' : 'No recommendations available'}
              </Text>
            </View>
          ) : (
            searchResults.map((u) => {
              const busy = startingId === u._id;
              return (
                <View
                  key={u._id}
                  style={[
                    styles.userCard,
                    { backgroundColor: colors.surface, borderColor: colors.borderCard },
                  ]}
                >
                  <Avatar uri={u.avatar} name={u.fullName} size={40} status={u.status} showStatus />
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                      {u.fullName}
                    </Text>
                    <Text numberOfLines={1} style={{ fontSize: 12, color: colors.pinkDark }}>
                      @{u.username}
                    </Text>
                    <Text numberOfLines={1} style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                      {u.bio || u.email}
                    </Text>
                  </View>
                  <TouchableOpacity
                    disabled={busy}
                    onPress={() => handleStart(u._id)}
                    style={[styles.msgBtn, { backgroundColor: colors.pinkDark }]}
                  >
                    {busy ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <MessageSquare size={14} color="#FFFFFF" />
                        <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700', fontFamily: FONTS.handwriting }}>
                          Message
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderBottomWidth: 1 },
  iconBox: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '700', fontFamily: FONTS.handwriting },
  searchBarWrap: { padding: 12, borderBottomWidth: 1 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8 },
  groupBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1 },
  groupIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  userCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, borderWidth: 1 },
  msgBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
});
