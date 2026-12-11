import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  Pressable,
  StyleSheet,
} from 'react-native';
import { X, BarChart2, Plus, Trash2, Send } from 'lucide-react-native';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';

export interface PollVoter {
  userId: string;
  name?: string;
  username?: string;
  avatar?: string;
  votedAt?: string;
}

export interface PollOption {
  id: string;
  text: string;
  votes: (string | PollVoter)[];
}

export interface PollData {
  _type: 'poll';
  id: string;
  question: string;
  options: PollOption[];
  allowMultiple: boolean;
  createdBy: string;
  createdAt: string;
}

interface PollModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendPoll: (poll: PollData) => void;
}

export const PollModal: React.FC<PollModalProps> = ({ isOpen, onClose, onSendPoll }) => {
  const { user } = useAuthStore();
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [allowMultiple, setAllowMultiple] = useState(false);

  const validOptions = options.map((o) => o.trim()).filter(Boolean);
  const isValid = question.trim().length > 0 && validOptions.length >= 2;

  const handleAddOption = () => {
    if (options.length < 12) setOptions((prev) => [...prev, '']);
  };

  const handleOptionChange = (index: number, value: string) => {
    setOptions((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const handleRemoveOption = (index: number) => {
    if (options.length > 2) {
      setOptions((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = () => {
    if (!isValid) return;
    const poll: PollData = {
      _type: 'poll',
      id: `poll_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      question: question.trim(),
      options: validOptions.map((text, idx) => ({
        id: `opt_${Date.now()}_${idx}`,
        text,
        votes: [],
      })),
      allowMultiple,
      createdBy: user?._id || 'user',
      createdAt: new Date().toISOString(),
    };
    onSendPoll(poll);
    setQuestion('');
    setOptions(['', '']);
    setAllowMultiple(false);
    onClose();
  };

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.card, { backgroundColor: colors.background, borderColor: colors.borderCard }]}
        >
          {/* Header */}
          <View
            style={[
              styles.header,
              { backgroundColor: colors.pinkLight, borderBottomColor: colors.borderCard },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: colors.surface, borderColor: colors.borderCard },
                ]}
              >
                <BarChart2 size={18} color={colors.pinkDark} />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.textPrimary }]}>Create a Poll</Text>
                <Text style={[styles.sub, { color: colors.textSecondary }]}>
                  Ask a question with multiple choices
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <X size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ padding: 16, gap: 14 }}>
            <View>
              <Text style={[styles.label, { color: colors.textPrimary }]}>
                Question <Text style={{ color: colors.pinkDark }}>*</Text>
              </Text>
              <TextInput
                value={question}
                onChangeText={setQuestion}
                placeholder="Ask a question..."
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderCard,
                    color: colors.textPrimary,
                  },
                ]}
              />
            </View>

            <View>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 6,
                }}
              >
                <Text style={[styles.label, { color: colors.textPrimary, marginBottom: 0 }]}>
                  Options (min 2)
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                  {validOptions.length} / {options.length} filled
                </Text>
              </View>

              <View style={{ gap: 8 }}>
                {options.map((opt, idx) => (
                  <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text
                      style={{
                        width: 20,
                        fontSize: 13,
                        fontWeight: '700',
                        color: colors.textSecondary,
                      }}
                    >
                      {idx + 1}.
                    </Text>
                    <TextInput
                      value={opt}
                      onChangeText={(val) => handleOptionChange(idx, val)}
                      placeholder={`Option ${idx + 1}`}
                      placeholderTextColor={colors.textMuted}
                      style={[
                        styles.input,
                        {
                          flex: 1,
                          backgroundColor: colors.surface,
                          borderColor: colors.borderCard,
                          color: colors.textPrimary,
                        },
                      ]}
                    />
                    {options.length > 2 && (
                      <TouchableOpacity
                        onPress={() => handleRemoveOption(idx)}
                        style={{ padding: 6 }}
                      >
                        <Trash2 size={16} color={colors.danger} />
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </View>

              {options.length < 12 && (
                <TouchableOpacity onPress={handleAddOption} style={styles.addOptBtn}>
                  <Plus size={15} color={colors.pinkDark} />
                  <Text style={[styles.addOptText, { color: colors.pinkDark }]}>Add option</Text>
                </TouchableOpacity>
              )}
            </View>

            <View
              style={[
                styles.toggleRow,
                { borderTopColor: colors.borderCard },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: colors.textPrimary, marginBottom: 0 }]}>
                  Allow multiple answers
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                  Participants can select more than one option
                </Text>
              </View>
              <Switch
                value={allowMultiple}
                onValueChange={setAllowMultiple}
                trackColor={{ false: colors.pinkLight, true: colors.pinkDark }}
                thumbColor="#FFFFFF"
              />
            </View>
          </ScrollView>

          <View
            style={[
              styles.footer,
              { backgroundColor: colors.pinkLight, borderTopColor: colors.borderCard },
            ]}
          >
            <TouchableOpacity
              onPress={onClose}
              style={[styles.cancelBtn, { borderColor: colors.borderCard }]}
            >
              <Text style={{ color: colors.textSecondary, fontFamily: FONTS.handwriting, fontWeight: '700' }}>
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={!isValid}
              style={[
                styles.submitBtn,
                { backgroundColor: colors.pinkDark, opacity: isValid ? 1 : 0.5 },
              ]}
            >
              <Send size={14} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontFamily: FONTS.handwriting, fontWeight: '700' }}>
                Create Poll
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: FONTS.handwriting,
  },
  sub: {
    fontSize: 12,
    fontFamily: FONTS.handwriting,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: FONTS.handwriting,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    fontFamily: FONTS.handwriting,
  },
  addOptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    paddingVertical: 4,
  },
  addOptText: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: FONTS.handwriting,
  },
  toggleRow: {
    borderTopWidth: 1,
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  footer: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  submitBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
