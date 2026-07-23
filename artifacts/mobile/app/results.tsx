import React, { useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue, useAnimatedStyle, withDelay, withSpring, withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import RaceButton from '@/components/RaceButton';

function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const ms = Math.floor((s % 1) * 100);
  return `${m}:${sec.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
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
  }>();

  const position = parseInt(params.position ?? '1', 10);
  const totalTime = parseFloat(params.totalTime ?? '0');
  const lapTimes: number[] = JSON.parse(params.lapTimes ?? '[]');
  const creditsEarned = parseInt(params.creditsEarned ?? '0', 10);
  const xpEarned = parseInt(params.xpEarned ?? '0', 10);
  const bestLap = lapTimes.length > 0 ? Math.min(...lapTimes) : 0;

  const posAnim = useSharedValue(0);
  const rewardAnim = useSharedValue(0);

  const topInset = Platform.OS === 'web' ? 67 : insets.top;
  const bottomInset = Platform.OS === 'web' ? 34 : insets.bottom;

  useEffect(() => {
    if (position <= 3) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    posAnim.value = withDelay(200, withSpring(1, { damping: 10, stiffness: 100 }));
    rewardAnim.value = withDelay(600, withSpring(1, { damping: 12, stiffness: 80 }));
  }, []);

  const posStyle = useAnimatedStyle(() => ({
    transform: [{ scale: posAnim.value }],
    opacity: posAnim.value,
  }));

  const rewardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - rewardAnim.value) * 20 }],
    opacity: rewardAnim.value,
  }));

  const positionColors = [colors.gold, colors.silver, colors.bronze];
  const positionColor = position <= 3 ? positionColors[position - 1] : colors.mutedForeground;

  const positionLabels = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH'];
  const posLabel = positionLabels[Math.min(position - 1, positionLabels.length - 1)];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top accent */}
      <View style={[styles.accent, {
        backgroundColor: positionColor,
        top: topInset,
      }]} />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topInset + 20, paddingBottom: bottomInset + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Position */}
        <Animated.View style={[styles.posBlock, posStyle]}>
          <Text style={[styles.posLabel, { color: positionColor }]}>{posLabel}</Text>
          <Text style={[styles.finishText, { color: colors.mutedForeground }]}>
            {position === 1 ? 'VICTORY' : position <= 3 ? 'PODIUM' : 'RACE COMPLETE'}
          </Text>
        </Animated.View>

        {/* Time stats */}
        <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <StatRow label="Race Time" value={formatTime(totalTime)} large colors={colors} />
          <StatRow label="Best Lap" value={formatTime(bestLap)} colors={colors} />
          {lapTimes.map((lt, i) => (
            <StatRow
              key={i}
              label={`Lap ${i + 1}`}
              value={formatTime(lt)}
              highlight={lt === bestLap}
              colors={colors}
            />
          ))}
        </View>

        {/* Rewards */}
        <Animated.View style={[styles.rewardCard, { backgroundColor: colors.card, borderColor: colors.border }, rewardStyle]}>
          <Text style={[styles.rewardTitle, { color: colors.mutedForeground }]}>REWARDS</Text>
          <View style={styles.rewardRow}>
            <View style={styles.rewardItem}>
              <MaterialCommunityIcons name="currency-usd" size={28} color={colors.gold} />
              <Text style={[styles.rewardValue, { color: colors.gold }]}>
                +{creditsEarned.toLocaleString()}
              </Text>
              <Text style={[styles.rewardLabel, { color: colors.mutedForeground }]}>CREDITS</Text>
            </View>
            <View style={[styles.rewardDivider, { backgroundColor: colors.border }]} />
            <View style={styles.rewardItem}>
              <MaterialCommunityIcons name="star-circle" size={28} color={colors.accent} />
              <Text style={[styles.rewardValue, { color: colors.accent }]}>
                +{xpEarned.toLocaleString()}
              </Text>
              <Text style={[styles.rewardLabel, { color: colors.mutedForeground }]}>XP</Text>
            </View>
          </View>
        </Animated.View>

        {/* Actions */}
        <View style={styles.actions}>
          <RaceButton
            title="RACE AGAIN"
            onPress={() => router.back()}
            variant="primary"
            size="lg"
            fullWidth
          />
          <RaceButton
            title="MAIN MENU"
            onPress={() => router.replace('/')}
            variant="ghost"
            size="lg"
            fullWidth
          />
        </View>
      </ScrollView>
    </View>
  );
}

function StatRow({
  label, value, large, highlight, colors,
}: { label: string; value: string; large?: boolean; highlight?: boolean; colors: any }) {
  return (
    <View style={[styles.statRow, { borderBottomColor: colors.border }]}>
      <Text style={[styles.statKey, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[
        styles.statVal,
        { color: highlight ? colors.gold : large ? colors.foreground : colors.secondaryForeground },
        large && styles.statValLarge,
      ]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  accent: {
    position: 'absolute',
    left: 0, right: 0,
    height: 3,
    zIndex: 10,
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: 24,
    gap: 16,
  },
  posBlock: {
    alignItems: 'center',
    marginBottom: 8,
  },
  posLabel: {
    fontSize: 80,
    fontFamily: 'Exo2_900Black',
    lineHeight: 80,
  },
  finishText: {
    fontSize: 14,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 5,
    marginTop: 4,
  },
  statCard: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  statKey: {
    fontSize: 11,
    fontFamily: 'Exo2_600SemiBold',
    letterSpacing: 0.5,
  },
  statVal: {
    fontSize: 14,
    fontFamily: 'Exo2_700Bold',
  },
  statValLarge: {
    fontSize: 20,
    fontFamily: 'Exo2_900Black',
  },
  rewardCard: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 10,
    padding: 16,
  },
  rewardTitle: {
    fontSize: 10,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: 12,
  },
  rewardRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
  },
  rewardItem: {
    alignItems: 'center',
    gap: 4,
  },
  rewardValue: {
    fontSize: 24,
    fontFamily: 'Exo2_900Black',
  },
  rewardLabel: {
    fontSize: 10,
    fontFamily: 'Exo2_600SemiBold',
    letterSpacing: 1,
  },
  rewardDivider: {
    width: 1,
    height: 60,
  },
  actions: {
    width: '100%',
    gap: 8,
  },
});
