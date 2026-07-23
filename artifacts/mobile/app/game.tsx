import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import RacingGame from '@/game/RacingGame';
import { getCarById, getUpgradedStats } from '@/constants/cars';
import { getTrackById } from '@/constants/tracks';
import { useGame } from '@/context/GameContext';
import { useSettings } from '@/context/SettingsContext';
import { useColors } from '@/hooks/useColors';
import {
  WeatherCondition, Difficulty, GameMode, CAREER_RACES,
} from '@/game/types';

export default function GameScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    trackId?: string;
    difficulty?: string;
    weather?: string;
    laps?: string;
    opponents?: string;
    mode?: string;
    raceId?: string;
    carId?: string;
  }>();
  const { progress, completeRace, getSelectedCar } = useGame();
  const { settings } = useSettings();
  const colors = useColors();

  const [paused, setPaused] = useState(false);

  const mode = (params.mode ?? 'quickrace') as GameMode;
  const trackId = params.trackId ?? 'city_circuit';
  const difficulty = (params.difficulty ?? 'medium') as Difficulty;
  const weather = (params.weather ?? 'sunny') as WeatherCondition;
  const totalLaps = parseInt(params.laps ?? '3', 10);
  const numOpponents = parseInt(params.opponents ?? '5', 10);
  const raceId = params.raceId ?? null;
  const carId = params.carId ?? progress.selectedCarId;

  // Career race overrides
  const careerRace = raceId ? CAREER_RACES.find(r => r.id === raceId) : null;
  const effectiveTrackId = careerRace?.trackId ?? trackId;
  const effectiveWeather = (careerRace?.weather ?? weather) as WeatherCondition;
  const effectiveLaps = careerRace?.laps ?? totalLaps;
  const effectiveOpponents = careerRace?.opponents ?? numOpponents;
  const effectiveDifficulty = (careerRace?.difficulty ?? difficulty) as Difficulty;

  const track = getTrackById(effectiveTrackId);
  const ownedCar = progress.ownedCars.find(c => c.carId === carId) ?? getSelectedCar();
  const carSpec = getCarById(ownedCar?.carId ?? 'city_hawk');

  if (!track || !carSpec || !ownedCar) {
    return (
      <View style={[styles.errContainer, { backgroundColor: colors.background }]}>
        <Text style={[styles.errText, { color: colors.primary }]}>Failed to load race data.</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.errBtn}>
          <Text style={{ color: colors.foreground }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const upgradeStats = getUpgradedStats(carSpec, ownedCar.upgrades);

  // Credit/XP scaling by mode
  const creditScale: Record<GameMode, number> = {
    quickrace: 1.0,
    career: 1.5,
    timetrial: 0.6,
    freedrive: 0.3,
    drift: 0.8,
    drag: 0.7,
    practice: 0.2,
  };

  const xpScale: Record<GameMode, number> = {
    quickrace: 1.0,
    career: 1.5,
    timetrial: 0.8,
    freedrive: 0.4,
    drift: 1.0,
    drag: 0.8,
    practice: 0.3,
  };

  const handlePause = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPaused(true);
  }, []);

  const handleResume = useCallback(() => {
    setPaused(false);
  }, []);

  const handleRaceFinish = useCallback((
    position: number,
    totalTime: number,
    lapTimes: number[],
    extras?: { driftScore?: number; topSpeed?: number; dragTime?: number }
  ) => {
    // Compute base reward
    const posMultiplier = position === 1 ? 1.5 : position === 2 ? 1.2 : position === 3 ? 1.0 : 0.6;
    let baseCredits = 0;
    let baseXP = 0;

    if (mode === 'career' && careerRace) {
      baseCredits = careerRace.rewards.credits;
      baseXP = careerRace.rewards.xp;
    } else if (mode === 'drift' && extras?.driftScore) {
      baseCredits = Math.floor(extras.driftScore / 50);
      baseXP = Math.floor(extras.driftScore / 100);
    } else if (mode === 'drag') {
      baseCredits = 500;
      baseXP = 150;
    } else {
      baseCredits = Math.round(800 * (effectiveLaps / 3) * posMultiplier * creditScale[mode]);
      baseXP = Math.round(200 * (effectiveLaps / 3) * posMultiplier * xpScale[mode]);
    }

    const bestLap = lapTimes.length > 0 ? Math.min(...lapTimes) : undefined;

    const newAchievements = completeRace(
      raceId,
      position,
      Math.round(baseCredits * posMultiplier),
      Math.round(baseXP * posMultiplier),
      {
        topSpeed: extras?.topSpeed,
        driftScore: extras?.driftScore,
        dragTime: extras?.dragTime,
        lapTime: bestLap,
        carId: carSpec.id,
      }
    );

    router.replace({
      pathname: '/results',
      params: {
        position: String(position),
        totalTime: String(totalTime),
        lapTimes: JSON.stringify(lapTimes),
        creditsEarned: String(Math.round(baseCredits * posMultiplier)),
        xpEarned: String(Math.round(baseXP * posMultiplier)),
        totalLaps: String(effectiveLaps),
        mode,
        driftScore: String(extras?.driftScore ?? 0),
        topSpeed: String(extras?.topSpeed ?? 0),
        dragTime: String(extras?.dragTime ?? 0),
        newAchievements: JSON.stringify(newAchievements),
      },
    });
  }, [mode, careerRace, raceId, carSpec, effectiveLaps, completeRace, router]);

  return (
    <View style={styles.container}>
      {!paused && (
        <RacingGame
          carSpec={carSpec}
          carColor={ownedCar.color}
          upgradeStats={upgradeStats}
          track={track}
          numOpponents={effectiveOpponents}
          difficulty={effectiveDifficulty}
          weather={effectiveWeather}
          totalLaps={effectiveLaps}
          mode={mode}
          onPause={handlePause}
          onRaceFinish={handleRaceFinish}
        />
      )}

      {paused && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }]}>
          <RacingGame
            carSpec={carSpec}
            carColor={ownedCar.color}
            upgradeStats={upgradeStats}
            track={track}
            numOpponents={effectiveOpponents}
            difficulty={effectiveDifficulty}
            weather={effectiveWeather}
            totalLaps={effectiveLaps}
            mode={mode}
            onPause={handlePause}
            onRaceFinish={handleRaceFinish}
          />
        </View>
      )}

      {/* Pause overlay */}
      <Modal visible={paused} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={[styles.pauseMenu, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <LinearGradient
              colors={[colors.primary, colors.accent]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.pauseAccent}
            />
            <Text style={[styles.pauseTitle, { color: colors.foreground }]}>PAUSED</Text>

            <TouchableOpacity
              onPress={handleResume}
              style={[styles.pauseBtn, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="play" size={16} color="#fff" />
              <Text style={[styles.pauseBtnText, { color: '#fff' }]}>RESUME</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setPaused(false);
                router.replace('/race-setup');
              }}
              style={[styles.pauseBtn, { backgroundColor: colors.secondary, borderColor: colors.border, borderWidth: 1 }]}
            >
              <Ionicons name="refresh" size={16} color={colors.foreground} />
              <Text style={[styles.pauseBtnText, { color: colors.foreground }]}>RESTART</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setPaused(false);
                router.replace('/');
              }}
              style={[styles.pauseBtn, { backgroundColor: colors.secondary, borderColor: colors.border, borderWidth: 1 }]}
            >
              <Ionicons name="home" size={16} color={colors.foreground} />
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
  errContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  errText: { fontSize: 16, fontFamily: 'Exo2_700Bold' },
  errBtn: { padding: 12 },
  modalBg: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center', justifyContent: 'center',
  },
  pauseMenu: {
    width: 270, borderRadius: 12, borderWidth: 1,
    overflow: 'hidden', alignItems: 'center',
    paddingBottom: 24, gap: 10,
  },
  pauseAccent: { width: '100%', height: 3, marginBottom: 8 },
  pauseTitle: {
    fontSize: 28, fontFamily: 'Exo2_900Black', letterSpacing: 6, marginBottom: 8,
  },
  pauseBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingVertical: 12, paddingHorizontal: 28,
    borderRadius: 8, width: 210, justifyContent: 'center',
  },
  pauseBtnText: {
    fontSize: 13, fontFamily: 'Exo2_700Bold', letterSpacing: 1.5,
  },
});
