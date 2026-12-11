import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Linking,
  Alert,
  Platform,
  Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Link as LinkIcon,
  ExternalLink,
  VolumeX,
  Volume2,
  Play,
  Pause,
  Trash2,
  X,
  Eye,
  ChevronUp,
} from 'lucide-react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useStoryStore } from '../../store/useStoryStore';
import { useAuthStore } from '../../store/useAuthStore';
import { FONTS } from '../../constants/theme';
import { Avatar } from '../common/Avatar';
import { formatStoryTime } from '../../utils/dateUtils';
import { getMediaUrl, getNormalizedUrl } from '../../utils/media';
import { Story } from '../../types/story';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

function parseGradientColors(bg?: string): [string, string] {
  if (!bg) return ['#741e34', '#db2777'];
  const matches = bg.match(/#[0-9a-fA-F]{3,8}/g);
  if (matches && matches.length >= 2) {
    return [matches[0], matches[1]];
  }
  return ['#741e34', '#db2777'];
}

function getStoryFont(fontFamily?: string): string {
  if (fontFamily === 'font-serif') return FONTS.display;
  if (fontFamily === 'font-mono') return FONTS.courgette;
  return FONTS.handwriting;
}

export const StoryViewerModal: React.FC = () => {
  const {
    myStories,
    otherStories,
    activeGroupIndex,
    activeStoryIndex,
    isStoryViewerOpen,
    closeStoryViewer,
    nextStory,
    prevStory,
    markStoryViewed,
    deleteStory,
    fetchStoryViewers,
    openViewersDrawer,
    isViewersDrawerOpen,
  } = useStoryStore();
  const currentUser = useAuthStore((s) => s.user);

  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressRef = useRef(0);

  let currentStories: Story[] = [];
  if (activeGroupIndex === -1) {
    currentStories = myStories;
  } else if (
    activeGroupIndex !== null &&
    activeGroupIndex >= 0 &&
    otherStories[activeGroupIndex]
  ) {
    currentStories = otherStories[activeGroupIndex].stories;
  }

  const currentStory = currentStories[activeStoryIndex];
  const author = currentStory?.author;
  const isOwner = Boolean(
    currentUser?._id &&
      author?._id &&
      String(currentUser._id) === String(author._id)
  );

  const videoSource =
    isStoryViewerOpen && currentStory?.type === 'video' && currentStory.mediaUrl
      ? getMediaUrl(currentStory.mediaUrl)
      : null;

  const videoPlayer = useVideoPlayer(videoSource, (player) => {
    player.loop = false;
    player.muted = isMuted;
    if (videoSource) {
      player.play();
    }
  });

  useEffect(() => {
    try {
      videoPlayer.muted = isMuted;
      if (isPaused || isViewersDrawerOpen) {
        videoPlayer.pause();
      } else if (videoSource) {
        videoPlayer.play();
      }
    } catch {
      // Ignore player state errors on unmount
    }
  }, [isPaused, isMuted, isViewersDrawerOpen, videoSource, videoPlayer]);

  useEffect(() => {
    if (!isStoryViewerOpen || !currentStory) return;
    if (!isOwner) {
      markStoryViewed(currentStory._id);
    }
    progressRef.current = 0;
    setProgress(0);
    setIsPaused(false);
  }, [isStoryViewerOpen, currentStory?._id, isOwner, markStoryViewed]);

  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (!isStoryViewerOpen || !currentStory || isPaused || isViewersDrawerOpen) {
      return;
    }

    const durationMs = (currentStory.duration || (currentStory.type === 'video' ? 15 : 5)) * 1000;
    const stepMs = 50;

    timerRef.current = setInterval(() => {
      progressRef.current += (stepMs / durationMs) * 100;
      if (progressRef.current >= 100) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        nextStory();
      } else {
        setProgress(progressRef.current);
      }
    }, stepMs);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [
    isStoryViewerOpen,
    currentStory?._id,
    isPaused,
    isViewersDrawerOpen,
    nextStory,
  ]);

  if (!isStoryViewerOpen || !currentStory) return null;

  const handleDelete = () => {
    setIsPaused(true);
    Alert.alert('Delete Story', 'Remove this story permanently?', [
      {
        text: 'Cancel',
        style: 'cancel',
        onPress: () => setIsPaused(false),
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setIsDeleting(true);
          await deleteStory(currentStory._id);
          setIsDeleting(false);
          setIsPaused(false);
        },
      },
    ]);
  };

  const handleOpenViewers = async () => {
    setIsPaused(true);
    await fetchStoryViewers(currentStory._id);
    openViewersDrawer();
  };

  const handleOpenLink = async (rawUrl?: string) => {
    const safe = getNormalizedUrl(rawUrl);
    if (safe && safe !== '#') {
      try {
        await Linking.openURL(safe);
      } catch {
        Alert.alert('Cannot Open Link', 'Invalid or unsupported URL.');
      }
    }
  };

  const gradientColors = parseGradientColors(currentStory.textStyle?.background);

  return (
    <Modal
      visible={isStoryViewerOpen}
      animationType="fade"
      transparent={false}
      statusBarTranslucent
      onRequestClose={closeStoryViewer}
    >
      <View style={styles.root}>
        {/* Content Layer */}
        <Pressable
          style={styles.stage}
          onLongPress={() => setIsPaused(true)}
          onPressOut={() => setIsPaused(false)}
          onPress={(e) => {
            const x = e.nativeEvent.locationX;
            if (x < SCREEN_WIDTH * 0.3) {
              prevStory();
            } else {
              nextStory();
            }
          }}
        >
          {currentStory.type === 'image' && currentStory.mediaUrl ? (
            <Image
              source={{ uri: getMediaUrl(currentStory.mediaUrl) }}
              style={styles.fullMedia}
              resizeMode="contain"
            />
          ) : currentStory.type === 'video' && currentStory.mediaUrl ? (
            <VideoView
              player={videoPlayer}
              style={styles.fullMedia}
              nativeControls={false}
              contentFit="contain"
            />
          ) : currentStory.type === 'text' ? (
            <LinearGradient
              colors={gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.textStoryStage}
            >
              <Text
                style={[
                  styles.textStoryBody,
                  { fontFamily: getStoryFont(currentStory.textStyle?.fontFamily) },
                ]}
              >
                {currentStory.textContent}
              </Text>
            </LinearGradient>
          ) : (
            <LinearGradient
              colors={gradientColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.textStoryStage}
            >
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleOpenLink(currentStory.linkUrl)}
                style={styles.linkCard}
              >
                <View style={styles.linkIconBadge}>
                  <LinkIcon size={24} color="#C24A68" />
                </View>
                <Text style={styles.linkCardTitle} numberOfLines={2}>
                  {currentStory.linkTitle || 'Visit Link'}
                </Text>
                <Text style={styles.linkCardUrl} numberOfLines={1}>
                  {currentStory.linkUrl}
                </Text>
                <View style={styles.visitPill}>
                  <Text style={styles.visitPillText}>Tap to Open</Text>
                  <ExternalLink size={14} color="#FFFFFF" />
                </View>
              </TouchableOpacity>
            </LinearGradient>
          )}
        </Pressable>

        {/* Top Chrome: Progress + Author Header */}
        <View style={styles.topOverlay} pointerEvents="box-none">
          <View style={styles.progressRow}>
            {currentStories.map((st, idx) => {
              const pct =
                idx < activeStoryIndex ? 100 : idx === activeStoryIndex ? progress : 0;
              return (
                <View key={st._id} style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${pct}%` }]} />
                </View>
              );
            })}
          </View>

          <View style={styles.authorRow}>
            <View style={styles.authorLeft}>
              <Avatar
                uri={author?.avatar}
                name={author?.fullName || 'User'}
                size={38}
                ringColor="#F09DAF"
              />
              <View>
                <Text style={styles.authorName} numberOfLines={1}>
                  {isOwner ? 'My Story' : author?.fullName || 'User'}
                </Text>
                <Text style={styles.storyTime}>
                  {formatStoryTime(currentStory.createdAt)}
                </Text>
              </View>
            </View>

            <View style={styles.controlsRight}>
              {currentStory.type === 'video' && (
                <TouchableOpacity
                  onPress={() => setIsMuted((m) => !m)}
                  style={styles.iconBtn}
                >
                  {isMuted ? (
                    <VolumeX size={18} color="#FFFFFF" />
                  ) : (
                    <Volume2 size={18} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => setIsPaused((p) => !p)}
                style={styles.iconBtn}
              >
                {isPaused ? (
                  <Play size={18} color="#FFFFFF" />
                ) : (
                  <Pause size={18} color="#FFFFFF" />
                )}
              </TouchableOpacity>
              {isOwner && (
                <TouchableOpacity
                  onPress={handleDelete}
                  disabled={isDeleting}
                  style={styles.iconBtn}
                >
                  <Trash2 size={18} color="#FDA4AF" />
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={closeStoryViewer} style={styles.iconBtn}>
                <X size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Bottom Caption & Viewers Footer */}
        <View style={styles.bottomOverlay} pointerEvents="box-none">
          {Boolean(currentStory.caption) && (
            <View style={styles.captionPill}>
              <Text style={styles.captionText}>{currentStory.caption}</Text>
            </View>
          )}

          {isOwner && (
            <TouchableOpacity
              onPress={handleOpenViewers}
              style={styles.viewersBtn}
            >
              <Eye size={18} color="#FFFFFF" />
              <Text style={styles.viewersBtnText}>
                {currentStory.viewers?.length || 0} views
              </Text>
              <ChevronUp size={16} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0508',
  },
  stage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullMedia: {
    width: '100%',
    height: '100%',
  },
  textStoryStage: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  textStoryBody: {
    color: '#FFFFFF',
    fontSize: 30,
    textAlign: 'center',
    lineHeight: 40,
  },
  linkCard: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 24,
    padding: 22,
    width: '90%',
    alignItems: 'center',
    gap: 8,
  },
  linkIconBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FCE7EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkCardTitle: {
    color: '#2D151D',
    fontSize: 18,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
    textAlign: 'center',
  },
  linkCardUrl: {
    color: '#C24A68',
    fontSize: 13,
    fontFamily: FONTS.handwriting,
  },
  visitPill: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#C24A68',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
  },
  visitPillText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  topOverlay: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 32,
    left: 12,
    right: 12,
    gap: 12,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 4,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  authorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  authorName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  storyTime: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    fontFamily: FONTS.handwriting,
  },
  controlsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    padding: 8,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 38 : 24,
    left: 16,
    right: 16,
    alignItems: 'center',
    gap: 12,
  },
  captionPill: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    maxWidth: '94%',
  },
  captionText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: FONTS.handwriting,
    textAlign: 'center',
  },
  viewersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(194, 74, 104, 0.85)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
  },
  viewersBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
});
