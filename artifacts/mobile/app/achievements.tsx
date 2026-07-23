import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '@/hooks/useColors';
import { useGame } from '@/context/GameContext';
import { ACHIEVEMENTS, AchievementDef } from '@/constants/achievements';

function AchCard({
  def, unlocked, colors,
}: { def: AchievementDef; unlocked: boolean; colors: any }) {
  return (
    <View
      style={[
        styles.achCard,
        {
          backgroundColor: unlocked ? colors.secondary : colors.card,
          borderColor: unlocked ? colors.gold : colors.border,
          opacity: unlocked ? 1 : 0.5,
        },
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: unlocked ? colors.gold + '22' : colors.muted }]}>
        <MaterialCommunityIcons
          name={def.icon as any}
          size={22}
          color={unlocked ? colors.gold : colors.mutedForeground}
        />
        {unlocked && (
          <View style={[styles.checkDot, { backgroundColor: colors.success }]}>
            <Ionicons name="checkmark" size={8} color="#fff" />
          </View>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.achTitle, { color: unlocked ? colors.foreground : colors.mutedForeground }]}>
          {def.secret && !unlocked ? '???' : def.title}
        </Text>
        <Text style={[styles.achDesc, { color: colors.mutedForeground }]}>
          {def.secret && !unlocked ? 'Secret achievement' : def.description}
        </Text>
      </View>
      {unlocked && (
        <View style={styles.rewards}>
          {def.creditReward > 0 && (
            <Text style={[styles.rewardChip, { color: colors.gold }]}>+{def.creditReward}💰</Text>
          )}
          {def.xpReward > 0 && (
            <Text style={[styles.rewardChip, { color: colors.accent }]}>+{def.xpReward}XP</Text>
          )}
        </View>
      )}
    </View>
  );
}

export default function AchievementsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { progress } = useGame();

  const topInset = Platform.OS === 'web' ? 67 : insets.top;
  const bottomInset = Platform.OS === 'web' ? 34 : insets.bottom;

  const unlockedSet = new Set(progress.achievements);
  const unlockedCount = progress.achievements.length;
  const total = ACHIEVEMENTS.length;
  const pct = Math.round((unlockedCount / total) * 100);

  // Group by category
  const groups: Record<string, AchievementDef[]> = {};
  for (const def of ACHIEVEMENTS) {
    let cat = 'General';
    if (def.id.startsWith('first_') || def.id.startsWith('win_') || def.id.startsWith('races_') || def.id.startsWith('podium')) cat = 'Racing';
    else if (def.id.startsWith('speed_')) cat = 'Speed';
    else if (def.id.startsWith('drift_') || def.id === 'first_drift') cat = 'Drift';
    else if (def.id.startsWith('drag')) cat = 'Drag';
    else if (def.id.startsWith('career_')) cat = 'Career';
    else if (def.id.startsWith('own_')) cat = 'Collection';
    else if (def.id.startsWith('max_') || def.id.includes('upgrade') || def.id.startsWith('fully') || def.id === 'mechanic' || def.id === 'tuner') cat = 'Upgrades';
    else if (def.id.startsWith('level_')) cat = 'Progression';
    else if (def.id.startsWith('daily_')) cat = 'Daily';
    else if (def.secret) cat = 'Secret';
    if (!groups[cat]) groups[cat] = [];
    groups[cat].push(def);
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topInset + 4, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>ACHIEVEMENTS</Text>
        <View style={[styles.countBadge, { backgroundColor: colors.secondary, borderColor: colors.border }]}>
          <Text style={[styles.countText, { color: colors.gold }]}>
            {unlockedCount}/{total}
          </Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={[styles.progressWrap, { borderBottomColor: colors.border }]}>
        <LinearGradient
          colors={[colors.primary, colors.accent]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.progressBar, { width: `${pct}%` as any }]}
        />
        <Text style={[styles.progressLabel, { color: colors.mutedForeground }]}>
          {pct}% Complete
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {Object.entries(groups).map(([cat, defs]) => {
          const catUnlocked = defs.filter(d => unlockedSet.has(d.id)).length;
          return (
            <View key={cat} style={styles.group}>
              <View style={styles.groupHeader}>
                <Text style={[styles.groupTitle, { color: colors.mutedForeground }]}>{cat.toUpperCase()}</Text>
                <Text style={[styles.groupCount, { color: colors.mutedForeground }]}>
                  {catUnlocked}/{defs.length}
                </Text>
              </View>
              {defs.map(def => (
                <AchCard key={def.id} def={def} unlocked={unlockedSet.has(def.id)} colors={colors} />
              ))}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1,
  },
  headerTitle: {
    flex: 1, fontSize: 16, fontFamily: 'Exo2_900Black', letterSpacing: 3,
  },
  countBadge: {
    borderWidth: 1, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 2,
  },
  countText: { fontSize: 11, fontFamily: 'Exo2_700Bold' },
  progressWrap: {
    height: 24, backgroundColor: 'rgba(255,255,255,0.05)',
    borderBottomWidth: 1, justifyContent: 'center', overflow: 'hidden',
  },
  progressBar: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  progressLabel: {
    fontSize: 10, fontFamily: 'Exo2_700Bold', letterSpacing: 1,
    textAlign: 'center', zIndex: 1,
  },
  content: { paddingHorizontal: 12, paddingTop: 12, gap: 16 },
  group: { gap: 6 },
  groupHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 2, marginBottom: 2,
  },
  groupTitle: { fontSize: 9, fontFamily: 'Exo2_700Bold', letterSpacing: 2 },
  groupCount: { fontSize: 9, fontFamily: 'Exo2_400Regular' },
  achCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderWidth: 1, borderRadius: 8, padding: 12,
  },
  iconWrap: {
    width: 40, height: 40, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
    position: 'relative',
  },
  checkDot: {
    position: 'absolute', bottom: -2, right: -2,
    width: 14, height: 14, borderRadius: 7,
    alignItems: 'center', justifyContent: 'center',
  },
  achTitle: { fontSize: 13, fontFamily: 'Exo2_700Bold', marginBottom: 2 },
  achDesc: { fontSize: 10, fontFamily: 'Exo2_400Regular' },
  rewards: { alignItems: 'flex-end', gap: 3 },
  rewardChip: { fontSize: 10, fontFamily: 'Exo2_700Bold' },
});
