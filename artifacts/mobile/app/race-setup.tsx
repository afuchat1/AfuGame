import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';
import { useGame } from '@/context/GameContext';
import { TRACKS } from '@/constants/tracks';
import { CARS } from '@/constants/cars';
import { Difficulty, WeatherCondition } from '@/game/types';
import RaceButton from '@/components/RaceButton';

const DIFFICULTIES: { id: Difficulty; label: string; desc: string }[] = [
  { id: 'easy', label: 'Easy', desc: 'Relaxed AI, 60% speed' },
  { id: 'medium', label: 'Medium', desc: 'Competitive AI, 75% speed' },
  { id: 'hard', label: 'Hard', desc: 'Aggressive AI, 87% speed' },
  { id: 'expert', label: 'Expert', desc: 'Perfect AI, 96% speed' },
];

const WEATHERS: { id: WeatherCondition; label: string; icon: string }[] = [
  { id: 'sunny', label: 'Sunny', icon: 'weather-sunny' },
  { id: 'cloudy', label: 'Cloudy', icon: 'weather-cloudy' },
  { id: 'rain', label: 'Rain', icon: 'weather-rainy' },
  { id: 'night', label: 'Night', icon: 'weather-night' },
];

export default function RaceSetup() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string; raceId?: string }>();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { progress } = useGame();

  const [trackId, setTrackId] = useState('city_circuit');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [weather, setWeather] = useState<WeatherCondition>('sunny');
  const [laps, setLaps] = useState(3);
  const [opponents, setOpponents] = useState(5);

  const topInset = Platform.OS === 'web' ? 67 : insets.top;
  const bottomInset = Platform.OS === 'web' ? 34 : insets.bottom;

  const selectedTrack = TRACKS.find(t => t.id === trackId)!;
  const selectedCar = CARS.find(c => c.id === progress.selectedCarId)!;

  const handleStart = () => {
    router.push({
      pathname: '/game',
      params: {
        trackId,
        difficulty,
        weather,
        laps: String(laps),
        opponents: String(opponents),
        mode: params.mode ?? 'quickrace',
      },
    });
  };

  const diffColors: Record<Difficulty, string> = {
    easy: colors.success,
    medium: colors.warning,
    hard: colors.accent,
    expert: colors.primary,
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topInset + 4, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>RACE SETUP</Text>
        <Text style={[styles.modeBadge, { color: colors.accent }]}>
          {(params.mode ?? 'quickrace').toUpperCase()}
        </Text>
      </View>

      <View style={styles.body}>
        <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomInset + 80 }]}>

          {/* Track selection */}
          <Text style={[styles.section, { color: colors.mutedForeground }]}>SELECT TRACK</Text>
          {TRACKS.map(tr => (
            <TouchableOpacity
              key={tr.id}
              onPress={() => setTrackId(tr.id)}
              style={[
                styles.trackCard,
                {
                  backgroundColor: colors.card,
                  borderColor: trackId === tr.id ? colors.primary : colors.border,
                  borderWidth: trackId === tr.id ? 2 : 1,
                },
              ]}
              activeOpacity={0.8}
            >
              <View style={[styles.trackSwatch, { backgroundColor: `#${tr.skyColor.toString(16).padStart(6, '0')}` }]}>
                <MaterialCommunityIcons
                  name={tr.environment === 'city' ? 'city' : tr.environment === 'mountains' ? 'mountain' : 'terrain'}
                  size={28}
                  color="#FFFFFF88"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.trackName, { color: colors.foreground }]}>{tr.name}</Text>
                <Text style={[styles.trackSub, { color: colors.mutedForeground }]}>
                  {tr.location} • {tr.lapLength}m/lap
                </Text>
                <View style={styles.tagRow}>
                  <View style={[styles.diffBadge, { borderColor: diffColors[tr.difficulty] }]}>
                    <Text style={[styles.diffText, { color: diffColors[tr.difficulty] }]}>
                      {tr.difficulty.toUpperCase()}
                    </Text>
                  </View>
                  <Text style={[styles.envTag, { color: colors.mutedForeground }]}>
                    {tr.environment}
                  </Text>
                </View>
              </View>
              {trackId === tr.id && <Ionicons name="checkmark-circle" size={20} color={colors.primary} />}
            </TouchableOpacity>
          ))}

          {/* Laps */}
          <Text style={[styles.section, { color: colors.mutedForeground }]}>LAPS</Text>
          <View style={styles.stepper}>
            {[1, 3, 5, 7, 10].map(l => (
              <TouchableOpacity
                key={l}
                onPress={() => setLaps(l)}
                style={[
                  styles.stepBtn,
                  { backgroundColor: laps === l ? colors.primary : colors.secondary, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.stepLabel, { color: laps === l ? '#fff' : colors.foreground }]}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Opponents */}
          <Text style={[styles.section, { color: colors.mutedForeground }]}>OPPONENTS</Text>
          <View style={styles.stepper}>
            {[1, 3, 5, 7].map(o => (
              <TouchableOpacity
                key={o}
                onPress={() => setOpponents(o)}
                style={[
                  styles.stepBtn,
                  { backgroundColor: opponents === o ? colors.primary : colors.secondary, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.stepLabel, { color: opponents === o ? '#fff' : colors.foreground }]}>{o}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Difficulty */}
          <Text style={[styles.section, { color: colors.mutedForeground }]}>DIFFICULTY</Text>
          <View style={styles.diffGrid}>
            {DIFFICULTIES.map(d => (
              <TouchableOpacity
                key={d.id}
                onPress={() => setDifficulty(d.id)}
                style={[
                  styles.diffCard,
                  {
                    backgroundColor: difficulty === d.id ? diffColors[d.id] + '22' : colors.secondary,
                    borderColor: difficulty === d.id ? diffColors[d.id] : colors.border,
                  },
                ]}
                activeOpacity={0.8}
              >
                <Text style={[styles.diffLabel, { color: diffColors[d.id] }]}>{d.label}</Text>
                <Text style={[styles.diffDesc, { color: colors.mutedForeground }]}>{d.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Weather */}
          <Text style={[styles.section, { color: colors.mutedForeground }]}>WEATHER</Text>
          <View style={styles.weatherRow}>
            {WEATHERS.map(w => (
              <TouchableOpacity
                key={w.id}
                onPress={() => setWeather(w.id)}
                style={[
                  styles.weatherBtn,
                  {
                    backgroundColor: weather === w.id ? colors.primary + '33' : colors.secondary,
                    borderColor: weather === w.id ? colors.primary : colors.border,
                  },
                ]}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons
                  name={w.icon as any}
                  size={24}
                  color={weather === w.id ? colors.primary : colors.mutedForeground}
                />
                <Text style={[styles.weatherLabel, { color: weather === w.id ? colors.primary : colors.mutedForeground }]}>
                  {w.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Right panel - summary */}
        <View style={[styles.rightPanel, { borderLeftColor: colors.border }]}>
          <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.summaryTitle, { color: colors.mutedForeground }]}>SELECTED CAR</Text>
            <MaterialCommunityIcons name="car-sports" size={50} color={selectedCar?.color ?? colors.primary} />
            <Text style={[styles.summaryCarName, { color: colors.foreground }]}>
              {selectedCar?.name ?? '—'}
            </Text>
            <Text style={[styles.summarySub, { color: colors.mutedForeground }]}>
              {selectedCar?.brand}
            </Text>
          </View>

          <View style={[styles.raceSummary, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <SummaryRow label="Track" value={selectedTrack.name} colors={colors} />
            <SummaryRow label="Laps" value={String(laps)} colors={colors} />
            <SummaryRow label="Opponents" value={String(opponents)} colors={colors} />
            <SummaryRow label="Weather" value={weather.charAt(0).toUpperCase() + weather.slice(1)} colors={colors} />
            <SummaryRow label="Difficulty" value={difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} colors={colors} last />
          </View>

          <RaceButton
            title="START RACE"
            onPress={handleStart}
            variant="primary"
            size="lg"
            fullWidth
          />
        </View>
      </View>
    </View>
  );
}

function SummaryRow({ label, value, colors, last = false }: { label: string; value: string; colors: any; last?: boolean }) {
  return (
    <View style={[styles.summaryRow, !last && { borderBottomColor: colors.border, borderBottomWidth: 1 }]}>
      <Text style={[styles.summaryKey, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.summaryVal, { color: colors.foreground }]}>{value}</Text>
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
    gap: 12,
  },
  headerTitle: { flex: 1, fontSize: 16, fontFamily: 'Exo2_900Black', letterSpacing: 3 },
  modeBadge: { fontSize: 11, fontFamily: 'Exo2_700Bold', letterSpacing: 1 },
  body: { flex: 1, flexDirection: 'row' },
  scroll: { flex: 1 },
  scrollContent: { padding: 14 },
  section: {
    fontSize: 10, fontFamily: 'Exo2_700Bold', letterSpacing: 2,
    marginBottom: 8, marginTop: 12,
  },
  trackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    marginBottom: 8,
    overflow: 'hidden',
  },
  trackSwatch: {
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackName: { fontSize: 14, fontFamily: 'Exo2_700Bold', paddingLeft: 10 },
  trackSub: { fontSize: 11, fontFamily: 'Exo2_400Regular', paddingLeft: 10 },
  tagRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 10, paddingTop: 3, gap: 8 },
  diffBadge: { borderWidth: 1, borderRadius: 3, paddingHorizontal: 5, paddingVertical: 1 },
  diffText: { fontSize: 9, fontFamily: 'Exo2_700Bold', letterSpacing: 0.5 },
  envTag: { fontSize: 10, fontFamily: 'Exo2_400Regular', textTransform: 'capitalize' },
  stepper: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  stepBtn: {
    width: 44, height: 36, borderRadius: 6, borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
  },
  stepLabel: { fontSize: 14, fontFamily: 'Exo2_700Bold' },
  diffGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  diffCard: {
    flex: 1, minWidth: '45%', borderWidth: 1, borderRadius: 8,
    padding: 10, marginBottom: 4,
  },
  diffLabel: { fontSize: 13, fontFamily: 'Exo2_700Bold', marginBottom: 2 },
  diffDesc: { fontSize: 10, fontFamily: 'Exo2_400Regular' },
  weatherRow: { flexDirection: 'row', gap: 6 },
  weatherBtn: {
    flex: 1, alignItems: 'center', paddingVertical: 10,
    borderRadius: 8, borderWidth: 1, gap: 4,
  },
  weatherLabel: { fontSize: 10, fontFamily: 'Exo2_600SemiBold' },
  rightPanel: {
    width: 200,
    borderLeftWidth: 1,
    padding: 12,
    gap: 10,
    justifyContent: 'flex-end',
  },
  summaryCard: {
    borderWidth: 1, borderRadius: 10,
    padding: 14, alignItems: 'center', gap: 4, marginBottom: 6,
  },
  summaryTitle: { fontSize: 9, fontFamily: 'Exo2_700Bold', letterSpacing: 1.5, marginBottom: 4 },
  summaryCarName: { fontSize: 16, fontFamily: 'Exo2_700Bold' },
  summarySub: { fontSize: 11, fontFamily: 'Exo2_400Regular' },
  raceSummary: { borderWidth: 1, borderRadius: 8, marginBottom: 10, overflow: 'hidden' },
  summaryRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8,
  },
  summaryKey: { fontSize: 10, fontFamily: 'Exo2_600SemiBold', letterSpacing: 0.5 },
  summaryVal: { fontSize: 12, fontFamily: 'Exo2_700Bold' },
});
