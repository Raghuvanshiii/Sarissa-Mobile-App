import React from 'react';
import { View, Text, TouchableOpacity, Linking, StyleSheet } from 'react-native';
import { MessageSquare, Phone, Mail, Building } from 'lucide-react-native';
import { ContactData } from './ContactModal';
import { useChatStore } from '../../store/useChatStore';
import { Avatar } from '../common/Avatar';
import { FONTS } from '../../constants/theme';

interface ContactCardProps {
  contact: ContactData;
  isOwn: boolean;
}

export const ContactCard: React.FC<ContactCardProps> = ({ contact, isOwn }) => {
  const { startDirectChat } = useChatStore();

  const handleAction = () => {
    if (contact.userId) {
      startDirectChat(contact.userId);
    } else if (contact.phone) {
      Linking.openURL(`tel:${contact.phone}`).catch(() => {});
    } else if (contact.email) {
      Linking.openURL(`mailto:${contact.email}`).catch(() => {});
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isOwn ? 'rgba(255,255,255,0.45)' : '#FFF5F7',
          borderColor: '#F5BAC6',
        },
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar uri={contact.avatar} name={contact.name} size={46} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={styles.name}>
            {contact.name}
          </Text>
          {!!contact.organization && (
            <View style={styles.metaRow}>
              <Building size={13} color="#7C5362" />
              <Text numberOfLines={1} style={styles.metaText}>
                {contact.organization}
              </Text>
            </View>
          )}
          {!!contact.phone && (
            <View style={styles.metaRow}>
              <Phone size={13} color="#7C5362" />
              <Text numberOfLines={1} style={styles.metaText}>
                {contact.phone}
              </Text>
            </View>
          )}
          {!!contact.email && !contact.phone && (
            <View style={styles.metaRow}>
              <Mail size={13} color="#7C5362" />
              <Text numberOfLines={1} style={styles.metaText}>
                {contact.email}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View
        style={{
          height: 1,
          backgroundColor: isOwn ? 'rgba(255,255,255,0.35)' : 'rgba(245,186,198,0.7)',
          marginVertical: 10,
        }}
      />

      <TouchableOpacity
        onPress={handleAction}
        activeOpacity={0.8}
        style={[
          styles.btn,
          isOwn
            ? { backgroundColor: '#C24A68' }
            : { backgroundColor: '#FFEBF0', borderWidth: 1, borderColor: '#F5BAC6' },
        ]}
      >
        <MessageSquare size={15} color={isOwn ? '#FFFFFF' : '#C24A68'} />
        <Text style={[styles.btnText, { color: isOwn ? '#FFFFFF' : '#C24A68' }]}>
          Message
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    minWidth: 225,
    maxWidth: 270,
    marginVertical: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2D151D',
    fontFamily: FONTS.handwriting,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  metaText: {
    fontSize: 12,
    color: '#7C5362',
    fontFamily: FONTS.handwriting,
    flex: 1,
  },
  btn: {
    paddingVertical: 9,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
    fontFamily: FONTS.handwriting,
  },
});
