import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MessageCircle, Users, Phone, Sparkles, UserCircle } from 'lucide-react-native';
import { useAuthStore } from '../store/useAuthStore';
import { useChatStore } from '../store/useChatStore';
import { useAppStore } from '../store/useAppStore';
import { useStoryStore } from '../store/useStoryStore';
import { socketService } from '../services/socket';
import { getThemeColors, FONTS } from '../constants/theme';
import { SarissaLogoMark } from '../components/common/SarissaLogo';
import { AuthScreen } from '../screens/AuthScreen';
import { ChatsScreen } from '../screens/ChatsScreen';
import { ContactsScreen } from '../screens/ContactsScreen';
import { CallsScreen } from '../screens/CallsScreen';
import { StoriesScreen } from '../screens/StoriesScreen';
import { ChatScreen } from '../screens/ChatScreen';
import { CallModal, ActiveCallSession } from '../components/calls/CallModal';
import { ProfileModal } from '../components/profile/ProfileModal';
import { NewChatModal } from '../components/conversation/NewChatModal';
import { CreateGroupModal } from '../components/conversation/CreateGroupModal';
import { StoryCreatorModal } from '../components/story/StoryCreatorModal';
import { StoryViewerModal } from '../components/story/StoryViewerModal';
import { StoryViewersModal } from '../components/story/StoryViewersModal';
import { Story } from '../types/story';

type RootStackParamList = {
  MainTabs: undefined;
  Chat: undefined;
};

type MainTabParamList = {
  Chats: undefined;
  Contacts: undefined;
  Calls: undefined;
  Stories: undefined;
  ProfileTab: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

const EmptyProfileTab: React.FC = () => null;

const MainTabs: React.FC<{
  onOpenChat: () => void;
  onStartCall: (session: ActiveCallSession) => void;
}> = ({ onOpenChat, onStartCall }) => {
  const openProfileModal = useAuthStore((s) => s.openProfileModal);
  const conversations = useChatStore((s) => s.conversations);
  const { theme, setCurrentNavTab } = useAppStore();
  const otherStories = useStoryStore((s) => s.otherStories);
  const colors = getThemeColors(theme);

  const totalUnreadChats = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  const unviewedStoriesCount = otherStories.filter((g) => g.hasUnviewed).length;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surfaceHeader,
          borderTopColor: colors.borderSubtle,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: colors.pinkDark,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontFamily: FONTS.handwriting,
          fontSize: 12,
          fontWeight: '700',
        },
        tabBarIcon: ({ focused, color, size }) => {
          const stroke = focused ? 2.4 : 1.9;
          if (route.name === 'Chats') {
            return <MessageCircle size={size} color={color} strokeWidth={stroke} />;
          }
          if (route.name === 'Contacts') {
            return <Users size={size} color={color} strokeWidth={stroke} />;
          }
          if (route.name === 'Calls') {
            return <Phone size={size} color={color} strokeWidth={stroke} />;
          }
          if (route.name === 'Stories') {
            return <Sparkles size={size} color={color} strokeWidth={stroke} />;
          }
          return <UserCircle size={size} color={color} strokeWidth={stroke} />;
        },
      })}
      screenListeners={{
        state: (e) => {
          const state = e.data.state;
          if (state) {
            const routeName = state.routes[state.index]?.name;
            if (routeName) setCurrentNavTab(routeName);
          }
        },
      }}
    >
      <Tab.Screen
        name="Chats"
        options={{
          tabBarBadge: totalUnreadChats > 0 ? totalUnreadChats : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.pinkDark, color: '#FFFFFF', fontSize: 11 },
        }}
      >
        {() => <ChatsScreen onOpenChat={onOpenChat} />}
      </Tab.Screen>

      <Tab.Screen name="Contacts">
        {() => <ContactsScreen onOpenChat={onOpenChat} onStartCall={onStartCall} />}
      </Tab.Screen>

      <Tab.Screen name="Calls">
        {() => <CallsScreen onStartCall={onStartCall} />}
      </Tab.Screen>

      <Tab.Screen
        name="Stories"
        options={{
          tabBarBadge: unviewedStoriesCount > 0 ? unviewedStoriesCount : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.pinkAccent, color: '#FFFFFF', fontSize: 11 },
        }}
        component={StoriesScreen}
      />

      <Tab.Screen
        name="ProfileTab"
        component={EmptyProfileTab}
        options={{ tabBarLabel: 'Profile' }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            openProfileModal();
          },
        }}
      />
    </Tab.Navigator>
  );
};

export const AppNavigator: React.FC = () => {
  const { user, token, isAuthenticated, isInitializing } = useAuthStore();
  const {
    conversations,
    activeConversation,
    fetchConversations,
    receiveMessage,
    setUserTyping,
    setUserPresence,
    syncPresences,
    updateMessageStatus,
    handleReadReceipt,
    updateMessageReactions,
    updateMessageContent,
    handleMessagesDeleted,
    clearLocalMessages,
    handleDisappearingTimerUpdated,
    handleConversationCreated,
    handleConversationUpdated,
    handleConversationRemoved,
    handleUserUpdated,
    markConversationAsRead,
  } = useChatStore();

  const {
    theme,
    setSocketStatus,
  } = useAppStore();

  const {
    fetchStories,
    handleStoryCreated,
    handleStoryViewed,
    handleStoryDeleted,
  } = useStoryStore();

  const colors = getThemeColors(theme);
  const [callSession, setCallSession] = useState<ActiveCallSession | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !user || !token) {
      socketService.disconnect();
      return;
    }

    socketService.connect(token);
    fetchConversations().then(() => {
      syncPresences();
    });
    fetchStories();

    const unsubs: (() => void)[] = [];

    unsubs.push(
      socketService.onStateChange((state) => {
        setSocketStatus(state);
        if (state === 'connected') {
          syncPresences();
        }
      })
    );

    unsubs.push(
      socketService.onNewMessage((message) => {
        receiveMessage(message);
        const senderId =
          typeof message.senderId === 'object' ? message.senderId._id : String(message.senderId);
        const currentActive = useChatStore.getState().activeConversation;
        if (String(senderId) !== String(user._id)) {
          socketService.sendDeliveryReceipt(message.conversationId, message._id);
          if (currentActive && currentActive._id === message.conversationId) {
            markConversationAsRead(message.conversationId);
          }
        }
      })
    );

    unsubs.push(
      socketService.onTypingStarted((data) => {
        setUserTyping(
          data.conversationId,
          { userId: data.userId, username: data.username, fullName: data.username },
          true
        );
      })
    );

    unsubs.push(
      socketService.onTypingStopped((data) => {
        setUserTyping(data.conversationId, { userId: data.userId }, false);
      })
    );

    unsubs.push(
      socketService.onUserOnline((data) => {
        setUserPresence(data.userId, data.status, data.lastSeen);
      })
    );

    unsubs.push(
      socketService.onUserOffline((data) => {
        setUserPresence(data.userId, 'offline', data.lastSeen);
      })
    );

    unsubs.push(
      socketService.onPresenceUpdate((data) => {
        setUserPresence(data.userId, data.status, data.lastSeen);
      })
    );

    unsubs.push(
      socketService.onMessageStatusUpdated((data) => {
        updateMessageStatus(data.conversationId, data.messageIds, data.status);
      })
    );

    unsubs.push(
      socketService.onMessageReadReceipt((data) => {
        handleReadReceipt(data.conversationId, data.readerId, data.messageIds);
      })
    );

    unsubs.push(
      socketService.onReactionUpdated((data) => {
        updateMessageReactions(data.conversationId, data.messageId, data.reactions);
      })
    );

    unsubs.push(
      socketService.onPollUpdated((data) => {
        updateMessageContent(data.conversationId, data.messageId, data.content);
      })
    );

    unsubs.push(
      socketService.onMessageDeleted((data) => {
        handleMessagesDeleted(
          data.conversationId,
          data.messageIds,
          data.deleteType,
          data.deletedForUserId
        );
      })
    );

    unsubs.push(
      socketService.onConversationCleared((data) => {
        clearLocalMessages(data.conversationId);
      })
    );

    unsubs.push(
      socketService.onDisappearingTimerUpdated((data) => {
        handleDisappearingTimerUpdated(data.conversationId, data.timer);
      })
    );

    unsubs.push(
      socketService.onConversationCreated((conversation) => {
        handleConversationCreated(conversation);
        socketService.joinConversation(conversation._id);
      })
    );

    unsubs.push(
      socketService.onConversationUpdated((conversation) => {
        handleConversationUpdated(conversation);
      })
    );

    unsubs.push(
      socketService.onConversationRemoved((data) => {
        handleConversationRemoved(data.conversationId);
      })
    );

    unsubs.push(
      socketService.onUserProfileUpdated((data) => {
        if (data?.user?._id) {
          handleUserUpdated(data.user);
        }
      })
    );

    unsubs.push(
      socketService.onStoryCreated((data) => {
        if (data?.story) {
          handleStoryCreated(data.story as Story);
        }
      })
    );

    unsubs.push(
      socketService.onStoryViewed((data) => {
        handleStoryViewed(data);
      })
    );

    unsubs.push(
      socketService.onStoryDeleted((data) => {
        handleStoryDeleted(data.storyId);
      })
    );

    unsubs.push(
      socketService.onIncomingCall((data) => {
        setCallSession({
          mode: 'incoming',
          callId: data.callId,
          conversationId: data.conversationId,
          partnerId: data.callerId,
          partnerName: data.groupName || data.callerName || 'Incoming Call',
          partnerAvatar: data.callerAvatar,
          callType: data.callType,
          isGroup: data.isGroup,
          groupName: data.groupName,
        });
      })
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [isAuthenticated, user?._id, token]);

  // Automatically push Chat screen when a modal/store action sets activeConversation
  useEffect(() => {
    if (activeConversation && navigationRef.isReady()) {
      const currentRoute = navigationRef.getCurrentRoute();
      if (currentRoute?.name !== 'Chat') {
        navigationRef.navigate('Chat');
      }
    }
  }, [activeConversation?._id]);

  if (isInitializing) {
    return (
      <View style={[styles.splash, { backgroundColor: '#FFF5F7' }]}>
        <SarissaLogoMark size={64} />
        <Text style={[styles.splashTitle, { color: '#741E34' }]}>Sarissa</Text>
        <ActivityIndicator size="small" color="#C24A68" style={{ marginTop: 14 }} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  const navigateToChat = () => {
    if (navigationRef.isReady()) {
      navigationRef.navigate('Chat');
    }
  };

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs">
          {() => (
            <MainTabs
              onOpenChat={navigateToChat}
              onStartCall={(session) => setCallSession(session)}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="Chat">
          {({ navigation }) => (
            <ChatScreen
              onBack={() => navigation.goBack()}
              onStartCall={(session) => setCallSession(session)}
            />
          )}
        </Stack.Screen>
      </Stack.Navigator>

      {/* Global Overlays */}
      <CallModal session={callSession} onClose={() => setCallSession(null)} />
      <ProfileModal />
      <NewChatModal />
      <CreateGroupModal />
      <StoryCreatorModal />
      <StoryViewerModal />
      <StoryViewersModal />
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  splashTitle: {
    fontSize: 32,
    fontFamily: FONTS.display,
  },
});
