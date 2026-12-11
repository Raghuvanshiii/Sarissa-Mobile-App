import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { X, Search, User as UserIcon, Phone, Mail, Building, Send, Check, Users } from 'lucide-react-native';
import { useChatStore } from '../../store/useChatStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { User } from '../../types';
import { Avatar } from '../common/Avatar';

export interface ContactData {
  _type: 'contact';
  name: string;
  phone?: string;
  email?: string;
  organization?: string;
  avatar?: string;
  userId?: string;
}

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendContact: (contact: ContactData) => void;
}

export const ContactModal: React.FC<ContactModalProps> = ({
  isOpen,
  onClose,
  onSendContact,
}) => {
  const { user: currentUser } = useAuthStore();
  const { conversations } = useChatStore();
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const [mode, setMode] = useState<'users' | 'manual'>('users');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualEmail, setManualEmail] = useState('');
  const [manualOrg, setManualOrg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedUser(null);
      setSearchQuery('');
      setManualName('');
      setManualPhone('');
      setManualEmail('');
      setManualOrg('');
    }
  }, [isOpen]);

  const availableUsers = useMemo(() => {
    const map = new Map<string, User>();
    conversations.forEach((c) => {
      c.participants?.forEach((p) => {
        if (typeof p === 'object' && p._id && p._id !== currentUser?._id) {
          map.set(p._id, p);
        }
      });
    });
    return Array.from(map.values());
  }, [conversations, currentUser?._id]);

  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return availableUsers;
    const q = searchQuery.toLowerCase();
    return availableUsers.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
    );
  }, [availableUsers, searchQuery]);

  const isSendDisabled = mode === 'users' ? !selectedUser : !manualName.trim();

  const handleSend = () => {
    if (mode === 'users') {
      if (!selectedUser) return;
      onSendContact({
        _type: 'contact',
        name: selectedUser.fullName || selectedUser.username,
        email: selectedUser.email,
        avatar: selectedUser.avatar,
        userId: selectedUser._id,
      });
    } else {
      if (!manualName.trim()) return;
      onSendContact({
        _type: 'contact',
        name: manualName.trim(),
        phone: manualPhone.trim() || undefined,
        email: manualEmail.trim() || undefined,
        organization: manualOrg.trim() || undefined,
      });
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
          <View
            style={[
              styles.header,
              { backgroundColor: colors.pinkLight, borderBottomColor: colors.borderCard },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.iconBox, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
                <UserIcon size={18} color={colors.pinkDark} />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.textPrimary }]}>Share Contact</Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                  Send contact details into the chat
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={[styles.tabRow, { backgroundColor: colors.surfaceMuted, borderBottomColor: colors.borderCard }]}>
            <TouchableOpacity
              onPress={() => setMode('users')}
              style={[styles.tabBtn, mode === 'users' && { backgroundColor: colors.pinkDark }]}
            >
              <Users size={14} color={mode === 'users' ? '#FFFFFF' : colors.textSecondary} />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  fontFamily: FONTS.handwriting,
                  color: mode === 'users' ? '#FFFFFF' : colors.textSecondary,
                }}
              >
                Chat Contacts
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setMode('manual')}
              style={[styles.tabBtn, mode === 'manual' && { backgroundColor: colors.pinkDark }]}
            >
              <Phone size={14} color={mode === 'manual' ? '#FFFFFF' : colors.textSecondary} />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  fontFamily: FONTS.handwriting,
                  color: mode === 'manual' ? '#FFFFFF' : colors.textSecondary,
                }}
              >
                Custom Contact
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 370 }} contentContainerStyle={{ padding: 14, gap: 10 }}>
            {mode === 'users' ? (
              <>
                <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
                  <Search size={15} color={colors.textSecondary} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Search contacts..."
                    placeholderTextColor={colors.textMuted}
                    style={{ flex: 1, fontSize: 13, color: colors.textPrimary, fontFamily: FONTS.handwriting }}
                  />
                </View>

                {filteredUsers.length === 0 ? (
                  <Text style={{ textAlign: 'center', paddingVertical: 28, fontSize: 13, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                    No contacts found. Use &quot;Custom Contact&quot; to enter details.
                  </Text>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelected = selectedUser?._id === u._id;
                    return (
                      <TouchableOpacity
                        key={u._id}
                        onPress={() => setSelectedUser(isSelected ? null : u)}
                        style={[
                          styles.userRow,
                          {
                            backgroundColor: isSelected ? colors.pinkLight : colors.surface,
                            borderColor: isSelected ? colors.pinkDark : colors.borderSubtle,
                          },
                        ]}
                      >
                        <Avatar uri={u.avatar} name={u.fullName} size={38} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                            {u.fullName}
                          </Text>
                          <Text numberOfLines={1} style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                            @{u.username} • {u.email}
                          </Text>
                        </View>
                        {isSelected && (
                          <View style={[styles.checkBox, { backgroundColor: colors.pinkDark }]}>
                            <Check size={12} color="#FFFFFF" strokeWidth={3} />
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })
                )}
              </>
            ) : (
              <View style={{ gap: 10 }}>
                <TextInput
                  value={manualName}
                  onChangeText={setManualName}
                  placeholder="Full Name *"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.borderCard, color: colors.textPrimary }]}
                />
                <View style={[styles.iconInput, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
                  <Phone size={15} color={colors.textSecondary} />
                  <TextInput
                    value={manualPhone}
                    onChangeText={setManualPhone}
                    placeholder="Phone Number"
                    keyboardType="phone-pad"
                    placeholderTextColor={colors.textMuted}
                    style={{ flex: 1, fontSize: 13, color: colors.textPrimary, fontFamily: FONTS.handwriting }}
                  />
                </View>
                <View style={[styles.iconInput, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
                  <Mail size={15} color={colors.textSecondary} />
                  <TextInput
                    value={manualEmail}
                    onChangeText={setManualEmail}
                    placeholder="Email Address"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholderTextColor={colors.textMuted}
                    style={{ flex: 1, fontSize: 13, color: colors.textPrimary, fontFamily: FONTS.handwriting }}
                  />
                </View>
                <View style={[styles.iconInput, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
                  <Building size={15} color={colors.textSecondary} />
                  <TextInput
                    value={manualOrg}
                    onChangeText={setManualOrg}
                    placeholder="Company / Organization"
                    placeholderTextColor={colors.textMuted}
                    style={{ flex: 1, fontSize: 13, color: colors.textPrimary, fontFamily: FONTS.handwriting }}
                  />
                </View>
              </View>
            )}
          </ScrollView>

          <View
            style={[
              styles.footer,
              { backgroundColor: colors.pinkLight, borderTopColor: colors.borderCard },
            ]}
          >
            <TouchableOpacity onPress={onClose} style={[styles.cancelBtn, { borderColor: colors.borderCard }]}>
              <Text style={{ color: colors.textSecondary, fontWeight: '700', fontFamily: FONTS.handwriting }}>
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSend}
              disabled={isSendDisabled}
              style={[styles.submitBtn, { backgroundColor: colors.pinkDark, opacity: isSendDisabled ? 0.5 : 1 }]}
            >
              <Send size={14} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontFamily: FONTS.handwriting }}>
                Send Contact
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 16 },
  card: { borderRadius: 22, borderWidth: 1, overflow: 'hidden' },
  header: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconBox: { width: 36, height: 36, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700', fontFamily: FONTS.handwriting },
  tabRow: { flexDirection: 'row', gap: 8, padding: 8, borderBottomWidth: 1 },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 7 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 14, borderWidth: 1 },
  checkBox: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14, fontFamily: FONTS.handwriting },
  iconInput: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  footer: { paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  submitBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 6 },
});
