import React, { useState, useRef, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { VideoView, useVideoPlayer } from 'expo-video';
import {
  Camera,
  Video,
  SwitchCamera,
  X,
  RotateCcw,
  Send,
  Paperclip,
  UploadCloud,
} from 'lucide-react-native';
import { UploadableFile } from '../../services/api';
import { FONTS } from '../../constants/theme';

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (file: UploadableFile, caption?: string, sendImmediately?: boolean) => void;
  hideAttachButton?: boolean;
  confirmLabel?: string;
}

const CapturedVideoPreview: React.FC<{ uri: string }> = ({ uri }) => {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.play();
  });
  return <VideoView player={player} style={styles.previewMedia} nativeControls contentFit="contain" />;
};

export const CameraModal: React.FC<CameraModalProps> = ({
  isOpen,
  onClose,
  onCapture,
  hideAttachButton = false,
  confirmLabel,
}) => {
  const [camPerm, requestCamPerm] = useCameraPermissions();
  const [micPerm, requestMicPerm] = useMicrophonePermissions();

  const [mode, setMode] = useState<'photo' | 'video'>('photo');
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [isRecording, setIsRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [captured, setCaptured] = useState<{
    file: UploadableFile;
    type: 'photo' | 'video';
  } | null>(null);

  const cameraRef = useRef<CameraView>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (!camPerm?.granted) requestCamPerm();
      if (!micPerm?.granted) requestMicPerm();
    } else {
      setCaptured(null);
      setIsRecording(false);
      setRecSeconds(0);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  }, [isOpen]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleTakePhoto = async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.88 });
      if (photo?.uri) {
        setCaptured({
          type: 'photo',
          file: {
            uri: photo.uri,
            name: `camera_photo_${Date.now()}.jpg`,
            type: 'image/jpeg',
          },
        });
      }
    } catch {}
  };

  const handleToggleRecording = async () => {
    if (!cameraRef.current) return;
    if (isRecording) {
      try {
        cameraRef.current.stopRecording();
      } catch {}
      if (timerRef.current) clearInterval(timerRef.current);
      setIsRecording(false);
      return;
    }

    setIsRecording(true);
    setRecSeconds(0);
    timerRef.current = setInterval(() => {
      setRecSeconds((p) => p + 1);
    }, 1000);

    try {
      const video = await cameraRef.current.recordAsync({ maxDuration: 120 });
      if (timerRef.current) clearInterval(timerRef.current);
      setIsRecording(false);
      if (video?.uri) {
        setCaptured({
          type: 'video',
          file: {
            uri: video.uri,
            name: `camera_video_${Date.now()}.mp4`,
            type: 'video/mp4',
          },
        });
      }
    } catch {
      if (timerRef.current) clearInterval(timerRef.current);
      setIsRecording(false);
    }
  };

  const handlePickFallback = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: mode === 'photo' ? ['images'] : ['videos'],
      quality: 0.9,
    });
    if (!res.canceled && res.assets?.[0]) {
      const a = res.assets[0];
      const isVid = a.type === 'video';
      setCaptured({
        type: isVid ? 'video' : 'photo',
        file: {
          uri: a.uri,
          name: a.fileName || `media_${Date.now()}.${isVid ? 'mp4' : 'jpg'}`,
          type: a.mimeType || (isVid ? 'video/mp4' : 'image/jpeg'),
        },
      });
    }
  };

  const handleConfirm = (sendImmediately: boolean) => {
    if (!captured) return;
    onCapture(captured.file, undefined, sendImmediately);
    onClose();
  };

  return (
    <Modal visible={isOpen} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={styles.headerIcon}>
              {mode === 'photo' ? <Camera size={18} color="#C24A68" /> : <Video size={18} color="#C24A68" />}
            </View>
            <View>
              <Text style={styles.headerTitle}>
                {captured ? 'Preview Capture' : mode === 'photo' ? 'Take Photo' : 'Record Video'}
              </Text>
              <Text style={styles.headerSub}>
                {captured ? 'Review capture, attach or send' : 'Capture with your camera'}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {!captured && (
              <TouchableOpacity
                onPress={() => setFacing((p) => (p === 'back' ? 'front' : 'back'))}
                style={styles.iconBtn}
              >
                <SwitchCamera size={20} color="#FCE7EC" />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
              <X size={22} color="#FCE7EC" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.viewport}>
          {captured ? (
            captured.type === 'photo' ? (
              <Image source={{ uri: captured.file.uri }} style={styles.previewMedia} resizeMode="contain" />
            ) : (
              <CapturedVideoPreview uri={captured.file.uri} />
            )
          ) : !camPerm ? (
            <ActivityIndicator size="large" color="#C24A68" />
          ) : !camPerm.granted ? (
            <View style={styles.permBox}>
              <Text style={styles.permText}>
                Camera permission is required to capture photos and videos.
              </Text>
              <TouchableOpacity onPress={requestCamPerm} style={styles.permBtn}>
                <Text style={styles.permBtnText}>Grant Camera Permission</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handlePickFallback} style={styles.fallbackBtn}>
                <UploadCloud size={16} color="#FCE7EC" />
                <Text style={{ color: '#FCE7EC', fontFamily: FONTS.handwriting }}>
                  Choose from Gallery
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ flex: 1, width: '100%' }}>
              <CameraView
                ref={cameraRef}
                style={{ flex: 1 }}
                facing={facing}
                mode={mode === 'photo' ? 'picture' : 'video'}
              />
              {isRecording && (
                <View style={styles.recBadge}>
                  <View style={styles.recDot} />
                  <Text style={styles.recText}>REC {formatTimer(recSeconds)}</Text>
                </View>
              )}
            </View>
          )}
        </View>

        <View style={styles.bottomBar}>
          {captured ? (
            <View style={styles.reviewRow}>
              <TouchableOpacity onPress={() => setCaptured(null)} style={styles.retakeBtn}>
                <RotateCcw size={16} color="#FCE7EC" />
                <Text style={{ color: '#FCE7EC', fontWeight: '700', fontFamily: FONTS.handwriting }}>
                  Retake
                </Text>
              </TouchableOpacity>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                {!hideAttachButton && (
                  <TouchableOpacity onPress={() => handleConfirm(false)} style={styles.attachBtn}>
                    <Paperclip size={15} color="#FCE7EC" />
                    <Text style={{ color: '#FCE7EC', fontWeight: '700', fontFamily: FONTS.handwriting }}>
                      Attach
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => handleConfirm(true)} style={styles.sendBtn}>
                  <Send size={15} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', fontFamily: FONTS.handwriting }}>
                    {confirmLabel || 'Send Now'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={{ alignItems: 'center', gap: 14 }}>
              <TouchableOpacity
                onPress={mode === 'photo' ? handleTakePhoto : handleToggleRecording}
                disabled={!camPerm?.granted}
                style={[
                  styles.shutterOuter,
                  { borderColor: isRecording ? '#F43F5E' : '#FFFFFF' },
                ]}
              >
                <View
                  style={[
                    mode === 'photo' ? styles.shutterInnerPhoto : styles.shutterInnerVideo,
                    isRecording && styles.shutterRecordingSquare,
                  ]}
                />
              </TouchableOpacity>

              {!isRecording && (
                <View style={styles.modeSwitch}>
                  <TouchableOpacity
                    onPress={() => setMode('photo')}
                    style={[styles.modePill, mode === 'photo' && styles.modePillActive]}
                  >
                    <Camera size={14} color={mode === 'photo' ? '#FFFFFF' : '#F09DAF'} />
                    <Text style={[styles.modeText, mode === 'photo' && { color: '#FFFFFF' }]}>
                      Photo
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setMode('video')}
                    style={[styles.modePill, mode === 'video' && styles.modePillActive]}
                  >
                    <Video size={14} color={mode === 'video' ? '#FFFFFF' : '#F09DAF'} />
                    <Text style={[styles.modeText, mode === 'video' && { color: '#FFFFFF' }]}>
                      Video
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#2D151D' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(245,186,198,0.2)' },
  headerIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#FCE7EC', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', fontFamily: FONTS.handwriting },
  headerSub: { fontSize: 12, color: 'rgba(252,231,236,0.75)', fontFamily: FONTS.handwriting },
  iconBtn: { padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)' },
  viewport: { flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' },
  previewMedia: { width: '100%', height: '100%' },
  permBox: { padding: 24, alignItems: 'center', gap: 14 },
  permText: { color: '#FCE7EC', textAlign: 'center', fontSize: 14, fontFamily: FONTS.handwriting },
  permBtn: { backgroundColor: '#C24A68', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  permBtnText: { color: '#FFFFFF', fontWeight: '700', fontFamily: FONTS.handwriting },
  fallbackBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(252,231,236,0.35)' },
  recBadge: { position: 'absolute', top: 16, left: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(136,19,55,0.85)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FB7185' },
  recText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  bottomBar: { padding: 18, borderTopWidth: 1, borderTopColor: 'rgba(245,186,198,0.2)', backgroundColor: '#2D151D' },
  shutterOuter: { width: 68, height: 68, borderRadius: 34, borderWidth: 4, padding: 4, alignItems: 'center', justifyContent: 'center' },
  shutterInnerPhoto: { width: '100%', height: '100%', borderRadius: 30, backgroundColor: '#FFFFFF' },
  shutterInnerVideo: { width: '100%', height: '100%', borderRadius: 30, backgroundColor: '#E11D48' },
  shutterRecordingSquare: { width: 26, height: 26, borderRadius: 6 },
  modeSwitch: { flexDirection: 'row', backgroundColor: '#3B1C26', padding: 4, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(245,186,198,0.3)', gap: 4 },
  modePill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 7, borderRadius: 10 },
  modePillActive: { backgroundColor: '#C24A68' },
  modeText: { color: '#F09DAF', fontSize: 13, fontWeight: '700', fontFamily: FONTS.handwriting },
  reviewRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  retakeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 10 },
  attachBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(245,186,198,0.4)' },
  sendBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12, backgroundColor: '#C24A68' },
});
