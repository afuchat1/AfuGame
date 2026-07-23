import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Modal, Text, TouchableOpacity, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useGame } from '@/context/GameContext';
import { useSettings } from '@/context/SettingsContext';
import { CARS, getUpgradedStats } from '@/constants/cars';
import { getTrackById } from '@/constants/tracks';
import { Difficulty, WeatherCondition } from '@/game/types';
import RacingGame from '@/game/RacingGame';

export default function GameScreen() {
  const router = useRouter();
  const colors = useColors();
  const { progress, completeRace } = useGame();
  const { settings } = useSettings();

  const params = useLocalSearchParams<{
    trackId?: string;
    difficulty?: Difficulty;
    weather?: WeatherCondition;
    laps?: string;
    opponents?: string;
    mode?: string;
    raceId?: string;
  }>();

  const trackId = params.trackId ?? 'city_circuit';
  const difficulty = (params.difficulty ?? 'medium') as Difficulty;
  const weather = (params.weather ?? 'sunny') as WeatherCondition;
  const totalLaps = parseInt(params.laps ?? '3', 10);
  const numOpponents = parseInt(params.opponents ?? '5', 10);
  const raceId = params.raceId;

  const [paused, setPaused] = useState(false);
  const [raceFinished, setRaceFinished] = useState(false);

  const selectedOwnedCar = progress.ownedCars.find(c => c.carId === progress.selectedCarId);
  const carSpec = CARS.find(c => c.id === progress.selectedCarId) ?? CARS[0];
  const upgradeStats = getUpgradedStats(carSpec, selectedOwnedCar?.upgrades ?? {
    engine: 0, turbo: 0, suspension: 0, tires: 0, brakes: 0, transmission: 0,
  });

  const trackDef = getTrackById(trackId);
  if (!trackDef) {
    router.back();
    return null;
  }

  const carColor = selectedOwnedCar?.color ?? carSpec.color;

  const handleRaceFinish = useCallback((position: number, totalTime: number, lapTimes: number[]) => {
    if (raceFinished) return;
    setRaceFinished(true);

    const creditsMap = [1200, 800, 600, 400, 300, 200];
    const xpMap = [500, 350, 250, 150, 100, 80];
    const creditsEarned = creditsMap[Math.min(position - 1, creditsMap.length - 1)];
    const xpEarned = xpMap[Math.min(position - 1, xpMap.length - 1)];

    completeRace(raceId ?? '', position, creditsEarned, xpEarned);

    router.replace({
      pathname: '/results',
      params: {
        position: String(position),
        totalTime: String(totalTime),
        lapTimes: JSON.stringify(lapTimes),
        creditsEarned: String(creditsEarned),
        xpEarned: String(xpEarned),
        totalLaps: String(totalLaps),
      },
    });
  }, [raceFinished, raceId, completeRace, router, totalLaps]);

  const handlePause = useCallback(() => {
    setPaused(true);
  }, []);

  return (
    <View style={styles.container}>
      <RacingGame
        carSpec={carSpec}
        carColor={carColor}
        upgradeStats={upgradeStats}
        track={trackDef}
        numOpponents={numOpponents}
        difficulty={difficulty}
        weather={weather}
        totalLaps={totalLaps}
        onPause={handlePause}
        onRaceFinish={handleRaceFinish}
      />

      {/* Pause Modal */}
      <Modal visible={paused} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={[styles.pauseMenu, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.pauseAccent, { backgroundColor: colors.primary }]} />
            <Text style={[styles.pauseTitle, { color: colors.foreground }]}>PAUSED</Text>

            <TouchableOpacity
              onPress={() => setPaused(false)}
              style={[styles.pauseBtn, { backgroundColor: colors.primary }]}
              activeOpacity={0.8}
            >
              <Ionicons name="play" size={18} color="#fff" />
              <Text style={styles.pauseBtnText}>RESUME</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => { setPaused(false); router.back(); }}
              style={[styles.pauseBtn, { backgroundColor: colors.secondary, borderColor: colors.border, borderWidth: 1 }]}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons name="restart" size={18} color={colors.foreground} />
              <Text style={[styles.pauseBtnText, { color: colors.foreground }]}>RESTART</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.replace('/')}
              style={[styles.pauseBtn, { backgroundColor: colors.secondary, borderColor: colors.border, borderWidth: 1 }]}
              activeOpacity={0.8}
            >
              <Ionicons name="home" size={18} color={colors.foreground} />
              <Text style={[styles.pauseBtnText, { color: colors.foreground }]}>MAIN MENU</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pauseMenu: {
    width: 260,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    paddingBottom: 20,
    gap: 8,
  },
  pauseAccent: { width: '100%', height: 3, marginBottom: 8 },
  pauseTitle: {
    fontSize: 28,
    fontFamily: 'Exo2_900Black',
    letterSpacing: 6,
    marginBottom: 12,
  },
  pauseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 8,
    width: 200,
    justifyContent: 'center',
  },
  pauseBtnText: {
    fontSize: 13,
    fontFamily: 'Exo2_700Bold',
    color: '#fff',
    letterSpacing: 1.5,
  },
});
