import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Sparkles,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  User as UserIcon,
  AtSign,
  Mail,
  Lock,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckSquare,
  Square,
  Globe,
  Smartphone,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthStore } from '../store/useAuthStore';
import { SarissaLogoMark } from '../components/common/SarissaLogo';
import { HoneycombTopRight, HoneycombBottomLeft } from '../components/common/HoneycombWatermark';
import { FONTS } from '../constants/theme';

type AuthMode = 'login' | 'register' | 'forgot';

const REMEMBER_EMAIL_KEY = 'sarissa_remember_email';

export const AuthScreen: React.FC = () => {
  const { login, register, resetPassword, isLoading, error, clearError } = useAuthStore();

  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [localError, setLocalError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(REMEMBER_EMAIL_KEY)
      .then((saved) => {
        if (saved) setEmail(saved);
      })
      .catch(() => {});
  }, []);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setLocalError(null);
    setSuccessNotice(null);
    clearError();
  };

  const handleSubmit = async () => {
    setLocalError(null);
    setSuccessNotice(null);
    clearError();

    if (mode === 'login') {
      if (!email.trim() || !password) {
        setLocalError('Please enter your email or username and password.');
        return;
      }
      if (rememberMe) {
        AsyncStorage.setItem(REMEMBER_EMAIL_KEY, email.trim()).catch(() => {});
      } else {
        AsyncStorage.removeItem(REMEMBER_EMAIL_KEY).catch(() => {});
      }
      await login({ email: email.trim(), password });
      return;
    }

    if (mode === 'register') {
      if (!fullName.trim() || !username.trim() || !email.trim() || !password) {
        setLocalError('Please fill in all fields.');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('Passwords do not match.');
        return;
      }
      if (password.length < 6) {
        setLocalError('Password must be at least 6 characters.');
        return;
      }
      const res = await register({
        fullName: fullName.trim(),
        username: username.trim().replace(/^@/, '').toLowerCase(),
        email: email.trim().toLowerCase(),
        password,
        confirmPassword,
      });
      if (res.success) {
        const cleanHandle = username.trim().replace(/^@/, '').toLowerCase();
        setMode('login');
        setPassword('');
        setConfirmPassword('');
        setSuccessNotice(`Account created for @${cleanHandle}! Sign in to get started.`);
      } else {
        setLocalError(res.message);
      }
      return;
    }

    if (mode === 'forgot') {
      if (!email.trim() || !password || !confirmPassword) {
        setLocalError('Please enter your email/username and new password.');
        return;
      }
      if (password !== confirmPassword) {
        setLocalError('New passwords do not match.');
        return;
      }
      const res = await resetPassword({
        identifier: email.trim(),
        newPassword: password,
        confirmNewPassword: confirmPassword,
      });
      if (res.success) {
        setMode('login');
        setPassword('');
        setConfirmPassword('');
        setSuccessNotice(res.message || 'Password reset! Please sign in.');
      } else {
        setLocalError(res.message);
      }
    }
  };

  const displayError = localError || error;

  return (
    <ImageBackground
      source={require('../../assets/images/sarissa-background.jpg')}
      style={styles.bg}
      resizeMode="cover"
    >
      <View style={styles.sakuraWash}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Brand Header Bar */}
            <View style={styles.topBar}>
              <View style={styles.brandRow}>
                <SarissaLogoMark size={36} />
                <View>
                  <Text style={styles.brandName}>Sarissa</Text>
                  <Text style={styles.brandTag}>SECURE MESSENGER</Text>
                </View>
              </View>
              <View style={styles.sakuraBadge}>
                <Sparkles size={12} color="#A21CAF" />
                <Text style={styles.sakuraBadgeText}>End-to-End</Text>
              </View>
            </View>

            {/* Hero Cat Mascot Banner */}
            <View style={styles.heroCard}>
              <Image
                source={require('../../assets/images/sarissa-hero-cat.jpg')}
                style={styles.heroImage}
                resizeMode="cover"
              />
              <LinearGradient
                colors={['rgba(255,255,255,0)', 'rgba(116,30,52,0.82)']}
                style={styles.heroOverlay}
              >
                <Text style={styles.heroTitle}>
                  {mode === 'login'
                    ? 'Welcome back to Sarissa'
                    : mode === 'register'
                    ? 'Join the Sarissa Circle'
                    : 'Recover Your Account'}
                </Text>
                <Text style={styles.heroSub}>
                  Real-time chats, stories, polls & crystal calls.
                </Text>
              </LinearGradient>
            </View>

            {/* Main Glassmorphic Form Card */}
            <View style={styles.glassCard}>
              <HoneycombTopRight />
              <HoneycombBottomLeft />

              {/* Mode Switcher */}
              {mode !== 'forgot' && (
                <View style={styles.modePills}>
                  <TouchableOpacity
                    onPress={() => switchMode('login')}
                    style={[styles.modePill, mode === 'login' && styles.modePillActive]}
                  >
                    <Text
                      style={[
                        styles.modePillText,
                        mode === 'login' && styles.modePillTextActive,
                      ]}
                    >
                      Sign In
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => switchMode('register')}
                    style={[styles.modePill, mode === 'register' && styles.modePillActive]}
                  >
                    <Text
                      style={[
                        styles.modePillText,
                        mode === 'register' && styles.modePillTextActive,
                      ]}
                    >
                      Create Account
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {mode === 'forgot' && (
                <TouchableOpacity
                  onPress={() => switchMode('login')}
                  style={styles.backToLogin}
                >
                  <ArrowLeft size={16} color="#A21CAF" />
                  <Text style={styles.backToLoginText}>Back to Sign In</Text>
                </TouchableOpacity>
              )}

              {Boolean(successNotice) && (
                <View style={styles.successBox}>
                  <CheckCircle2 size={18} color="#047857" />
                  <Text style={styles.successText}>{successNotice}</Text>
                </View>
              )}

              {Boolean(displayError) && (
                <View style={styles.errorBox}>
                  <AlertCircle size={18} color="#E11D48" />
                  <Text style={styles.errorText}>{displayError}</Text>
                </View>
              )}

              {mode === 'register' && (
                <>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Full Name</Text>
                    <View style={styles.inputWrap}>
                      <UserIcon size={18} color="#C24A68" />
                      <TextInput
                        value={fullName}
                        onChangeText={setFullName}
                        placeholder="e.g. Sakura Haruno"
                        placeholderTextColor="#B08998"
                        style={styles.input}
                      />
                    </View>
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={styles.label}>Username</Text>
                    <View style={styles.inputWrap}>
                      <AtSign size={18} color="#C24A68" />
                      <TextInput
                        value={username}
                        onChangeText={setUsername}
                        autoCapitalize="none"
                        placeholder="sakura_chat"
                        placeholderTextColor="#B08998"
                        style={styles.input}
                      />
                    </View>
                  </View>
                </>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  {mode === 'register' ? 'Email Address' : 'Email or Username'}
                </Text>
                <View style={styles.inputWrap}>
                  <Mail size={18} color="#C24A68" />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType={mode === 'register' ? 'email-address' : 'default'}
                    placeholder={mode === 'register' ? 'you@example.com' : 'email or @username'}
                    placeholderTextColor="#B08998"
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  {mode === 'forgot' ? 'New Password' : 'Password'}
                </Text>
                <View style={styles.inputWrap}>
                  <Lock size={18} color="#C24A68" />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    placeholder="••••••••"
                    placeholderTextColor="#B08998"
                    style={styles.input}
                  />
                  <TouchableOpacity onPress={() => setShowPassword((s) => !s)}>
                    {showPassword ? (
                      <EyeOff size={18} color="#9A707E" />
                    ) : (
                      <Eye size={18} color="#9A707E" />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {(mode === 'register' || mode === 'forgot') && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Confirm Password</Text>
                  <View style={styles.inputWrap}>
                    <ShieldCheck size={18} color="#C24A68" />
                    <TextInput
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      secureTextEntry={!showConfirm}
                      placeholder="••••••••"
                      placeholderTextColor="#B08998"
                      style={styles.input}
                    />
                    <TouchableOpacity onPress={() => setShowConfirm((s) => !s)}>
                      {showConfirm ? (
                        <EyeOff size={18} color="#9A707E" />
                      ) : (
                        <Eye size={18} color="#9A707E" />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {mode === 'login' && (
                <View style={styles.loginExtras}>
                  <TouchableOpacity
                    onPress={() => setRememberMe((v) => !v)}
                    style={styles.rememberRow}
                  >
                    {rememberMe ? (
                      <CheckSquare size={18} color="#C24A68" />
                    ) : (
                      <Square size={18} color="#C24A68" />
                    )}
                    <Text style={styles.rememberText}>Remember me</Text>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => switchMode('forgot')}>
                    <Text style={styles.forgotText}>Forgot password?</Text>
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity
                onPress={handleSubmit}
                disabled={isLoading}
                activeOpacity={0.85}
                style={styles.submitBtnWrap}
              >
                <LinearGradient
                  colors={['#DB2777', '#A21CAF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.submitBtn}
                >
                  {isLoading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.submitText}>
                        {mode === 'login'
                          ? 'Sign In'
                          : mode === 'register'
                          ? 'Create Account'
                          : 'Reset Password'}
                      </Text>
                      <ArrowRight size={18} color="#FFFFFF" />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              {mode === 'login' && (
                <>
                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>OR CONTINUE WITH</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <View style={styles.socialRow}>
                    <TouchableOpacity
                      onPress={() =>
                        Alert.alert('Email Sign-In', 'Use your Sarissa email or @username above to sign in.')
                      }
                      style={styles.socialBtn}
                    >
                      <Globe size={18} color="#741E34" />
                      <Text style={styles.socialText}>Google</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() =>
                        Alert.alert('Email Sign-In', 'Use your Sarissa email or @username above to sign in.')
                      }
                      style={styles.socialBtn}
                    >
                      <Smartphone size={18} color="#741E34" />
                      <Text style={styles.socialText}>Apple</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  bg: { flex: 1 },
  sakuraWash: {
    flex: 1,
    backgroundColor: 'rgba(250, 232, 239, 0.78)',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'ios' ? 54 : 36,
    paddingBottom: 36,
    gap: 14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    fontSize: 22,
    fontFamily: FONTS.display,
    color: '#4C1D3D',
  },
  brandTag: {
    fontSize: 10,
    letterSpacing: 1.4,
    color: '#A21CAF',
    fontWeight: '700',
  },
  sakuraBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderColor: '#F7CAD0',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  sakuraBadgeText: {
    fontSize: 12,
    fontFamily: FONTS.handwriting,
    color: '#741E34',
    fontWeight: '700',
  },
  heroCard: {
    height: 150,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.9)',
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    padding: 16,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 21,
    fontFamily: FONTS.courgette,
  },
  heroSub: {
    color: '#FCE7EC',
    fontSize: 13,
    fontFamily: FONTS.handwriting,
  },
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.90)',
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: '#F5BAC6',
    padding: 20,
    gap: 12,
    overflow: 'hidden',
    shadowColor: '#8C3752',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 5,
  },
  modePills: {
    flexDirection: 'row',
    backgroundColor: '#FCE7EC',
    borderRadius: 16,
    padding: 4,
  },
  modePill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  modePillActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#8C3752',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  modePillText: {
    fontSize: 15,
    fontFamily: FONTS.handwriting,
    color: '#9A707E',
    fontWeight: '700',
  },
  modePillTextActive: {
    color: '#C24A68',
  },
  backToLogin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
  },
  backToLoginText: {
    color: '#A21CAF',
    fontSize: 14,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
    borderWidth: 1,
    padding: 12,
    borderRadius: 14,
  },
  successText: {
    flex: 1,
    color: '#047857',
    fontSize: 14,
    fontFamily: FONTS.handwriting,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
    borderWidth: 1,
    padding: 12,
    borderRadius: 14,
  },
  errorText: {
    flex: 1,
    color: '#E11D48',
    fontSize: 14,
    fontFamily: FONTS.handwriting,
  },
  fieldGroup: { gap: 4 },
  label: {
    fontSize: 13,
    fontFamily: FONTS.handwriting,
    color: '#741E34',
    fontWeight: '700',
    marginLeft: 4,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF7FA',
    borderWidth: 1,
    borderColor: '#F3CAD4',
    borderRadius: 15,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 12 : 6,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: FONTS.handwriting,
    color: '#2D151D',
  },
  loginExtras: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rememberText: {
    fontSize: 13,
    fontFamily: FONTS.handwriting,
    color: '#7C5362',
  },
  forgotText: {
    fontSize: 13,
    fontFamily: FONTS.handwriting,
    color: '#A21CAF',
    fontWeight: '700',
  },
  submitBtnWrap: {
    marginTop: 4,
    borderRadius: 16,
    overflow: 'hidden',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#F3CAD4',
  },
  dividerText: {
    fontSize: 11,
    color: '#9A707E',
    fontWeight: '700',
  },
  socialRow: {
    flexDirection: 'row',
    gap: 12,
  },
  socialBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFF5F7',
    borderWidth: 1,
    borderColor: '#F3CAD4',
    paddingVertical: 11,
    borderRadius: 14,
  },
  socialText: {
    color: '#741E34',
    fontSize: 15,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
});
