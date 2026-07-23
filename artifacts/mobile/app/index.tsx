import React, { useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Platform, Image, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue, useAnimatedStyle, withRepeat, withTiming, withSequence, Easing,
} from 'react-native-reanimated';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useGame } from '@/context/GameContext';

const { width: SW, height: SH } = Dimensions.get('window');

function MenuItem({
  icon, label, onPress, accent, colors,
}: { icon: any; label: string; onPress: () => void; accent?: boolean; colors: any }) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={style}>
      <TouchableOpacity
        onPress={() => {
          scale.value = withSequence(withTiming(0.93, { duration: 80 }), withTiming(1, { duration: 120 }));
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        style={[
          styles.menuItem,
          {
            backgroundColor: accent ? colors.primary : colors.secondary,
            borderColor: accent ? colors.primary : colors.border,
          },
        ]}
        activeOpacity={0.85}
      >
        <MaterialCommunityIcons name={icon} size={20} color={accent ? '#fff' : colors.foreground} />
        <Text style={[styles.menuLabel, { color: accent ? '#fff' : colors.foreground }]}>{label}</Text>
        <Ionicons name="chevron-forward" size={16} color={accent ? '#ffffff88' : colors.mutedForeground} />
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function MainMenu() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { progress, isLoaded } = useGame();

  const pulseAnim = useSharedValue(1);
  const shimmerAnim = useSharedValue(0);

  useEffect(() => {
    pulseAnim.value = withRepeat(
      withSequence(
        withTiming(1.04, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        withTiming(1.0, { duration: 1800, easing: Easing.inOut(Easing.ease) })
      ),
      -1, false
    );
    shimmerAnim.value = withRepeat(withTiming(1, { duration: 3000 }), -1, false);
  }, []);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseAnim.value }],
  }));

  const levelXpWidth = `${Math.min(progress.xp % 300 / 300 * 100, 100)}%`;

  const topInset = Platform.OS === 'web' ? 67 : insets.top;
  const bottomInset = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>

      {/* Background gradient */}
      <LinearGradient
        colors={['#0E0020', '#070710', '#0A0015']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Red accent line at top */}
      <View style={[styles.accentLine, { backgroundColor: colors.primary, top: topInset }]} />

      <View style={[styles.layout, { paddingTop: topInset + 4, paddingBottom: bottomInset + 4 }]}>

        {/* LEFT: Logo + tagline */}
        <View style={styles.leftPanel}>
          <Animated.View style={logoStyle}>
            <Text style={[styles.logoText, { color: colors.primary }]}>RACE</Text>
            <Text style={[styles.logoTextX, { color: colors.foreground }]}>X</Text>
          </Animated.View>
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
            RACING SIMULATOR
          </Text>

          {/* Player stats */}
          {isLoaded && (
            <View style={[styles.playerCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.playerRow}>
                <View style={[styles.levelBadge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.levelNum}>{progress.level}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.xpRow}>
                    <Text style={[styles.xpLabel, { color: colors.mutedForeground }]}>
                      {progress.xp.toLocaleString()} XP
                    </Text>
                    <Text style={[styles.creditsLabel, { color: colors.gold }]}>
                      {progress.credits.toLocaleString()}
                    </Text>
                    <MaterialCommunityIcons name="currency-usd" size={12} color={colors.gold} />
                  </View>
                  <View style={[styles.xpTrack, { backgroundColor: colors.border }]}>
                    <View style={[styles.xpFill, { width: levelXpWidth as any, backgroundColor: colors.primary }]} />
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* Car preview icon */}
          <View style={[styles.carPreview, { borderColor: colors.border }]}>
            <MaterialCommunityIcons
              name="car-sports"
              size={60}
              color={colors.primary}
              style={{ opacity: 0.85 }}
            />
            <Text style={[styles.carPreviewLabel, { color: colors.mutedForeground }]}>
              {progress.selectedCarId.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* RIGHT: Menu */}
        <View style={styles.rightPanel}>
          <MenuItem
            icon="racing-helmet"
            label="QUICK RACE"
            onPress={() => router.push('/race-setup')}
            accent
            colors={colors}
          />
          <MenuItem
            icon="trophy"
            label="CAREER"
            onPress={() => router.push('/career')}
            colors={colors}
          />
          <MenuItem
            icon="garage"
            label="GARAGE"
            onPress={() => router.push('/garage')}
            colors={colors}
          />
          <MenuItem
            icon="clock-time-five-outline"
            label="TIME TRIAL"
            onPress={() => router.push({ pathname: '/race-setup', params: { mode: 'timetrial' } })}
            colors={colors}
          />
          <MenuItem
            icon="cog"
            label="SETTINGS"
            onPress={() => router.push('/settings')}
            colors={colors}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  accentLine: {
    position: 'absolute',
    left: 0, right: 0,
    height: 2,
    zIndex: 10,
  },
  layout: {
    flex: 1,
    flexDirection: 'row',
    paddingHorizontal: 24,
  },
  leftPanel: {
    flex: 1,
    justifyContent: 'center',
    paddingRight: 20,
  },
  logoText: {
    fontSize: 64,
    fontFamily: 'Exo2_900Black',
    lineHeight: 64,
    letterSpacing: -2,
  },
  logoTextX: {
    fontSize: 64,
    fontFamily: 'Exo2_900Black',
    lineHeight: 64,
    letterSpacing: -2,
    marginTop: -8,
  },
  tagline: {
    fontSize: 11,
    fontFamily: 'Exo2_600SemiBold',
    letterSpacing: 4,
    marginBottom: 20,
  },
  playerCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  levelBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelNum: {
    fontSize: 15,
    fontFamily: 'Exo2_900Black',
    color: '#fff',
  },
  xpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 5,
  },
  xpLabel: { fontSize: 11, fontFamily: 'Exo2_600SemiBold' },
  creditsLabel: { fontSize: 12, fontFamily: 'Exo2_700Bold', marginLeft: 'auto' },
  xpTrack: {
    height: 3,
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  xpFill: { height: '100%', borderRadius: 1.5 },
  carPreview: {
    borderWidth: 1,
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignSelf: 'flex-start',
  },
  carPreviewLabel: {
    fontSize: 9,
    fontFamily: 'Exo2_600SemiBold',
    letterSpacing: 1.5,
    marginTop: 4,
  },
  divider: {
    width: 1,
    marginVertical: 12,
    marginHorizontal: 8,
  },
  rightPanel: {
    flex: 1,
    justifyContent: 'center',
    gap: 6,
    paddingLeft: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  menuLabel: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 1.5,
  },
});
