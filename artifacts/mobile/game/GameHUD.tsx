import React from 'react';
import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';

export interface HUDData {
  speed: number; // km/h
  rpm: number; // 0-8500
  gear: number;
  position: number;
  totalCars: number;
  lap: number;
  totalLaps: number;
  time: number; // total elapsed seconds
  lapTime: number; // current lap seconds
  bestLapTime: number;
}

interface Props {
  data: HUDData;
  onPause: () => void;
  onCameraSwitch: () => void;
  cameraLabel: string;
  showFPS?: boolean;
  fps?: number;
}

function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const ms = Math.floor((s % 1) * 100);
  return `${m}:${sec.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}

function positionSuffix(pos: number): string {
  if (pos === 1) return 'ST';
  if (pos === 2) return 'ND';
  if (pos === 3) return 'RD';
  return 'TH';
}

export default function GameHUD({ data, onPause, onCameraSwitch, cameraLabel, showFPS, fps }: Props) {
  const colors = useColors();
  const rpmPct = Math.min(data.rpm / 8500, 1);
  const isRedline = data.rpm > 7000;

  const rpmColor = isRedline ? colors.primary : colors.accent;

  return (
    <View style={styles.overlay} pointerEvents="box-none">

      {/* TOP BAR */}
      <View style={styles.topBar}>
        <View style={[styles.hudPanel, { backgroundColor: colors.hudBg }]}>
          <Text style={[styles.lapLabel, { color: colors.mutedForeground }]}>LAP</Text>
          <Text style={[styles.lapValue, { color: colors.foreground }]}>
            {data.lap}/{data.totalLaps}
          </Text>
        </View>

        <View style={[styles.hudPanel, styles.timePanel, { backgroundColor: colors.hudBg }]}>
          <Text style={[styles.lapTimeValue, { color: colors.foreground }]}>
            {formatTime(data.lapTime)}
          </Text>
          {data.bestLapTime < Infinity && (
            <Text style={[styles.bestTime, { color: colors.gold }]}>
              Best {formatTime(data.bestLapTime)}
            </Text>
          )}
        </View>

        <View style={[styles.hudPanel, { backgroundColor: colors.hudBg }]}>
          <Text style={[styles.posNumber, { color: colors.primary }]}>
            {data.position}
            <Text style={[styles.posSuffix, { color: colors.mutedForeground }]}>
              {positionSuffix(data.position)}
            </Text>
          </Text>
          <Text style={[styles.posOfTotal, { color: colors.mutedForeground }]}>
            of {data.totalCars}
          </Text>
        </View>

        <View style={styles.topRight}>
          <TouchableOpacity
            onPress={onCameraSwitch}
            style={[styles.iconBtn, { backgroundColor: colors.hudBg }]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="camera-outline" size={18} color={colors.foreground} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onPause}
            style={[styles.iconBtn, { backgroundColor: colors.hudBg }]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="pause" size={18} color={colors.foreground} />
          </TouchableOpacity>
        </View>
      </View>

      {/* BOTTOM: Speed + Gear + RPM Bar */}
      <View style={styles.bottomBar} pointerEvents="none">
        <View style={[styles.speedBlock, { backgroundColor: colors.hudBg }]}>
          <Text style={[styles.speedValue, { color: colors.foreground }]}>
            {Math.round(data.speed)}
          </Text>
          <Text style={[styles.speedUnit, { color: colors.mutedForeground }]}>KM/H</Text>
        </View>

        <View style={[styles.gearBlock, { backgroundColor: colors.hudBg }]}>
          <Text style={[styles.gearValue, { color: isRedline ? colors.primary : colors.foreground }]}>
            {data.gear}
          </Text>
          <Text style={[styles.gearLabel, { color: colors.mutedForeground }]}>GEAR</Text>
        </View>

        <View style={[styles.rpmBlock, { backgroundColor: colors.hudBg }]}>
          <View style={[styles.rpmTrack, { backgroundColor: colors.border }]}>
            <View
              style={[
                styles.rpmFill,
                {
                  width: `${rpmPct * 100}%` as any,
                  backgroundColor: rpmColor,
                },
              ]}
            />
          </View>
          <View style={styles.rpmLabels}>
            <Text style={[styles.rpmText, { color: colors.mutedForeground }]}>0</Text>
            <Text style={[styles.rpmText, { color: rpmColor }]}>
              {Math.round(data.rpm / 100) * 100}
            </Text>
            <Text style={[styles.rpmText, { color: colors.mutedForeground }]}>8.5K</Text>
          </View>
        </View>

        {showFPS && (
          <View style={[styles.fpsBlock, { backgroundColor: colors.hudBg }]}>
            <Text style={[styles.fpsText, { color: colors.success }]}>{fps ?? 0} FPS</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingTop: Platform.OS === 'web' ? 67 : 6,
    paddingBottom: 8,
    pointerEvents: 'box-none',
  } as any,
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  hudPanel: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
  },
  timePanel: { flex: 1 },
  lapLabel: {
    fontSize: 9,
    fontFamily: 'Exo2_600SemiBold',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  lapValue: {
    fontSize: 16,
    fontFamily: 'Exo2_900Black',
    lineHeight: 20,
  },
  lapTimeValue: {
    fontSize: 18,
    fontFamily: 'Exo2_900Black',
  },
  bestTime: {
    fontSize: 9,
    fontFamily: 'Exo2_600SemiBold',
    letterSpacing: 0.5,
  },
  posNumber: {
    fontSize: 20,
    fontFamily: 'Exo2_900Black',
    lineHeight: 24,
  },
  posSuffix: {
    fontSize: 11,
    fontFamily: 'Exo2_700Bold',
  },
  posOfTotal: {
    fontSize: 9,
    fontFamily: 'Exo2_600SemiBold',
  },
  topRight: {
    flexDirection: 'row',
    gap: 4,
    marginLeft: 'auto',
  },
  iconBtn: {
    borderRadius: 6,
    padding: 7,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  speedBlock: {
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    alignItems: 'center',
    minWidth: 70,
  },
  speedValue: {
    fontSize: 28,
    fontFamily: 'Exo2_900Black',
    lineHeight: 32,
  },
  speedUnit: {
    fontSize: 9,
    fontFamily: 'Exo2_600SemiBold',
    letterSpacing: 1,
  },
  gearBlock: {
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    alignItems: 'center',
    minWidth: 50,
  },
  gearValue: {
    fontSize: 28,
    fontFamily: 'Exo2_900Black',
    lineHeight: 32,
  },
  gearLabel: {
    fontSize: 9,
    fontFamily: 'Exo2_600SemiBold',
    letterSpacing: 1,
  },
  rpmBlock: {
    flex: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  rpmTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 3,
  },
  rpmFill: {
    height: '100%',
    borderRadius: 3,
  },
  rpmLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rpmText: {
    fontSize: 9,
    fontFamily: 'Exo2_600SemiBold',
  },
  fpsBlock: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  fpsText: {
    fontSize: 10,
    fontFamily: 'Exo2_700Bold',
  },
});
