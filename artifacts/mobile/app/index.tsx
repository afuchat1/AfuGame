import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Platform, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue, useAnimatedStyle, withRepeat, withTiming,
  withSequence, Easing, withDelay, withSpring,
} from 'react-native-reanimated';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useGame } from '@/context/GameContext';

const { width: SW, height: SH } = Dimensions.get('window');

interface ModeItem {
  icon: string;
  label: string;
  sub: string;
  route: string;
  mode: string;
  accent?: boolean;
  color?: string;
}

const MODES: ModeItem[] = [
  { icon: 'flag-checkered',   label: 'QUICK RACE',   sub: 'Race against AI',       route: '/race-setup', mode: 'quickrace', accent: true },
  { icon: 'trophy',           label: 'CAREER',        sub: 'Cup progression',       route: '/career',     mode: 'career' },
  { icon: 'timer',            label: 'TIME TRIAL',    sub: 'Beat your best lap',    route: '/race-setup', mode: 'timetrial' },
  { icon: 'tire',             label: 'DRIFT',         sub: 'Score drift points',    route: '/race-setup', mode: 'drift', color: '#FF6B00' },
  { icon: 'lightning-bolt',   label: 'DRAG RACE',     sub: 'Quarter mile sprint',   route: '/race-setup', mode: 'drag', color: '#FFD700' },
  { icon: 'map-marker-path',  label: 'FREE DRIVE',    sub: 'Explore the tracks',    route: '/race-setup', mode: 'freedrive' },
  { icon: 'school',           label: 'PRACTICE',      sub: 'No pressure, learn the track', route: '/race-setup', mode: 'practice', color: '#44AAFF' },
];

function ModeCard({ item, index, colors }: { item: ModeItem; index: number; colors: any }) {
  const router = useRouter();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);

  useEffect(() => {
    opacity.value = withDelay(index * 60, withSpring(1));
    translateY.value = withDelay(index * 60, withSpring(0, { damping: 16 }));
  }, []);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
    opacity: opacity.value,
  }));

  const borderColor = item.accent ? colors.primary : (item.color ?? colors.border);
  const bg = item.accent ? colors.primary : colors.secondary;

  return (
    <Animated.View style={[styles.modeCard, cardStyle]}>
      <TouchableOpacity
        onPress={() => {
          scale.value = withSequence(withTiming(0.94, { duration: 70 }), withTiming(1, { duration: 100 }));
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          router.push({ pathname: item.route as any, params: { mode: item.mode } });
        }}
        style={[
          styles.modeCardInner,
          {
            backgroundColor: bg,
            borderColor,
            borderWidth: item.accent ? 0 : 1,
          },
        ]}
        activeOpacity={0.85}
      >
        <MaterialCommunityIcons
          name={item.icon as any}
          size={20}
          color={item.accent ? '#fff' : (item.color ?? colors.foreground)}
        />
        <View style={{ flex: 1 }}>
          <Text style={[styles.modeLabel, { color: item.accent ? '#fff' : colors.foreground }]}>
            {item.label}
          </Text>
          <Text style={[styles.modeSub, { color: item.accent ? 'rgba(255,255,255,0.75)' : colors.mutedForeground }]}>
            {item.sub}
          </Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={14}
          color={item.accent ? 'rgba(255,255,255,0.6)' : colors.mutedForeground}
        />
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function MainMenu() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { progress, isLoaded, claimDailyReward } = useGame();
  const [dailyAvailable, setDailyAvailable] = useState(false);
  const [dailyClaimed, setDailyClaimed] = useState(false);

  const pulseAnim = useSharedValue(1);

  useEffect(() => {
    pulseAnim.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1600, easing: Easing.inOut(Easing.ease) }),
        withTiming(1.0,  { duration: 1600, easing: Easing.inOut(Easing.ease) })
      ),
      -1, false
    );
  }, []);

  useEffect(() => {
    if (isLoaded) {
      const oneDayMs = 86400000;
      setDailyAvailable(Date.now() - progress.lastDailyReward >= oneDayMs);
    }
  }, [isLoaded, progress.lastDailyReward]);

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseAnim.value }],
  }));

  const topInset = Platform.OS === 'web' ? 67 : insets.top;
  const bottomInset = Platform.OS === 'web' ? 34 : insets.bottom;

  const handleDailyReward = () => {
    if (!dailyAvailable || dailyClaimed) return;
    const reward = claimDailyReward();
    if (reward > 0) {
      setDailyAvailable(false);
      setDailyClaimed(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const xpPct = isLoaded
    ? Math.min((progress.xp % (Math.pow(progress.level, 2) * 300)) / (Math.pow(progress.level, 2) * 300) * 100, 100)
    : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Background gradient */}
      <LinearGradient
        colors={['#0E0020', '#070710', '#0A0015']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Red accent bar */}
      <View style={[styles.accentLine, { backgroundColor: colors.primary, top: topInset }]} />

      <View style={[styles.layout, { paddingTop: topInset + 8, paddingBottom: bottomInset + 4 }]}>

        {/* LEFT: Logo + stats */}
        <View style={styles.leftPanel}>
          <Animated.View style={[styles.logoWrap, logoStyle]}>
            <Text style={[styles.logoR, { color: colors.primary }]}>RACE</Text>
            <Text style={[styles.logoX, { color: colors.foreground }]}>X</Text>
          </Animated.View>
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>
            RACING SIMULATOR
          </Text>

          {/* Player stats */}
          {isLoaded && (
            <View style={[styles.statsCard, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
              <View style={styles.statRow}>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>LEVEL</Text>
                <Text style={[styles.statValue, { color: colors.foreground }]}>{progress.level}</Text>
              </View>
              {/* XP bar */}
              <View style={[styles.xpTrack, { backgroundColor: colors.border }]}>
                <View style={[styles.xpFill, { width: `${xpPct}%` as any, backgroundColor: colors.accent }]} />
              </View>
              <Text style={[styles.xpText, { color: colors.mutedForeground }]}>
                {progress.xp.toLocaleString()} XP
              </Text>

              <View style={[styles.divider, { backgroundColor: colors.border }]} />

              <View style={styles.statRow}>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>CREDITS</Text>
                <Text style={[styles.statValue, { color: colors.gold }]}>
                  💰 {progress.credits.toLocaleString()}
                </Text>
              </View>
              <View style={styles.statRow}>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>WINS</Text>
                <Text style={[styles.statValue, { color: colors.foreground }]}>{progress.totalWins}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>RACES</Text>
                <Text style={[styles.statValue, { color: colors.foreground }]}>{progress.totalRaces}</Text>
              </View>
              {progress.topSpeedRecord > 0 && (
                <View style={styles.statRow}>
                  <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>TOP SPEED</Text>
                  <Text style={[styles.statValue, { color: colors.foreground }]}>
                    {Math.round(progress.topSpeedRecord)} km/h
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Daily reward */}
          {dailyAvailable && !dailyClaimed && (
            <TouchableOpacity
              onPress={handleDailyReward}
              style={[styles.dailyBtn, { backgroundColor: colors.gold + '22', borderColor: colors.gold }]}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="gift" size={16} color={colors.gold} />
              <Text style={[styles.dailyText, { color: colors.gold }]}>DAILY REWARD</Text>
            </TouchableOpacity>
          )}
          {dailyClaimed && (
            <View style={[styles.dailyBtn, { borderColor: colors.success }]}>
              <MaterialCommunityIcons name="check-circle" size={16} color={colors.success} />
              <Text style={[styles.dailyText, { color: colors.success }]}>REWARD CLAIMED!</Text>
            </View>
          )}

          {/* Bottom nav */}
          <View style={styles.bottomNav}>
            <TouchableOpacity
              onPress={() => router.push('/garage')}
              style={[styles.navBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
            >
              <MaterialCommunityIcons name="garage" size={18} color={colors.foreground} />
              <Text style={[styles.navLabel, { color: colors.foreground }]}>GARAGE</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/achievements')}
              style={[styles.navBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
            >
              <MaterialCommunityIcons name="trophy" size={18} color={colors.gold} />
              <Text style={[styles.navLabel, { color: colors.foreground }]}>
                TROPHIES{progress.achievements.length > 0 ? ` (${progress.achievements.length})` : ''}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/settings')}
              style={[styles.navBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
            >
              <Ionicons name="settings-outline" size={18} color={colors.foreground} />
              <Text style={[styles.navLabel, { color: colors.foreground }]}>SETTINGS</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* RIGHT: Mode grid */}
        <View style={styles.rightPanel}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>SELECT MODE</Text>
          <View style={styles.modeGrid}>
            {MODES.map((item, i) => (
              <ModeCard key={item.mode} item={item} index={i} colors={colors} />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  accentLine: { position: 'absolute', left: 0, right: 0, height: 2, zIndex: 10 },
  layout: {
    flex: 1, flexDirection: 'row', paddingHorizontal: 12, gap: 12,
  },
  leftPanel: { width: 200, flexDirection: 'column', gap: 8, justifyContent: 'center' },
  logoWrap: { flexDirection: 'row', alignItems: 'baseline', gap: 0 },
  logoR: { fontSize: 36, fontFamily: 'Exo2_900Black', letterSpacing: 2 },
  logoX: { fontSize: 44, fontFamily: 'Exo2_900Black', letterSpacing: 0 },
  tagline: { fontSize: 8, fontFamily: 'Exo2_700Bold', letterSpacing: 4, marginTop: -4, marginBottom: 4 },
  statsCard: {
    borderWidth: 1, borderRadius: 8, padding: 10, gap: 4,
  },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statLabel: { fontSize: 9, fontFamily: 'Exo2_700Bold', letterSpacing: 1 },
  statValue: { fontSize: 12, fontFamily: 'Exo2_700Bold' },
  xpTrack: {
    height: 4, borderRadius: 2, marginVertical: 3, overflow: 'hidden',
  },
  xpFill: { height: '100%', borderRadius: 2 },
  xpText: { fontSize: 9, fontFamily: 'Exo2_400Regular', textAlign: 'right' },
  divider: { height: 1, marginVertical: 4 },
  dailyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6,
  },
  dailyText: { fontSize: 10, fontFamily: 'Exo2_700Bold', letterSpacing: 1 },
  bottomNav: { gap: 4 },
  navBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderWidth: 1, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 7,
  },
  navLabel: { fontSize: 10, fontFamily: 'Exo2_700Bold', letterSpacing: 1 },
  rightPanel: { flex: 1, justifyContent: 'center', gap: 8 },
  sectionLabel: {
    fontSize: 9, fontFamily: 'Exo2_700Bold', letterSpacing: 3, marginBottom: 4,
  },
  modeGrid: { gap: 6 },
  modeCard: {},
  modeCardInner: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 8, paddingHorizontal: 14, paddingVertical: 11,
  },
  modeLabel: { fontSize: 12, fontFamily: 'Exo2_700Bold', letterSpacing: 1 },
  modeSub: { fontSize: 10, fontFamily: 'Exo2_400Regular', marginTop: 1 },
});
