import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
  Alert,
  ActivityIndicator,
  Switch,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  ArrowLeft,
  LogOut,
  Camera,
  Eye,
  Image as ImageIcon,
  Sparkles,
  Trash2,
  Moon,
  Sun,
} from 'lucide-react-native';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { Avatar } from '../common/Avatar';
import { apiService } from '../../services/api';
import { CameraModal } from '../chat/CameraModal';
import { MediaLightboxModal } from '../chat/MediaLightboxModal';
import { getMediaUrl } from '../../utils/media';
import { UserStatus } from '../../types';

const PRESET_AVATARS = [
  'https://api.dicebear.com/9.x/adventurer-neutral/png?seed=Sarissa1&backgroundColor=ffdfbf,ffd5dc',
  'https://api.dicebear.com/9.x/adventurer-neutral/png?seed=Sakura2&backgroundColor=ffd5dc,c0aede',
  'https://api.dicebear.com/9.x/adventurer-neutral/png?seed=Blossom3&backgroundColor=b6e3f4,ffd5dc',
  'https://api.dicebear.com/9.x/adventurer-neutral/png?seed=Plum4&backgroundColor=c0aede,d1d4f9',
  'https://api.dicebear.com/9.x/adventurer-neutral/png?seed=Honey5&backgroundColor=ffdfbf,d1d4f9',
  'https://api.dicebear.com/9.x/adventurer-neutral/png?seed=Berry6&backgroundColor=ffd5dc,b6e3f4',
];

export const ProfileModal: React.FC = () => {
  const {
    user,
    isProfileModalOpen,
    closeProfileModal,
    updateProfile,
    changePassword,
    deleteAccount,
    logout,
    setStatus,
    isLoading,
    error,
    clearError,
  } = useAuthStore();
  const { theme, toggleTheme } = useAppStore();
  const colors = getThemeColors(theme);

  const [activeTab, setActiveTab] = useState<'general' | 'security'>('general');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);
  const [showPresetGallery, setShowPresetGallery] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [showAvatarLightbox, setShowAvatarLightbox] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const [showDeletePrompt, setShowDeletePrompt] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');

  useEffect(() => {
    if (isProfileModalOpen && user) {
      setFullName(user.fullName || '');
      setUsername(user.username || '');
      setBio(user.bio || '');
      setAvatarUrl(user.avatar || '');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setFeedback(null);
      setShowPhotoOptions(false);
      setShowPresetGallery(false);
      setShowDeletePrompt(false);
      setDeletePassword('');
      clearError();
    }
  }, [isProfileModalOpen, user, clearError]);

  if (!isProfileModalOpen || !user) return null;

  const uploadAndSetAvatar = async (file: { uri: string; name: string; type: string }) => {
    setIsUploadingAvatar(true);
    try {
      const res = await apiService.uploadSingle(file);
      if (res.success && res.attachment?.url) {
        setAvatarUrl(res.attachment.url);
        await updateProfile({ avatar: res.attachment.url });
        setFeedback({ type: 'success', text: 'Profile photo updated!' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to upload photo' });
    } finally {
      setIsUploadingAvatar(false);
      setShowPhotoOptions(false);
    }
  };

  const handlePickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Photo library permission is required.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      await uploadAndSetAvatar({
        uri: asset.uri,
        name: asset.fileName || `avatar_${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
    }
  };

  const handleSaveProfile = async () => {
    setFeedback(null);
    const ok = await updateProfile({
      fullName: fullName.trim(),
      username: username.trim(),
      bio: bio.trim(),
      avatar: avatarUrl,
    });
    if (ok) {
      setFeedback({ type: 'success', text: 'Profile saved successfully!' });
    }
  };

  const handleSavePassword = async () => {
    setFeedback(null);
    if (!currentPassword || !newPassword) {
      setFeedback({ type: 'error', text: 'Please fill in all password fields.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setFeedback({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    const ok = await changePassword({
      currentPassword,
      newPassword,
      confirmNewPassword,
    });
    if (ok) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setFeedback({ type: 'success', text: 'Password updated successfully!' });
    }
  };

  const handleDeleteAccount = async () => {
    const res = await deleteAccount(deletePassword || undefined);
    if (res.success) {
      closeProfileModal();
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  const statuses: { id: UserStatus; label: string; color: string }[] = [
    { id: 'online', label: 'Online', color: colors.online },
    { id: 'away', label: 'Away', color: colors.away },
    { id: 'offline', label: 'Offline', color: colors.offline },
  ];

  return (
    <Modal visible={isProfileModalOpen} animationType="slide" onRequestClose={closeProfileModal}>
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View
          style={[
            styles.header,
            { backgroundColor: colors.surfaceHeader, borderBottomColor: colors.borderSubtle },
          ]}
        >
          <TouchableOpacity onPress={closeProfileModal} style={styles.backBtn}>
            <ArrowLeft size={22} color={colors.berryInk} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.berryInk }]}>Profile & Settings</Text>
          <TouchableOpacity
            onPress={() => {
              closeProfileModal();
              logout();
            }}
            style={styles.logoutChip}
          >
            <LogOut size={18} color={colors.danger} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollBody} keyboardShouldPersistTaps="handled">
          {/* Avatar Hero */}
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={styles.avatarRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setShowPhotoOptions((v) => !v)}
                style={styles.avatarWrap}
              >
                <Avatar
                  uri={avatarUrl}
                  name={user.fullName}
                  size={84}
                  status={user.status}
                  showStatus
                  ringColor={colors.pinkRose}
                  ringWidth={3}
                />
                <View style={[styles.camBadge, { backgroundColor: colors.pinkDark }]}>
                  {isUploadingAvatar ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Camera size={14} color="#FFFFFF" />
                  )}
                </View>
              </TouchableOpacity>

              <View style={styles.identityBox}>
                <Text style={[styles.userName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {user.fullName}
                </Text>
                <Text style={[styles.userHandle, { color: colors.pinkDark }]} numberOfLines={1}>
                  @{user.username}
                </Text>
                <Text style={[styles.userEmail, { color: colors.textMuted }]} numberOfLines={1}>
                  {user.email}
                </Text>
              </View>
            </View>

            {/* Photo action menu */}
            {showPhotoOptions && (
              <View style={[styles.photoMenu, { borderTopColor: colors.borderSubtle }]}>
                {Boolean(avatarUrl) && (
                  <TouchableOpacity
                    onPress={() => {
                      setShowPhotoOptions(false);
                      setShowAvatarLightbox(true);
                    }}
                    style={styles.photoMenuItem}
                  >
                    <Eye size={16} color={colors.pinkDark} />
                    <Text style={[styles.photoMenuText, { color: colors.textPrimary }]}>View Photo</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => {
                    setShowPhotoOptions(false);
                    setShowCamera(true);
                  }}
                  style={styles.photoMenuItem}
                >
                  <Camera size={16} color={colors.pinkDark} />
                  <Text style={[styles.photoMenuText, { color: colors.textPrimary }]}>Take Photo</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handlePickPhoto} style={styles.photoMenuItem}>
                  <ImageIcon size={16} color={colors.pinkDark} />
                  <Text style={[styles.photoMenuText, { color: colors.textPrimary }]}>Upload Photo</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setShowPhotoOptions(false);
                    setShowPresetGallery((v) => !v);
                  }}
                  style={styles.photoMenuItem}
                >
                  <Sparkles size={16} color={colors.pinkDark} />
                  <Text style={[styles.photoMenuText, { color: colors.textPrimary }]}>Avatar Gallery</Text>
                </TouchableOpacity>
                {Boolean(avatarUrl) && (
                  <TouchableOpacity
                    onPress={async () => {
                      setAvatarUrl('');
                      await updateProfile({ avatar: '' });
                      setShowPhotoOptions(false);
                    }}
                    style={styles.photoMenuItem}
                  >
                    <Trash2 size={16} color={colors.danger} />
                    <Text style={[styles.photoMenuText, { color: colors.danger }]}>Remove Photo</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {showPresetGallery && (
              <View style={styles.presetGrid}>
                {PRESET_AVATARS.map((url) => (
                  <TouchableOpacity
                    key={url}
                    onPress={async () => {
                      setAvatarUrl(url);
                      await updateProfile({ avatar: url });
                      setShowPresetGallery(false);
                    }}
                  >
                    <Avatar uri={url} name={user.fullName} size={48} ringColor={colors.pinkRose} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Status Switcher */}
            <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 14 }]}>
              Availability Status
            </Text>
            <View style={styles.statusRow}>
              {statuses.map((st) => {
                const selected = user.status === st.id;
                return (
                  <TouchableOpacity
                    key={st.id}
                    onPress={() => setStatus(st.id)}
                    style={[
                      styles.statusChip,
                      {
                        backgroundColor: selected ? colors.pinkLight : colors.surfaceMuted,
                        borderColor: selected ? colors.pinkDark : colors.borderSubtle,
                      },
                    ]}
                  >
                    <View style={[styles.statusDot, { backgroundColor: st.color }]} />
                    <Text
                      style={[
                        styles.statusText,
                        { color: selected ? colors.pinkDark : colors.textPrimary },
                      ]}
                    >
                      {st.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Appearance Theme Toggle */}
          <View style={[styles.card, styles.themeRow, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
            <View style={styles.themeLeft}>
              {theme === 'dark' ? (
                <Moon size={22} color={colors.pinkDark} />
              ) : (
                <Sun size={22} color={colors.pinkDark} />
              )}
              <View>
                <Text style={[styles.themeTitle, { color: colors.textPrimary }]}>
                  {theme === 'dark' ? 'Deep Berry Dark Mode' : 'Soft Blush Light Mode'}
                </Text>
                <Text style={[styles.themeSub, { color: colors.textMuted }]}>
                  Switch app appearance theme
                </Text>
              </View>
            </View>
            <Switch
              value={theme === 'dark'}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.pinkLight, true: colors.pinkDark }}
              thumbColor="#FFFFFF"
            />
          </View>

          {/* Tabs */}
          <View style={[styles.tabBar, { backgroundColor: colors.surfaceMuted, borderColor: colors.borderSubtle }]}>
            <TouchableOpacity
              onPress={() => setActiveTab('general')}
              style={[
                styles.tabBtn,
                activeTab === 'general' && { backgroundColor: colors.pinkDark },
              ]}
            >
              <Text
                style={[
                  styles.tabLabel,
                  { color: activeTab === 'general' ? '#FFFFFF' : colors.textSecondary },
                ]}
              >
                General Profile
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setActiveTab('security')}
              style={[
                styles.tabBtn,
                activeTab === 'security' && { backgroundColor: colors.pinkDark },
              ]}
            >
              <Text
                style={[
                  styles.tabLabel,
                  { color: activeTab === 'security' ? '#FFFFFF' : colors.textSecondary },
                ]}
              >
                Security
              </Text>
            </TouchableOpacity>
          </View>

          {(feedback || error) && (
            <View
              style={[
                styles.alertBox,
                {
                  backgroundColor: feedback?.type === 'success' ? '#ECFDF5' : colors.dangerBg,
                  borderColor: feedback?.type === 'success' ? '#A7F3D0' : colors.dangerBorder,
                },
              ]}
            >
              <Text
                style={{
                  color: feedback?.type === 'success' ? '#047857' : colors.danger,
                  fontFamily: FONTS.handwriting,
                  fontSize: 14,
                }}
              >
                {feedback?.text || error}
              </Text>
            </View>
          )}

          {activeTab === 'general' ? (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Full Name</Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                style={[styles.input, { backgroundColor: colors.surfaceMuted, borderColor: colors.borderSubtle, color: colors.textPrimary }]}
                placeholder="Your full name"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Username</Text>
              <TextInput
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                style={[styles.input, { backgroundColor: colors.surfaceMuted, borderColor: colors.borderSubtle, color: colors.textPrimary }]}
                placeholder="username"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>About / Bio</Text>
              <TextInput
                value={bio}
                onChangeText={setBio}
                multiline
                numberOfLines={3}
                style={[
                  styles.input,
                  { minHeight: 82, textAlignVertical: 'top', backgroundColor: colors.surfaceMuted, borderColor: colors.borderSubtle, color: colors.textPrimary },
                ]}
                placeholder="Write a short bio..."
                placeholderTextColor={colors.textMuted}
              />

              <TouchableOpacity
                onPress={handleSaveProfile}
                disabled={isLoading}
                style={[styles.primaryBtn, { backgroundColor: colors.pinkDark }]}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderSubtle }]}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Current Password</Text>
              <TextInput
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry
                style={[styles.input, { backgroundColor: colors.surfaceMuted, borderColor: colors.borderSubtle, color: colors.textPrimary }]}
                placeholder="Current password"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>New Password</Text>
              <TextInput
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
                style={[styles.input, { backgroundColor: colors.surfaceMuted, borderColor: colors.borderSubtle, color: colors.textPrimary }]}
                placeholder="New password"
                placeholderTextColor={colors.textMuted}
              />

              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Confirm New Password</Text>
              <TextInput
                value={confirmNewPassword}
                onChangeText={setConfirmNewPassword}
                secureTextEntry
                style={[styles.input, { backgroundColor: colors.surfaceMuted, borderColor: colors.borderSubtle, color: colors.textPrimary }]}
                placeholder="Confirm new password"
                placeholderTextColor={colors.textMuted}
              />

              <TouchableOpacity
                onPress={handleSavePassword}
                disabled={isLoading}
                style={[styles.primaryBtn, { backgroundColor: colors.pinkDark }]}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>Update Password</Text>
                )}
              </TouchableOpacity>

              <View style={[styles.dangerZone, { borderTopColor: colors.borderSubtle }]}>
                <Text style={[styles.dangerTitle, { color: colors.danger }]}>Danger Zone</Text>
                {showDeletePrompt ? (
                  <View style={{ gap: 10 }}>
                    <TextInput
                      value={deletePassword}
                      onChangeText={setDeletePassword}
                      secureTextEntry
                      placeholder="Confirm password to delete account"
                      placeholderTextColor={colors.textMuted}
                      style={[
                        styles.input,
                        { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder, color: colors.textPrimary },
                      ]}
                    />
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TouchableOpacity
                        onPress={() => setShowDeletePrompt(false)}
                        style={[styles.cancelBtn, { borderColor: colors.borderCard }]}
                      >
                        <Text style={{ color: colors.textPrimary, fontFamily: FONTS.handwriting }}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={handleDeleteAccount}
                        style={[styles.deleteConfirmBtn, { backgroundColor: colors.danger }]}
                      >
                        <Text style={{ color: '#FFFFFF', fontFamily: FONTS.handwriting, fontWeight: '700' }}>
                          Delete Forever
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity
                    onPress={() => setShowDeletePrompt(true)}
                    style={[styles.deleteOutlineBtn, { borderColor: colors.dangerBorder, backgroundColor: colors.dangerBg }]}
                  >
                    <Trash2 size={16} color={colors.danger} />
                    <Text style={{ color: colors.danger, fontFamily: FONTS.handwriting, fontWeight: '700' }}>
                      Delete Account
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* Sign Out Button */}
          <TouchableOpacity
            onPress={() => {
              closeProfileModal();
              logout();
            }}
            style={[styles.signOutBtn, { borderColor: colors.dangerBorder, backgroundColor: colors.surface }]}
          >
            <LogOut size={18} color={colors.danger} />
            <Text style={[styles.signOutText, { color: colors.danger }]}>Sign Out</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <CameraModal
        isOpen={showCamera}
        onClose={() => setShowCamera(false)}
        hideAttachButton
        confirmLabel="Use Photo"
        onCapture={(file) => {
          setShowCamera(false);
          uploadAndSetAvatar(file);
        }}
      />

      {Boolean(avatarUrl) && showAvatarLightbox && (
        <MediaLightboxModal
          media={{
            url: getMediaUrl(avatarUrl),
            title: user.fullName,
            type: 'image',
          }}
          onClose={() => setShowAvatarLightbox(false)}
        />
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 54 : 16,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 21, fontFamily: FONTS.courgette },
  logoutChip: { padding: 6 },
  scrollBody: { padding: 16, gap: 14, paddingBottom: 40 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatarWrap: { position: 'relative' },
  camBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  identityBox: { flex: 1, gap: 2 },
  userName: { fontSize: 20, fontFamily: FONTS.handwriting, fontWeight: '700' },
  userHandle: { fontSize: 14, fontFamily: FONTS.handwriting, fontWeight: '700' },
  userEmail: { fontSize: 13, fontFamily: FONTS.handwriting },
  photoMenu: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  photoMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: 'rgba(240, 157, 175, 0.14)',
  },
  photoMenuText: { fontSize: 13, fontFamily: FONTS.handwriting, fontWeight: '700' },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  sectionLabel: { fontSize: 13, fontFamily: FONTS.handwriting, fontWeight: '700' },
  statusRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  statusChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 13, fontFamily: FONTS.handwriting, fontWeight: '700' },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  themeLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  themeTitle: { fontSize: 15, fontFamily: FONTS.handwriting, fontWeight: '700' },
  themeSub: { fontSize: 12, fontFamily: FONTS.handwriting },
  tabBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 16,
    borderWidth: 1,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  tabLabel: { fontSize: 14, fontFamily: FONTS.handwriting, fontWeight: '700' },
  alertBox: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  fieldLabel: { fontSize: 13, fontFamily: FONTS.handwriting, fontWeight: '700', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: FONTS.handwriting,
  },
  primaryBtn: {
    marginTop: 8,
    paddingVertical: 13,
    borderRadius: 16,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  dangerZone: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  dangerTitle: { fontSize: 14, fontFamily: FONTS.handwriting, fontWeight: '700' },
  deleteOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  deleteConfirmBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 14,
    alignItems: 'center',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  signOutText: {
    fontSize: 16,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
});
