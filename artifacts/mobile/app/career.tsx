import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useGame } from '@/context/GameContext';
import { CAREER_RACES, CareerRace } from '@/game/types';
import { getTrackById } from '@/constants/tracks';

const CUPS = ['Rookie Cup', 'Amateur Cup', 'Pro Cup', 'Elite Cup'];

const WEATHER_ICONS: Record<string, string> = {
  sunny: 'weather-sunny',
  cloudy: 'weather-cloudy',
  rain: 'weather-rainy',
  heavy_rain: 'weather-pouring',
  fog: 'weather-fog',
  night: 'weather-night',
};

function RaceCard({
  race,
  status,
  locked,
  onStart,
  colors,
}: {
  race: CareerRace;
  status: 'completed' | 'failed' | 'available' | 'locked';
  locked: boolean;
  onStart: () => void;
  colors: any;
}) {
  const track = getTrackById(race.trackId);
  const diffColors: Record<string, string> = {
    easy: colors.success, medium: colors.warning, hard: colors.accent, expert: colors.primary,
  };

  const borderColor =
    status === 'completed' ? colors.success
    : status === 'locked' ? colors.border
    : colors.primary;

  return (
    <View
      style={[
        styles.raceCard,
        {
          backgroundColor: status === 'locked' ? colors.card + 'AA' : colors.card,
          borderColor,
          opacity: status === 'locked' ? 0.55 : 1,
        },
      ]}
    >
      {/* Left: track color swatch */}
      <View
        style={[
          styles.raceTrackSwatch,
          { backgroundColor: track ? `#${track.skyColor.toString(16).padStart(6, '0')}` : '#0A0A14' },
        ]}
      >
        <MaterialCommunityIcons
          name={
            (track?.environment === 'city' ? 'city'
            : track?.environment === 'mountains' ? 'image-filter-hdr'
            : track?.environment === 'circuit' ? 'racing-helmet'
            : 'terrain') as any
          }
          size={20}
          color="#FFFFFF66"
        />
      </View>

      <View style={{ flex: 1, gap: 3 }}>
        <View style={styles.raceHeaderRow}>
          <Text style={[styles.raceName, { color: colors.foreground }]}>{race.name}</Text>
          {status === 'completed' && (
            <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          )}
          {status === 'locked' && (
            <Ionicons name="lock-closed" size={14} color={colors.mutedForeground} />
          )}
        </View>

        <Text style={[styles.raceTrack, { color: colors.mutedForeground }]}>
          {track?.name ?? race.trackId} • {race.laps} laps
          {race.opponents ? ` • ${race.opponents} opponents` : ''}
        </Text>

        <View style={styles.raceTagRow}>
          <View style={[styles.diffBadge, { borderColor: diffColors[race.difficulty] }]}>
            <Text style={[styles.diffText, { color: diffColors[race.difficulty] }]}>
              {race.difficulty.toUpperCase()}
            </Text>
          </View>
          {race.weather && race.weather !== 'sunny' && (
            <MaterialCommunityIcons
              name={WEATHER_ICONS[race.weather] as any}
              size={13}
              color={colors.mutedForeground}
            />
          )}
          <Text style={[styles.rewardText, { color: colors.gold }]}>
            💰 {race.rewards.credits.toLocaleString()}
          </Text>
          <Text style={[styles.rewardText, { color: colors.accent }]}>
            ⭐ {race.rewards.xp}
          </Text>
        </View>
      </View>

      {!locked && status !== 'completed' && (
        <TouchableOpacity
          onPress={onStart}
          style={[styles.startBtn, { backgroundColor: colors.primary }]}
          activeOpacity={0.85}
        >
          <Text style={styles.startBtnText}>RACE</Text>
        </TouchableOpacity>
      )}

      {status === 'completed' && (
        <TouchableOpacity
          onPress={onStart}
          style={[styles.startBtn, { backgroundColor: colors.secondary, borderColor: colors.success, borderWidth: 1 }]}
          activeOpacity={0.85}
        >
          <Text style={[styles.startBtnText, { color: colors.success }]}>RETRY</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function CareerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { progress } = useGame();
  const [activeCup, setActiveCup] = useState(0);

  const topInset = Platform.OS === 'web' ? 67 : insets.top;
  const bottomInset = Platform.OS === 'web' ? 34 : insets.bottom;

  const racesInCup = CAREER_RACES.filter(r => r.cup === CUPS[activeCup]);

  const getRaceStatus = (race: CareerRace): 'completed' | 'failed' | 'available' | 'locked' => {
    const progressEntry = progress.careerProgress[race.id];
    if (progressEntry === 'completed') return 'completed';
    if (progressEntry === 'failed') return 'failed';
    if (race.unlockRaceId && progress.careerProgress[race.unlockRaceId] !== 'completed') return 'locked';
    return 'available';
  };

  const getCupProgress = (cup: string) => {
    const races = CAREER_RACES.filter(r => r.cup === cup);
    const completed = races.filter(r => progress.careerProgress[r.id] === 'completed').length;
    return { completed, total: races.length };
  };

  const handleStartRace = (race: CareerRace) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({
      pathname: '/game',
      params: {
        raceId: race.id,
        mode: 'career',
        trackId: race.trackId,
        difficulty: race.difficulty,
        weather: race.weather ?? 'sunny',
        laps: String(race.laps),
        opponents: String(race.opponents),
      },
    });
  };

  // Career stats
  const totalRaces = CAREER_RACES.length;
  const totalCompleted = CAREER_RACES.filter(r => progress.careerProgress[r.id] === 'completed').length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topInset + 4, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>CAREER</Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
            {totalCompleted}/{totalRaces} races completed
          </Text>
        </View>
        {/* Overall progress bar */}
        <View style={[styles.overallBar, { backgroundColor: colors.border }]}>
          <LinearGradient
            colors={[colors.primary, colors.accent]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={[styles.overallFill, { width: `${(totalCompleted / totalRaces) * 100}%` as any }]}
          />
        </View>
      </View>

      {/* Cup tabs */}
      <View style={[styles.cupTabs, { borderBottomColor: colors.border }]}>
        {CUPS.map((cup, i) => {
          const { completed, total } = getCupProgress(cup);
          const isActive = activeCup === i;
          const isComplete = completed === total;
          return (
            <TouchableOpacity
              key={cup}
              onPress={() => setActiveCup(i)}
              style={[
                styles.cupTab,
                {
                  borderBottomColor: isActive ? colors.primary : 'transparent',
                  borderBottomWidth: 2,
                },
              ]}
              activeOpacity={0.7}
            >
              <Text style={[styles.cupName, {
                color: isActive ? colors.primary : isComplete ? colors.success : colors.mutedForeground,
                fontFamily: isActive ? 'Exo2_700Bold' : 'Exo2_400Regular',
              }]}>
                {cup.replace(' Cup', '')}
              </Text>
              <Text style={[styles.cupProgress, { color: isComplete ? colors.success : colors.mutedForeground }]}>
                {completed}/{total}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Race list */}
      <ScrollView
        contentContainerStyle={[styles.raceList, { paddingBottom: bottomInset + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Cup header */}
        <View style={styles.cupHeader}>
          <MaterialCommunityIcons
            name={activeCup === 3 ? 'trophy-award' : activeCup === 2 ? 'trophy-variant' : activeCup === 1 ? 'medal' : 'cup'}
            size={28}
            color={activeCup === 3 ? colors.gold : activeCup === 2 ? colors.accent : activeCup === 1 ? colors.warning : colors.success}
          />
          <View>
            <Text style={[styles.cupTitle, { color: colors.foreground }]}>{CUPS[activeCup]}</Text>
            <Text style={[styles.cupDesc, { color: colors.mutedForeground }]}>
              {activeCup === 0 ? 'Learn the basics and earn your first wins'
               : activeCup === 1 ? 'Compete against tougher opponents on challenging tracks'
               : activeCup === 2 ? 'Professional-level racing across all environments'
               : 'The ultimate test. Prove you are the best.'}
            </Text>
          </View>
        </View>

        {racesInCup.map(race => {
          const status = getRaceStatus(race);
          return (
            <RaceCard
              key={race.id}
              race={race}
              status={status}
              locked={status === 'locked'}
              onStart={() => handleStartRace(race)}
              colors={colors}
            />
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
  headerTitle: { fontSize: 16, fontFamily: 'Exo2_900Black', letterSpacing: 3 },
  headerSub: { fontSize: 10, fontFamily: 'Exo2_400Regular', marginTop: 2 },
  overallBar: { width: 60, height: 4, borderRadius: 2, overflow: 'hidden' },
  overallFill: { height: '100%' },
  cupTabs: {
    flexDirection: 'row', borderBottomWidth: 1,
  },
  cupTab: {
    flex: 1, alignItems: 'center', paddingVertical: 10, gap: 2,
  },
  cupName: { fontSize: 11, letterSpacing: 1 },
  cupProgress: { fontSize: 9, fontFamily: 'Exo2_400Regular' },
  raceList: { paddingHorizontal: 12, paddingTop: 12, gap: 8 },
  cupHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    marginBottom: 8, paddingHorizontal: 4,
  },
  cupTitle: { fontSize: 16, fontFamily: 'Exo2_900Black', letterSpacing: 2 },
  cupDesc: { fontSize: 10, fontFamily: 'Exo2_400Regular', marginTop: 2 },
  raceCard: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderRadius: 8, overflow: 'hidden',
    gap: 10,
  },
  raceTrackSwatch: {
    width: 52, alignSelf: 'stretch',
    alignItems: 'center', justifyContent: 'center',
  },
  raceHeaderRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  raceName: { fontSize: 13, fontFamily: 'Exo2_700Bold' },
  raceTrack: { fontSize: 10, fontFamily: 'Exo2_400Regular' },
  raceTagRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap',
  },
  diffBadge: {
    borderWidth: 1, borderRadius: 3, paddingHorizontal: 5, paddingVertical: 1,
  },
  diffText: { fontSize: 8, fontFamily: 'Exo2_700Bold', letterSpacing: 0.5 },
  rewardText: { fontSize: 10, fontFamily: 'Exo2_700Bold' },
  startBtn: {
    paddingHorizontal: 14, paddingVertical: 10,
    marginRight: 8, borderRadius: 6, alignItems: 'center',
  },
  startBtnText: {
    fontSize: 11, fontFamily: 'Exo2_900Black', color: '#fff', letterSpacing: 1,
  },
});
