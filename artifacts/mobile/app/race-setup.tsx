import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useGame } from '@/context/GameContext';
import { CARS, getCarById, getUpgradedStats } from '@/constants/cars';
import { TRACKS } from '@/constants/tracks';
import { Difficulty, WeatherCondition, GameMode } from '@/game/types';

const WEATHER_OPTIONS: { id: WeatherCondition; label: string; icon: string; grip: string }[] = [
  { id: 'sunny',      label: 'Sunny',       icon: 'weather-sunny',   grip: '100%' },
  { id: 'cloudy',     label: 'Cloudy',      icon: 'weather-cloudy',  grip: '95%' },
  { id: 'night',      label: 'Night',       icon: 'weather-night',   grip: '90%' },
  { id: 'rain',       label: 'Rain',        icon: 'weather-rainy',   grip: '70%' },
  { id: 'heavy_rain', label: 'Heavy Rain',  icon: 'weather-pouring', grip: '52%' },
  { id: 'fog',        label: 'Fog',         icon: 'weather-fog',     grip: '88%' },
];

const DIFFICULTY_OPTIONS: { id: Difficulty; label: string; color: string }[] = [
  { id: 'easy',   label: 'Rookie',  color: '#00E676' },
  { id: 'medium', label: 'Amateur', color: '#FFB300' },
  { id: 'hard',   label: 'Pro',     color: '#FF6B00' },
  { id: 'expert', label: 'Elite',   color: '#E8002D' },
];

export default function RaceSetup() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { progress } = useGame();

  const mode = (params.mode ?? 'quickrace') as GameMode;
  const isDrag = mode === 'drag';
  const isDrift = mode === 'drift';
  const isTimeTrial = mode === 'timetrial';
  const isFreeDrive = mode === 'freedrive';
  const isPractice = mode === 'practice';

  const soloMode = isTimeTrial || isFreeDrive || isPractice || isDrag;

  const defaultTrack = isDrag ? 'drag_strip' : 'city_circuit';
  const [trackId, setTrackId] = useState(defaultTrack);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [weather, setWeather] = useState<WeatherCondition>('sunny');
  const [laps, setLaps] = useState(isDrag ? 1 : 3);
  const [opponents, setOpponents] = useState(5);

  const topInset = Platform.OS === 'web' ? 67 : insets.top;
  const bottomInset = Platform.OS === 'web' ? 34 : insets.bottom;

  const modeLabels: Record<GameMode, string> = {
    quickrace: 'QUICK RACE', career: 'CAREER', timetrial: 'TIME TRIAL',
    freedrive: 'FREE DRIVE', drift: 'DRIFT CHALLENGE', drag: 'DRAG RACE', practice: 'PRACTICE',
  };

  const ownedCar = progress.ownedCars.find(c => c.carId === progress.selectedCarId);
  const carSpec = getCarById(ownedCar?.carId ?? 'city_hawk');
  const upgradeStats = carSpec && ownedCar ? getUpgradedStats(carSpec, ownedCar.upgrades) : null;

  const availableTracks = isDrag
    ? TRACKS.filter(t => t.id === 'drag_strip')
    : TRACKS.filter(t => t.id !== 'drag_strip' && t.unlockLevel <= progress.level);

  const handleStart = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({
      pathname: '/game',
      params: {
        trackId,
        difficulty,
        weather,
        laps: String(laps),
        opponents: String(soloMode ? 0 : opponents),
        mode,
      },
    });
  };

  const diffColors: Record<Difficulty, string> = {
    easy: colors.success, medium: colors.warning, hard: colors.accent, expert: colors.primary,
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topInset + 4, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>RACE SETUP</Text>
        <View style={[styles.modeBadge, { backgroundColor: colors.primary + '22', borderColor: colors.primary }]}>
          <Text style={[styles.modeBadgeText, { color: colors.primary }]}>
            {modeLabels[mode]}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomInset + 100 }]}
        >
          {/* Current car info */}
          {carSpec && upgradeStats && (
            <View style={[styles.carInfo, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={[styles.carColorDot, { backgroundColor: ownedCar?.color ?? carSpec.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.carName, { color: colors.foreground }]}>
                  {carSpec.brand} {carSpec.name}
                </Text>
                <Text style={[styles.carSub, { color: colors.mutedForeground }]}>
                  {carSpec.drivetrain} • {carSpec.horsepower}hp • Top {Math.round(upgradeStats.topSpeedKph)}km/h
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => router.push('/garage')}
                style={[styles.changeCarBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.changeCarText, { color: colors.mutedForeground }]}>CHANGE</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Track selection */}
          {!isDrag && (
            <>
              <Text style={[styles.section, { color: colors.mutedForeground }]}>SELECT TRACK</Text>
              {availableTracks.map(tr => (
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
                      name={
                        (tr.environment === 'city' ? 'city'
                        : tr.environment === 'mountains' ? 'image-filter-hdr'
                        : tr.environment === 'circuit' ? 'racing-helmet'
                        : 'terrain') as any
                      }
                      size={28}
                      color="#FFFFFF66"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.trackName, { color: colors.foreground }]}>{tr.name}</Text>
                    <Text style={[styles.trackSub, { color: colors.mutedForeground }]}>
                      {tr.location} • {(tr.lapLength / 1000).toFixed(1)}km/lap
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
                      {tr.unlockLevel > 1 && (
                        <Text style={[styles.envTag, { color: colors.mutedForeground }]}>
                          LV{tr.unlockLevel}
                        </Text>
                      )}
                    </View>
                  </View>
                  {trackId === tr.id && (
                    <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </>
          )}

          {/* Drag strip info */}
          {isDrag && (
            <View style={[styles.section2, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <MaterialCommunityIcons name="lightning-bolt" size={32} color={colors.warning} />
              <View>
                <Text style={[styles.trackName, { color: colors.foreground }]}>Thunder Strip</Text>
                <Text style={[styles.trackSub, { color: colors.mutedForeground }]}>
                  402m (¼ mile) drag race
                </Text>
              </View>
            </View>
          )}

          {/* Weather (not for drag) */}
          {!isDrag && (
            <>
              <Text style={[styles.section, { color: colors.mutedForeground }]}>WEATHER</Text>
              <View style={styles.weatherGrid}>
                {WEATHER_OPTIONS.map(w => (
                  <TouchableOpacity
                    key={w.id}
                    onPress={() => setWeather(w.id)}
                    style={[
                      styles.weatherBtn,
                      {
                        backgroundColor: weather === w.id ? colors.primary + '22' : colors.card,
                        borderColor: weather === w.id ? colors.primary : colors.border,
                        borderWidth: weather === w.id ? 2 : 1,
                      },
                    ]}
                    activeOpacity={0.8}
                  >
                    <MaterialCommunityIcons name={w.icon as any} size={20} color={weather === w.id ? colors.primary : colors.foreground} />
                    <Text style={[styles.weatherLabel, { color: weather === w.id ? colors.primary : colors.foreground }]}>
                      {w.label}
                    </Text>
                    <Text style={[styles.weatherGrip, { color: colors.mutedForeground }]}>{w.grip}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {/* Difficulty (not for solo modes) */}
          {!soloMode && (
            <>
              <Text style={[styles.section, { color: colors.mutedForeground }]}>AI DIFFICULTY</Text>
              <View style={styles.choiceRow}>
                {DIFFICULTY_OPTIONS.map(d => (
                  <TouchableOpacity
                    key={d.id}
                    onPress={() => setDifficulty(d.id)}
                    style={[
                      styles.choiceBtn,
                      {
                        backgroundColor: difficulty === d.id ? d.color + '22' : colors.card,
                        borderColor: difficulty === d.id ? d.color : colors.border,
                        flex: 1,
                      },
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.choiceBtnText, { color: difficulty === d.id ? d.color : colors.foreground }]}>
                      {d.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {/* Laps (not for drag/drift/freedrive/practice) */}
          {!isDrag && !isDrift && !isFreeDrive && !isPractice && (
            <>
              <Text style={[styles.section, { color: colors.mutedForeground }]}>LAPS</Text>
              <View style={styles.choiceRow}>
                {[2, 3, 5, 7, 10].map(n => (
                  <TouchableOpacity
                    key={n}
                    onPress={() => setLaps(n)}
                    style={[
                      styles.choiceBtn,
                      {
                        backgroundColor: laps === n ? colors.primary + '22' : colors.card,
                        borderColor: laps === n ? colors.primary : colors.border,
                        flex: 1,
                      },
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.choiceBtnText, { color: laps === n ? colors.primary : colors.foreground }]}>
                      {n}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {/* Opponents (race modes only) */}
          {!soloMode && !isDrift && (
            <>
              <Text style={[styles.section, { color: colors.mutedForeground }]}>OPPONENTS</Text>
              <View style={styles.choiceRow}>
                {[2, 3, 5, 7].map(n => (
                  <TouchableOpacity
                    key={n}
                    onPress={() => setOpponents(n)}
                    style={[
                      styles.choiceBtn,
                      {
                        backgroundColor: opponents === n ? colors.primary + '22' : colors.card,
                        borderColor: opponents === n ? colors.primary : colors.border,
                        flex: 1,
                      },
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.choiceBtnText, { color: opponents === n ? colors.primary : colors.foreground }]}>
                      {n}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {/* Mode description */}
          {isDrift && (
            <View style={[styles.modeDesc, { backgroundColor: colors.card, borderColor: colors.accent }]}>
              <MaterialCommunityIcons name="fire" size={20} color={colors.accent} />
              <Text style={[styles.modeDescText, { color: colors.mutedForeground }]}>
                Score points by drifting. The longer and faster the drift, the more points you earn. Build multipliers for massive scores!
              </Text>
            </View>
          )}
          {isDrag && (
            <View style={[styles.modeDesc, { backgroundColor: colors.card, borderColor: colors.warning }]}>
              <MaterialCommunityIcons name="lightning-bolt" size={20} color={colors.warning} />
              <Text style={[styles.modeDescText, { color: colors.mutedForeground }]}>
                Full throttle from 0 to 402m. Reaction time matters. Build your best quarter-mile time.
              </Text>
            </View>
          )}
          {isFreeDrive && (
            <View style={[styles.modeDesc, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <MaterialCommunityIcons name="map-marker-path" size={20} color={colors.foreground} />
              <Text style={[styles.modeDescText, { color: colors.mutedForeground }]}>
                Explore the track with no pressure. No race, no opponents. Just drive.
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Start button */}
        <View style={[styles.startWrap, { paddingBottom: bottomInset + 8, borderTopColor: colors.border }]}>
          <TouchableOpacity onPress={handleStart} activeOpacity={0.88} style={styles.startBtn}>
            <LinearGradient
              colors={[colors.primary, colors.accent]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.startGradient}
            >
              <MaterialCommunityIcons name="flag-checkered" size={20} color="#fff" />
              <Text style={styles.startText}>START RACE</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1,
  },
  headerTitle: { flex: 1, fontSize: 16, fontFamily: 'Exo2_900Black', letterSpacing: 3 },
  modeBadge: {
    borderWidth: 1, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3,
  },
  modeBadgeText: { fontSize: 9, fontFamily: 'Exo2_700Bold', letterSpacing: 1 },
  body: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 14, paddingTop: 12, gap: 8 },
  carInfo: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1, borderRadius: 8, padding: 10, marginBottom: 4,
  },
  carColorDot: { width: 14, height: 14, borderRadius: 7 },
  carName: { fontSize: 13, fontFamily: 'Exo2_700Bold' },
  carSub: { fontSize: 10, fontFamily: 'Exo2_400Regular', marginTop: 2 },
  changeCarBtn: { borderWidth: 1, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4 },
  changeCarText: { fontSize: 9, fontFamily: 'Exo2_700Bold', letterSpacing: 1 },
  section: { fontSize: 9, fontFamily: 'Exo2_700Bold', letterSpacing: 2, marginTop: 6, marginBottom: 2 },
  section2: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    borderWidth: 1, borderRadius: 8, padding: 14,
  },
  trackCard: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderRadius: 8, marginBottom: 6, overflow: 'hidden',
  },
  trackSwatch: {
    width: 56, height: 56,
    alignItems: 'center', justifyContent: 'center',
  },
  trackName: { fontSize: 13, fontFamily: 'Exo2_700Bold' },
  trackSub: { fontSize: 10, fontFamily: 'Exo2_400Regular', marginTop: 2 },
  tagRow: { flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 4 },
  diffBadge: {
    borderWidth: 1, borderRadius: 3, paddingHorizontal: 5, paddingVertical: 1,
  },
  diffText: { fontSize: 8, fontFamily: 'Exo2_700Bold', letterSpacing: 0.5 },
  envTag: { fontSize: 9, fontFamily: 'Exo2_400Regular' },
  weatherGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  weatherBtn: {
    borderRadius: 8, padding: 8, alignItems: 'center', gap: 3,
    width: '30%',
  },
  weatherLabel: { fontSize: 10, fontFamily: 'Exo2_700Bold' },
  weatherGrip: { fontSize: 8, fontFamily: 'Exo2_400Regular' },
  choiceRow: { flexDirection: 'row', gap: 6 },
  choiceBtn: {
    borderWidth: 1, borderRadius: 6, paddingVertical: 8, alignItems: 'center',
  },
  choiceBtnText: { fontSize: 11, fontFamily: 'Exo2_700Bold' },
  modeDesc: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    borderWidth: 1, borderRadius: 8, padding: 12, marginTop: 4,
  },
  modeDescText: { flex: 1, fontSize: 11, fontFamily: 'Exo2_400Regular', lineHeight: 16 },
  startWrap: {
    padding: 12, borderTopWidth: 1,
  },
  startBtn: { borderRadius: 10, overflow: 'hidden' },
  startGradient: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 10, paddingVertical: 16,
  },
  startText: { fontSize: 16, fontFamily: 'Exo2_900Black', color: '#fff', letterSpacing: 2 },
});
