import React, { useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue, useAnimatedStyle, withDelay, withSpring, withTiming, withSequence,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { ACHIEVEMENTS, getAchievementById } from '@/constants/achievements';
import { GameMode } from '@/game/types';

function formatTime(s: number): string {
  if (!s || s <= 0) return '--:--.--';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const ms = Math.floor((s % 1) * 100);
  return `${m}:${sec.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}

function formatScore(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return Math.floor(n).toString();
}

function StatRow({ label, value, large, accent, colors }: any) {
  return (
    <View style={styles.statRow}>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[large ? styles.statValLarge : styles.statVal, { color: accent ?? colors.foreground }]}>{value}</Text>
    </View>
  );
}

function AchievementBanner({ id, colors }: { id: string; colors: any }) {
  const def = getAchievementById(id);
  if (!def) return null;
  const anim = useSharedValue(0);
  useEffect(() => {
    anim.value = withDelay(300, withSpring(1, { damping: 12 }));
  }, []);
  const style = useAnimatedStyle(() => ({
    opacity: anim.value,
    transform: [{ scale: anim.value }],
  }));
  return (
    <Animated.View style={[styles.achBanner, { backgroundColor: colors.card, borderColor: colors.gold }, style]}>
      <MaterialCommunityIcons name={def.icon as any} size={20} color={colors.gold} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.achTitle, { color: colors.gold }]}>🏆 Achievement Unlocked!</Text>
        <Text style={[styles.achName, { color: colors.foreground }]}>{def.title}</Text>
      </View>
    </Animated.View>
  );
}

export default function ResultsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const params = useLocalSearchParams<{
    position?: string;
    totalTime?: string;
    lapTimes?: string;
    creditsEarned?: string;
    xpEarned?: string;
    totalLaps?: string;
    mode?: string;
    driftScore?: string;
    topSpeed?: string;
    dragTime?: string;
    newAchievements?: string;
  }>();

  const position = parseInt(params.position ?? '1', 10);
  const totalTime = parseFloat(params.totalTime ?? '0');
  const lapTimes: number[] = JSON.parse(params.lapTimes ?? '[]');
  const creditsEarned = parseInt(params.creditsEarned ?? '0', 10);
  const xpEarned = parseInt(params.xpEarned ?? '0', 10);
  const mode = (params.mode ?? 'quickrace') as GameMode;
  const driftScore = parseFloat(params.driftScore ?? '0');
  const topSpeed = parseFloat(params.topSpeed ?? '0');
  const dragTime = parseFloat(params.dragTime ?? '0');
  const newAchievements: string[] = JSON.parse(params.newAchievements ?? '[]');
  const bestLap = lapTimes.length > 0 ? Math.min(...lapTimes) : 0;

  const posAnim = useSharedValue(0);
  const rewardAnim = useSharedValue(0);

  const topInset = Platform.OS === 'web' ? 67 : insets.top;
  const bottomInset = Platform.OS === 'web' ? 34 : insets.bottom;

  useEffect(() => {
    if (position === 1 || mode === 'drift' || mode === 'drag') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (position <= 3) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    posAnim.value = withDelay(200, withSpring(1, { damping: 10, stiffness: 100 }));
    rewardAnim.value = withDelay(700, withSpring(1, { damping: 12, stiffness: 80 }));
  }, []);

  const posStyle = useAnimatedStyle(() => ({
    transform: [{ scale: posAnim.value }],
    opacity: posAnim.value,
  }));

  const rewardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - rewardAnim.value) * 24 }],
    opacity: rewardAnim.value,
  }));

  const positionColors = [colors.gold, colors.silver, colors.bronze];
  const positionColor = mode === 'drift' || mode === 'drag'
    ? colors.accent
    : position <= 3 ? positionColors[position - 1] : colors.mutedForeground;

  const modeLabels: Record<GameMode, string> = {
    quickrace: 'QUICK RACE', career: 'CAREER', timetrial: 'TIME TRIAL',
    freedrive: 'FREE DRIVE', drift: 'DRIFT CHALLENGE', drag: 'DRAG RACE', practice: 'PRACTICE',
  };

  // Mode-specific header
  const headerLabel = mode === 'drift'
    ? 'DRIFT COMPLETE'
    : mode === 'drag'
    ? 'RACE COMPLETE'
    : mode === 'timetrial'
    ? 'TIME TRIAL'
    : position === 1 ? 'VICTORY!'
    : position <= 3 ? 'PODIUM'
    : 'RACE COMPLETE';

  const positionLabels = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH'];
  const posLabel = positionLabels[Math.min(position - 1, positionLabels.length - 1)];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top accent */}
      <LinearGradient
        colors={[positionColor, 'transparent']}
        style={[styles.topGradient, { top: topInset }]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topInset + 12, paddingBottom: bottomInset + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Mode label */}
        <Text style={[styles.modeLabel, { color: colors.mutedForeground }]}>
          {modeLabels[mode]}
        </Text>

        {/* Main result */}
        <Animated.View style={[styles.posBlock, posStyle]}>
          {mode === 'drift' ? (
            <>
              <Text style={[styles.driftScoreMain, { color: colors.accent }]}>
                {formatScore(driftScore)}
              </Text>
              <Text style={[styles.finishText, { color: colors.mutedForeground }]}>DRIFT SCORE</Text>
            </>
          ) : mode === 'drag' ? (
            <>
              <Text style={[styles.posLabel, { color: positionColor }]}>
                {formatTime(dragTime)}
              </Text>
              <Text style={[styles.finishText, { color: colors.mutedForeground }]}>QUARTER MILE</Text>
            </>
          ) : (
            <>
              <Text style={[styles.posLabel, { color: positionColor }]}>{posLabel}</Text>
              <Text style={[styles.finishText, { color: colors.mutedForeground }]}>{headerLabel}</Text>
            </>
          )}
        </Animated.View>

        {/* Stats card */}
        <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {mode === 'drift' ? (
            <>
              <StatRow label="Total Score" value={formatScore(driftScore)} large colors={colors} />
              {topSpeed > 0 && <StatRow label="Top Speed" value={`${Math.round(topSpeed)} km/h`} colors={colors} />}
              <StatRow label="Session Time" value={formatTime(totalTime)} colors={colors} />
            </>
          ) : mode === 'drag' ? (
            <>
              <StatRow label="Quarter Mile" value={formatTime(dragTime)} large colors={colors} accent={colors.accent} />
              {topSpeed > 0 && <StatRow label="Top Speed" value={`${Math.round(topSpeed)} km/h`} colors={colors} accent={colors.warning} />}
              <StatRow label="Elapsed Time" value={formatTime(totalTime)} colors={colors} />
            </>
          ) : mode === 'timetrial' ? (
            <>
              <StatRow label="Best Lap" value={formatTime(bestLap)} large colors={colors} accent={colors.gold} />
              {lapTimes.map((lt, i) => (
                <StatRow
                  key={i}
                  label={`Lap ${i + 1}`}
                  value={formatTime(lt)}
                  colors={colors}
                  accent={lt === bestLap && lapTimes.length > 1 ? colors.gold : undefined}
                />
              ))}
              {topSpeed > 0 && <StatRow label="Top Speed" value={`${Math.round(topSpeed)} km/h`} colors={colors} />}
            </>
          ) : (
            <>
              <StatRow label="Race Time" value={formatTime(totalTime)} large colors={colors} />
              {bestLap > 0 && <StatRow label="Best Lap" value={formatTime(bestLap)} colors={colors} accent={colors.gold} />}
              {lapTimes.map((lt, i) => (
                <StatRow
                  key={i}
                  label={`Lap ${i + 1}`}
                  value={formatTime(lt)}
                  colors={colors}
                  accent={lt === bestLap && lapTimes.length > 1 ? colors.gold : undefined}
                />
              ))}
              {topSpeed > 0 && <StatRow label="Top Speed" value={`${Math.round(topSpeed)} km/h`} colors={colors} />}
            </>
          )}
        </View>

        {/* Rewards */}
        <Animated.View
          style={[styles.rewardCard, { backgroundColor: colors.card, borderColor: colors.border }, rewardStyle]}
        >
          <Text style={[styles.rewardTitle, { color: colors.mutedForeground }]}>REWARDS EARNED</Text>
          <View style={styles.rewardRow}>
            <View style={styles.rewardItem}>
              <MaterialCommunityIcons name="cash" size={22} color={colors.gold} />
              <Text style={[styles.rewardValue, { color: colors.gold }]}>
                +{creditsEarned.toLocaleString()}
              </Text>
              <Text style={[styles.rewardLabel, { color: colors.mutedForeground }]}>CREDITS</Text>
            </View>
            <View style={[styles.rewardDivider, { backgroundColor: colors.border }]} />
            <View style={styles.rewardItem}>
              <MaterialCommunityIcons name="star" size={22} color={colors.accent} />
              <Text style={[styles.rewardValue, { color: colors.accent }]}>+{xpEarned}</Text>
              <Text style={[styles.rewardLabel, { color: colors.mutedForeground }]}>XP</Text>
            </View>
          </View>
        </Animated.View>

        {/* Achievement banners */}
        {newAchievements.length > 0 && (
          <View style={styles.achList}>
            {newAchievements.map(id => (
              <AchievementBanner key={id} id={id} colors={colors} />
            ))}
          </View>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={() => router.replace('/race-setup')}
            style={[styles.actionBtn, { backgroundColor: colors.primary }]}
            activeOpacity={0.85}
          >
            <Ionicons name="refresh" size={18} color="#fff" />
            <Text style={[styles.actionBtnText, { color: '#fff' }]}>RACE AGAIN</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.replace('/garage')}
            style={[styles.actionBtn, { backgroundColor: colors.secondary, borderColor: colors.border, borderWidth: 1 }]}
            activeOpacity={0.85}
          >
            <MaterialCommunityIcons name="garage" size={18} color={colors.foreground} />
            <Text style={[styles.actionBtnText, { color: colors.foreground }]}>GARAGE</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.replace('/')}
            style={[styles.actionBtn, { backgroundColor: colors.secondary, borderColor: colors.border, borderWidth: 1 }]}
            activeOpacity={0.85}
          >
            <Ionicons name="home" size={18} color={colors.foreground} />
            <Text style={[styles.actionBtnText, { color: colors.foreground }]}>MAIN MENU</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topGradient: {
    position: 'absolute', left: 0, right: 0, height: 3,
  },
  content: {
    alignItems: 'center', paddingHorizontal: 20, gap: 14,
  },
  modeLabel: {
    fontSize: 10, fontFamily: 'Exo2_700Bold', letterSpacing: 3,
  },
  posBlock: { alignItems: 'center', paddingVertical: 12 },
  posLabel: { fontSize: 56, fontFamily: 'Exo2_900Black', letterSpacing: 2 },
  driftScoreMain: { fontSize: 48, fontFamily: 'Exo2_900Black', letterSpacing: 1 },
  finishText: { fontSize: 12, fontFamily: 'Exo2_700Bold', letterSpacing: 3, marginTop: 4 },
  statCard: {
    width: '100%', borderWidth: 1, borderRadius: 10, padding: 16, gap: 8,
  },
  statRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 4,
  },
  statLabel: { fontSize: 11, fontFamily: 'Exo2_400Regular', letterSpacing: 0.5 },
  statVal: { fontSize: 14, fontFamily: 'Exo2_700Bold' },
  statValLarge: { fontSize: 20, fontFamily: 'Exo2_900Black' },
  rewardCard: {
    width: '100%', borderWidth: 1, borderRadius: 10, padding: 16,
  },
  rewardTitle: {
    fontSize: 10, fontFamily: 'Exo2_700Bold', letterSpacing: 2, textAlign: 'center', marginBottom: 12,
  },
  rewardRow: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  rewardItem: { alignItems: 'center', gap: 4 },
  rewardValue: { fontSize: 24, fontFamily: 'Exo2_900Black' },
  rewardLabel: { fontSize: 10, fontFamily: 'Exo2_600SemiBold', letterSpacing: 1 },
  rewardDivider: { width: 1, height: 60 },
  achList: { width: '100%', gap: 8 },
  achBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderWidth: 1, borderRadius: 8, padding: 12,
  },
  achTitle: { fontSize: 9, fontFamily: 'Exo2_700Bold', letterSpacing: 1 },
  achName: { fontSize: 13, fontFamily: 'Exo2_700Bold' },
  actions: { width: '100%', gap: 8, marginTop: 4 },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 10, paddingVertical: 14, borderRadius: 8,
  },
  actionBtnText: { fontSize: 13, fontFamily: 'Exo2_700Bold', letterSpacing: 1.5 },
});
