import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { WhatsAppEmoji } from '../common/WhatsAppEmoji';
import { FONTS } from '../../constants/theme';

interface FreshConversationGreetingProps {
  onSendWave: () => void;
  isSending?: boolean;
}

export const FreshConversationGreeting: React.FC<FreshConversationGreetingProps> = ({
  onSendWave,
  isSending = false,
}) => {
  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={['rgba(194,74,104,0.92)', 'rgba(162,59,90,0.96)']}
        style={styles.card}
      >
        <TouchableOpacity
          onPress={onSendWave}
          activeOpacity={0.85}
          style={styles.emojiBtn}
        >
          <WhatsAppEmoji emoji="👋" size={76} />
        </TouchableOpacity>

        <Text style={styles.heading}>It&apos;s quiet here...</Text>
        <Text style={styles.subtitle}>
          Start the conversation by saying hello! 👋
        </Text>

        <TouchableOpacity
          onPress={onSendWave}
          disabled={isSending}
          activeOpacity={0.85}
          style={[styles.button, isSending && { opacity: 0.65 }]}
        >
          {isSending ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <ActivityIndicator size="small" color="#A23B5A" />
              <Text style={styles.buttonText}>Sending...</Text>
            </View>
          ) : (
            <Text style={styles.buttonText}>Send Wave</Text>
          )}
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 32,
    paddingHorizontal: 28,
    paddingVertical: 32,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    shadowColor: '#C24A68',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 8,
  },
  emojiBtn: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: FONTS.handwriting,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.95)',
    fontFamily: FONTS.handwriting,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  button: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    shadowColor: '#A23B5A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#A23B5A',
    fontFamily: FONTS.handwriting,
  },
});
