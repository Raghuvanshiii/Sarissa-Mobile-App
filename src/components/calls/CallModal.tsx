import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ImageBackground,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import {
  Lock,
  SwitchCamera,
  X,
  Phone,
  Video,
  VideoOff,
  Mic,
  MicOff,
  Volume2,
  Volume1,
} from 'lucide-react-native';
import { Avatar } from '../common/Avatar';
import { socketService } from '../../services/socket';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import { useChatStore } from '../../store/useChatStore';
import { FONTS } from '../../constants/theme';
import { getMediaUrl } from '../../utils/media';

export interface ActiveCallSession {
  mode: 'incoming' | 'outgoing';
  callId?: string;
  conversationId: string;
  partnerId: string;
  partnerName: string;
  partnerAvatar?: string;
  callType: 'audio' | 'video';
  isGroup?: boolean;
  groupName?: string;
}

interface CallModalProps {
  session: ActiveCallSession | null;
  onClose: () => void;
}

function formatCallDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const CallModal: React.FC<CallModalProps> = ({ session, onClose }) => {
  const user = useAuthStore((s) => s.user);
  const addCallHistoryEntry = useAppStore((s) => s.addCallHistoryEntry);
  const sendChatMessage = useChatStore((s) => s.sendChatMessage);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  const [status, setStatus] = useState<'ringing' | 'connecting' | 'connected' | 'ended'>('ringing');
  const [statusNote, setStatusNote] = useState('');
  const [callId, setCallId] = useState<string>('');
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('front');

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasEndedRef = useRef(false);
  const callIdRef = useRef('');
  const durationRef = useRef(0);
  const statusRef = useRef(status);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startConnectedTimer = () => {
    stopTimer();
    setStatus('connected');
    setStatusNote('');
    setDuration(0);
    durationRef.current = 0;
    timerRef.current = setInterval(() => {
      setDuration((prev) => {
        const next = prev + 1;
        durationRef.current = next;
        return next;
      });
    }, 1000);
  };

  useEffect(() => {
    if (!session) return;

    hasEndedRef.current = false;
    setDuration(0);
    durationRef.current = 0;
    setIsMuted(false);
    setIsSpeakerOn(session.callType === 'video');
    setIsCameraOn(session.callType === 'video');
    setCameraFacing('front');

    if (session.callType === 'video' && !cameraPermission?.granted) {
      requestCameraPermission().catch(() => {});
    }

    if (session.mode === 'incoming') {
      const incomingId = session.callId || `call_${Date.now()}`;
      setCallId(incomingId);
      callIdRef.current = incomingId;
      setStatus('ringing');
      setStatusNote(
        session.callType === 'video' ? 'Incoming Sarissa video call...' : 'Incoming Sarissa voice call...'
      );
    } else {
      setStatus('connecting');
      setStatusNote('Calling...');
      socketService
        .initiateCall({
          conversationId: session.conversationId,
          receiverId: session.isGroup ? undefined : session.partnerId,
          callType: session.callType,
          callerName: user?.fullName || user?.username || 'Sarissa User',
          callerAvatar: user?.avatar,
          isGroup: session.isGroup,
          groupName: session.groupName,
        })
        .then((res) => {
          setCallId(res.callId);
          callIdRef.current = res.callId;
          setStatus('ringing');
          setStatusNote('Ringing...');
        })
        .catch(() => {
          // Offline/fallback graceful call log
          setStatus('ringing');
          setStatusNote('Ringing...');
        });
    }

    const unsubAccepted = socketService.onCallAccepted((data) => {
      if (!callIdRef.current || data.callId === callIdRef.current) {
        startConnectedTimer();
      }
    });

    const unsubRejected = socketService.onCallRejected((data) => {
      if (!callIdRef.current || data.callId === callIdRef.current) {
        if (hasEndedRef.current) return;
        hasEndedRef.current = true;
        stopTimer();
        setStatus('ended');
        setStatusNote(data.reason || 'Call declined');
        addCallHistoryEntry({
          conversationId: session.conversationId,
          participantId: session.partnerId,
          participantName: session.partnerName,
          participantAvatar: session.partnerAvatar,
          callType: session.callType,
          direction: session.mode === 'incoming' ? 'missed' : 'outgoing',
          timestamp: new Date().toISOString(),
          durationText: 'Declined',
          isGroup: session.isGroup,
          isMissed: session.mode === 'incoming',
          isOwn: session.mode === 'outgoing',
        });
        setTimeout(onClose, 1200);
      }
    });

    const unsubEnded = socketService.onCallEnded((data) => {
      if (!callIdRef.current || data.callId === callIdRef.current) {
        if (hasEndedRef.current) return;
        hasEndedRef.current = true;
        stopTimer();
        const finalDur = data.duration ?? durationRef.current;
        setStatus('ended');
        setStatusNote(finalDur > 0 ? `Ended (${formatCallDuration(finalDur)})` : 'Call ended');
        addCallHistoryEntry({
          conversationId: session.conversationId,
          participantId: session.partnerId,
          participantName: session.partnerName,
          participantAvatar: session.partnerAvatar,
          callType: session.callType,
          direction:
            finalDur > 0
              ? session.mode === 'incoming'
                ? 'incoming'
                : 'outgoing'
              : session.mode === 'incoming'
              ? 'missed'
              : 'outgoing',
          timestamp: new Date().toISOString(),
          durationText: finalDur > 0 ? formatCallDuration(finalDur) : 'No answer',
          isGroup: session.isGroup,
          isMissed: finalDur === 0 && session.mode === 'incoming',
          isOwn: session.mode === 'outgoing',
        });
        setTimeout(onClose, 1100);
      }
    });

    return () => {
      stopTimer();
      unsubAccepted();
      unsubRejected();
      unsubEnded();
    };
  }, [session]);

  if (!session) return null;

  const handleAccept = () => {
    const activeId = callIdRef.current || session.callId || '';
    if (activeId) {
      socketService.acceptCall({
        callId: activeId,
        callerId: session.partnerId,
        conversationId: session.conversationId,
      });
    }
    startConnectedTimer();
  };

  const handleReject = () => {
    if (hasEndedRef.current) return;
    hasEndedRef.current = true;
    stopTimer();
    const activeId = callIdRef.current || session.callId || '';
    if (activeId) {
      socketService.rejectCall({
        callId: activeId,
        callerId: session.partnerId,
        reason: 'Declined',
      });
    }
    addCallHistoryEntry({
      conversationId: session.conversationId,
      participantId: session.partnerId,
      participantName: session.partnerName,
      participantAvatar: session.partnerAvatar,
      callType: session.callType,
      direction: 'missed',
      timestamp: new Date().toISOString(),
      durationText: 'Declined',
      isGroup: session.isGroup,
      isMissed: true,
      isOwn: false,
    });
    onClose();
  };

  const handleHangup = () => {
    if (hasEndedRef.current) return;
    hasEndedRef.current = true;
    stopTimer();
    const elapsed = durationRef.current;
    const activeId = callIdRef.current || session.callId || '';

    if (statusRef.current !== 'connected' && session.mode === 'incoming') {
      handleReject();
      return;
    }

    if (activeId) {
      socketService.endCall({
        callId: activeId,
        partnerId: session.partnerId,
        conversationId: session.conversationId,
        duration: elapsed,
      });
    }

    addCallHistoryEntry({
      conversationId: session.conversationId,
      participantId: session.partnerId,
      participantName: session.partnerName,
      participantAvatar: session.partnerAvatar,
      callType: session.callType,
      direction: session.mode === 'incoming' ? 'incoming' : 'outgoing',
      timestamp: new Date().toISOString(),
      durationText: elapsed > 0 ? formatCallDuration(elapsed) : 'Cancelled',
      isGroup: session.isGroup,
      isMissed: false,
      isOwn: session.mode === 'outgoing',
    });

    if (session.mode === 'outgoing' && session.conversationId) {
      const label = session.callType === 'video' ? 'Video call' : 'Voice call';
      const note = elapsed > 0 ? `${label} • ${formatCallDuration(elapsed)}` : `Missed ${label.toLowerCase()}`;
      sendChatMessage(`📞 ${note}`).catch(() => {});
    }

    onClose();
  };

  const avatarUri = session.partnerAvatar ? getMediaUrl(session.partnerAvatar) : undefined;

  return (
    <Modal visible={Boolean(session)} animationType="fade" statusBarTranslucent onRequestClose={handleHangup}>
      <ImageBackground
        source={require('../../../assets/images/sarissa-cover.jpg')}
        style={styles.bg}
        blurRadius={24}
      >
        <View style={styles.darkOverlay}>
          {/* Header status */}
          <View style={styles.topHeader}>
            <View style={styles.encryptedPill}>
              <Lock size={12} color="#FDE8ED" />
              <Text style={styles.encryptedText}>End-to-end Sarissa Call</Text>
            </View>
          </View>

          {/* Main center avatar + status */}
          <View style={styles.centerStage}>
            <View style={styles.avatarGlow}>
              <Avatar
                uri={avatarUri}
                name={session.partnerName}
                size={126}
                ringColor="#F09DAF"
                ringWidth={3}
              />
            </View>

            <Text style={styles.partnerName} numberOfLines={1}>
              {session.partnerName}
            </Text>

            <Text style={styles.callStatusText}>
              {status === 'connected'
                ? formatCallDuration(duration)
                : statusNote || (session.callType === 'video' ? 'Video call...' : 'Voice call...')}
            </Text>
          </View>

          {/* Local PiP Camera when video call & camera on */}
          {session.callType === 'video' && isCameraOn && cameraPermission?.granted && (
            <View style={styles.pipCameraBox}>
              <CameraView
                style={styles.pipCamera}
                facing={cameraFacing}
                mode="picture"
              />
              <TouchableOpacity
                onPress={() => setCameraFacing((f) => (f === 'front' ? 'back' : 'front'))}
                style={styles.flipBtn}
              >
                <SwitchCamera size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          )}

          {/* Bottom Controls */}
          <View style={styles.controlsBar}>
            {session.mode === 'incoming' && status === 'ringing' ? (
              <View style={styles.incomingActions}>
                <TouchableOpacity onPress={handleReject} style={[styles.bigActionBtn, styles.declineBtn]}>
                  <X size={30} color="#FFFFFF" />
                  <Text style={styles.actionLabel}>Decline</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={handleAccept} style={[styles.bigActionBtn, styles.acceptBtn]}>
                  {session.callType === 'video' ? (
                    <Video size={28} color="#FFFFFF" />
                  ) : (
                    <Phone size={28} color="#FFFFFF" />
                  )}
                  <Text style={styles.actionLabel}>Accept</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.activeControlsRow}>
                <TouchableOpacity
                  onPress={() => setIsSpeakerOn((s) => !s)}
                  style={[styles.ctrlBtn, isSpeakerOn && styles.ctrlBtnActive]}
                >
                  {isSpeakerOn ? (
                    <Volume2 size={22} color="#FFFFFF" />
                  ) : (
                    <Volume1 size={22} color="#FFFFFF" />
                  )}
                </TouchableOpacity>

                {session.callType === 'video' && (
                  <TouchableOpacity
                    onPress={() => setIsCameraOn((c) => !c)}
                    style={[styles.ctrlBtn, !isCameraOn && styles.ctrlBtnActive]}
                  >
                    {isCameraOn ? (
                      <Video size={22} color="#FFFFFF" />
                    ) : (
                      <VideoOff size={22} color="#FFFFFF" />
                    )}
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  onPress={() => setIsMuted((m) => !m)}
                  style={[styles.ctrlBtn, isMuted && styles.ctrlBtnActive]}
                >
                  {isMuted ? (
                    <MicOff size={22} color="#FFFFFF" />
                  ) : (
                    <Mic size={22} color="#FFFFFF" />
                  )}
                </TouchableOpacity>

                <TouchableOpacity onPress={handleHangup} style={styles.hangupBtn}>
                  <View style={{ transform: [{ rotate: '135deg' }] }}>
                    <Phone size={26} color="#FFFFFF" />
                  </View>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </ImageBackground>
    </Modal>
  );
};

const styles = StyleSheet.create({
  bg: { flex: 1 },
  darkOverlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 16, 23, 0.82)',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: Platform.OS === 'ios' ? 48 : 34,
    paddingHorizontal: 24,
  },
  topHeader: {
    alignItems: 'center',
  },
  encryptedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  encryptedText: {
    color: '#FDE8ED',
    fontSize: 12,
    fontFamily: FONTS.handwriting,
  },
  centerStage: {
    alignItems: 'center',
    gap: 14,
  },
  avatarGlow: {
    padding: 8,
    borderRadius: 76,
    backgroundColor: 'rgba(240, 157, 175, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(240, 157, 175, 0.45)',
  },
  partnerName: {
    color: '#FFFFFF',
    fontSize: 28,
    fontFamily: FONTS.courgette,
    marginTop: 6,
  },
  callStatusText: {
    color: '#F09DAF',
    fontSize: 18,
    fontFamily: FONTS.handwriting,
  },
  pipCameraBox: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 110 : 90,
    right: 20,
    width: 108,
    height: 152,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#F09DAF',
    backgroundColor: '#000',
  },
  pipCamera: {
    width: '100%',
    height: '100%',
  },
  flipBtn: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.55)',
    padding: 6,
    borderRadius: 14,
  },
  controlsBar: {
    alignItems: 'center',
  },
  incomingActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: 20,
  },
  bigActionBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineBtn: {
    backgroundColor: '#E11D48',
  },
  acceptBtn: {
    backgroundColor: '#10B981',
  },
  actionLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: FONTS.handwriting,
    marginTop: 4,
  },
  activeControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 36,
  },
  ctrlBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlBtnActive: {
    backgroundColor: '#C24A68',
  },
  hangupBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#E11D48',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
