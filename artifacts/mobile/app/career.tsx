import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useGame } from '@/context/GameContext';
import { CAREER_RACES, Difficulty } from '@/game/types';
import { TRACKS } from '@/constants/tracks';
import RaceButton from '@/components/RaceButton';

const CUP_COLORS: Record<string, string> = {
  'Rookie Cup': '#00CC66',
  'Amateur Cup': '#FFBB00',
  'Pro Cup': '#FF6600',
  'Elite Cup': '#E8002D',
};

const DIFF_COLORS: Record<Difficulty, string> = {
  easy: '#00CC66',
  medium: '#FFBB00',
  hard: '#FF6600',
  expert: '#E8002D',
};

export default function CareerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { progress } = useGame();

  const topInset = Platform.OS === 'web' ? 67 : insets.top;
  const bottomInset = Platform.OS === 'web' ? 34 : insets.bottom;

  const cups = ['Rookie Cup', 'Amateur Cup', 'Pro Cup', 'Elite Cup'];

  const isRaceUnlocked = (raceId: string) => {
    const race = CAREER_RACES.find(r => r.id === raceId);
    if (!race) return false;
    if (!race.unlockRaceId) return true;
    return !!progress.careerProgress[race.unlockRaceId];
  };

  const totalRaces = CAREER_RACES.length;
  const completedRaces = Object.keys(progress.careerProgress).length;
  const progressPct = totalRaces > 0 ? completedRaces / totalRaces : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topInset + 4, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <View style={{ flex: 1, paddingLeft: 12 }}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>CAREER MODE</Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
            {completedRaces} / {totalRaces} races completed
          </Text>
        </View>
        <View style={[styles.progressCircle, { borderColor: colors.primary }]}>
          <Text style={[styles.progressPct, { color: colors.primary }]}>
            {Math.round(progressPct * 100)}%
          </Text>
        </View>
      </View>

      {/* Overall progress bar */}
      <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
        <View style={[styles.progressFill, {
          width: `${progressPct * 100}%` as any,
          backgroundColor: colors.primary,
        }]} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset + 16 }]}
      >
        {cups.map(cup => {
          const cupRaces = CAREER_RACES.filter(r => r.cup === cup);
          const cupCompleted = cupRaces.every(r => !!progress.careerProgress[r.id]);
          const cupColor = CUP_COLORS[cup];

          return (
            <View key={cup} style={styles.cupSection}>
              {/* Cup header */}
              <View style={styles.cupHeader}>
                <View style={[styles.cupIcon, { backgroundColor: cupColor + '22', borderColor: cupColor }]}>
                  <MaterialCommunityIcons name="trophy" size={18} color={cupColor} />
                </View>
                <Text style={[styles.cupName, { color: cupCompleted ? cupColor : colors.foreground }]}>
                  {cup}
                </Text>
                {cupCompleted && (
                  <View style={[styles.completedBadge, { backgroundColor: cupColor + '22', borderColor: cupColor }]}>
                    <Text style={[styles.completedText, { color: cupColor }]}>COMPLETE</Text>
                  </View>
                )}
              </View>

              {/* Races */}
              <View style={styles.raceGrid}>
                {cupRaces.map((race, i) => {
                  const track = TRACKS.find(t => t.id === race.trackId);
                  const unlocked = isRaceUnlocked(race.id);
                  const completed = !!progress.careerProgress[race.id];
                  const diffColor = DIFF_COLORS[race.difficulty];

                  return (
                    <View
                      key={race.id}
                      style={[
                        styles.raceCard,
                        {
                          backgroundColor: colors.card,
                          borderColor: completed ? colors.success : unlocked ? colors.border : colors.border,
                          opacity: unlocked ? 1 : 0.45,
                        },
                      ]}
                    >
                      {/* Number */}
                      <View style={[styles.raceNum, { backgroundColor: completed ? colors.success + '33' : colors.secondary }]}>
                        {completed ? (
                          <Ionicons name="checkmark" size={14} color={colors.success} />
                        ) : (
                          <Text style={[styles.raceNumText, { color: unlocked ? colors.foreground : colors.mutedForeground }]}>
                            {i + 1}
                          </Text>
                        )}
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text style={[styles.raceName, { color: colors.foreground }]}>{race.name}</Text>
                        <Text style={[styles.raceTrack, { color: colors.mutedForeground }]}>
                          {track?.name ?? race.trackId} • {race.laps} laps
                        </Text>
                        <View style={styles.raceTagRow}>
                          <View style={[styles.diffTag, { borderColor: diffColor }]}>
                            <Text style={[styles.diffTagText, { color: diffColor }]}>
                              {race.difficulty.toUpperCase()}
                            </Text>
                          </View>
                          <Text style={[styles.rewardTag, { color: colors.gold }]}>
                            +{race.rewards.credits.toLocaleString()}
                          </Text>
                        </View>
                      </View>

                      {unlocked && !completed && (
                        <TouchableOpacity
                          onPress={() => router.push({
                            pathname: '/game',
                            params: {
                              trackId: race.trackId,
                              difficulty: race.difficulty,
                              weather: 'sunny',
                              laps: String(race.laps),
                              opponents: String(race.opponents),
                              mode: 'career',
                              raceId: race.id,
                            },
                          })}
                          style={[styles.racePlayBtn, { backgroundColor: colors.primary }]}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="play" size={14} color="#fff" />
                        </TouchableOpacity>
                      )}

                      {!unlocked && (
                        <Ionicons name="lock-closed" size={16} color={colors.mutedForeground} />
                      )}
                    </View>
                  );
                })}
              </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 16, fontFamily: 'Exo2_900Black', letterSpacing: 3 },
  headerSub: { fontSize: 11, fontFamily: 'Exo2_400Regular', marginTop: 2 },
  progressCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressPct: { fontSize: 12, fontFamily: 'Exo2_700Bold' },
  progressBar: { height: 2 },
  progressFill: { height: '100%' },
  content: { padding: 14 },
  cupSection: { marginBottom: 20 },
  cupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  cupIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cupName: { fontSize: 14, fontFamily: 'Exo2_700Bold', letterSpacing: 1, flex: 1 },
  completedBadge: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  completedText: { fontSize: 9, fontFamily: 'Exo2_700Bold', letterSpacing: 0.5 },
  raceGrid: { gap: 6 },
  raceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    gap: 10,
  },
  raceNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  raceNumText: { fontSize: 12, fontFamily: 'Exo2_700Bold' },
  raceName: { fontSize: 13, fontFamily: 'Exo2_700Bold', marginBottom: 2 },
  raceTrack: { fontSize: 10, fontFamily: 'Exo2_400Regular', marginBottom: 4 },
  raceTagRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  diffTag: {
    borderWidth: 1,
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  diffTagText: { fontSize: 9, fontFamily: 'Exo2_700Bold', letterSpacing: 0.5 },
  rewardTag: { fontSize: 11, fontFamily: 'Exo2_700Bold' },
  racePlayBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
