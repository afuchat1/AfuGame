import React from 'react';
import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { Polyline, Circle } from 'react-native-svg';
import { useColors } from '@/hooks/useColors';
import { GameMode, DriftScore } from './types';

export interface MinimapData {
  trackPoints: [number, number][];
  carX: number;
  carZ: number;
  carHeading: number;
}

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
  // Mode-specific
  driftScore?: DriftScore;
  dragState?: 'staging' | 'countdown' | 'racing' | 'finished';
  dragTime?: number;
  topSpeed?: number;
  // New additions
  fuel?: number;      // 0–1 normalized
  health?: number;    // 0–100
  minimap?: MinimapData;
}

interface Props {
  data: HUDData;
  mode: GameMode;
  onPause: () => void;
  onCameraSwitch: () => void;
  cameraLabel: string;
  showFPS?: boolean;
  fps?: number;
  weather?: string;
}

const MINIMAP_SIZE = 84;

function formatTime(s: number): string {
  if (!s || s === Infinity) return '--:--.--';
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

function formatScore(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return Math.floor(n).toString();
}

function WeatherIcon({ weather, color }: { weather?: string; color: string }) {
  const iconMap: Record<string, string> = {
    rain: 'weather-rainy',
    heavy_rain: 'weather-pouring',
    fog: 'weather-fog',
    night: 'weather-night',
    cloudy: 'weather-cloudy',
    sunny: 'weather-sunny',
  };
  const icon = iconMap[weather ?? ''] ?? 'weather-sunny';
  return <MaterialCommunityIcons name={icon as any} size={14} color={color} />;
}

function MinimapOverlay({ data, color }: { data: MinimapData; color: string }) {
  const { trackPoints, carX, carZ } = data;
  if (trackPoints.length < 2) return null;

  const xs = trackPoints.map(p => p[0]);
  const zs = trackPoints.map(p => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  const rangeX = maxX - minX || 1;
  const rangeZ = maxZ - minZ || 1;
  const range = Math.max(rangeX, rangeZ);
  const pad = 10;
  const scale = (MINIMAP_SIZE - pad * 2) / range;
  const offX = (MINIMAP_SIZE - rangeX * scale) / 2;
  const offZ = (MINIMAP_SIZE - rangeZ * scale) / 2;

  const toSvg = (x: number, z: number) => ({
    x: (x - minX) * scale + offX,
    y: (z - minZ) * scale + offZ,
  });

  // Close the track loop
  const closed = [...trackPoints, trackPoints[0]];
  const trackPolyline = closed
    .map(([x, z]) => {
      const p = toSvg(x, z);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  const carPt = toSvg(carX, carZ);

  return (
    <View style={styles.minimapWrap}>
      <Svg width={MINIMAP_SIZE} height={MINIMAP_SIZE}>
        {/* Track outline */}
        <Polyline
          points={trackPolyline}
          fill="none"
          stroke="rgba(255,255,255,0.30)"
          strokeWidth={3}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {/* Player dot */}
        <Circle
          cx={carPt.x}
          cy={carPt.y}
          r={5}
          fill={color}
          stroke="rgba(255,255,255,0.9)"
          strokeWidth={1.5}
        />
      </Svg>
    </View>
  );
}

export default function GameHUD({ data, mode, onPause, onCameraSwitch, cameraLabel, showFPS, fps, weather }: Props) {
  const colors = useColors();
  const rpmPct = Math.min(data.rpm / 8500, 1);
  const isRedline = data.rpm > 7200;
  const rpmColor = isRedline ? colors.primary : colors.accent;

  const isDriftMode = mode === 'drift';
  const isDragMode = mode === 'drag';
  const isTimeTrial = mode === 'timetrial';
  const isFreeDrive = mode === 'freedrive';
  const isPractice = mode === 'practice';

  const fuel = data.fuel ?? 1;
  const health = data.health ?? 100;
  const fuelColor = fuel < 0.20 ? colors.primary : fuel < 0.40 ? colors.warning ?? '#FF9500' : colors.success ?? '#00C853';
  const healthColor = health < 40 ? colors.primary : health < 70 ? colors.warning ?? '#FF9500' : colors.success ?? '#00C853';

  return (
    <View style={styles.overlay} pointerEvents="box-none">

      {/* ── TOP BAR ─────────────────────────────────────────────── */}
      <View style={styles.topBar}>
        {/* Lap / Mode info */}
        {!isDriftMode && !isDragMode && !isFreeDrive && !isPractice && (
          <View style={[styles.hudPanel, { backgroundColor: colors.hudBg }]}>
            <Text style={[styles.lapLabel, { color: colors.mutedForeground }]}>
              {isTimeTrial ? 'TRIAL' : 'LAP'}
            </Text>
            <Text style={[styles.lapValue, { color: colors.foreground }]}>
              {isTimeTrial ? `${data.lap}` : `${data.lap}/${data.totalLaps}`}
            </Text>
          </View>
        )}

        {(isFreeDrive || isPractice) && (
          <View style={[styles.hudPanel, { backgroundColor: colors.hudBg }]}>
            <Text style={[styles.lapLabel, { color: colors.mutedForeground }]}>
              {isPractice ? 'PRACTICE' : 'FREE'}
            </Text>
            <Text style={[styles.lapValue, { color: colors.accent }]}>
              {formatTime(data.time)}
            </Text>
          </View>
        )}

        {isDriftMode && (
          <View style={[styles.hudPanel, { backgroundColor: colors.hudBg }]}>
            <Text style={[styles.lapLabel, { color: colors.mutedForeground }]}>DRIFT</Text>
            <Text style={[styles.lapValue, { color: colors.accent }]}>
              {formatTime(data.time)}
            </Text>
          </View>
        )}

        {isDragMode && (
          <View style={[styles.hudPanel, { backgroundColor: colors.hudBg }]}>
            <Text style={[styles.lapLabel, { color: colors.mutedForeground }]}>DRAG</Text>
            <Text style={[styles.lapValue, { color: colors.foreground }]}>
              {data.dragState === 'racing' ? formatTime(data.dragTime ?? 0) : '--'}
            </Text>
          </View>
        )}

        {/* Lap time */}
        {!isDragMode && !isDriftMode && !isFreeDrive && !isPractice && (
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
        )}

        {/* Position */}
        {!isDriftMode && !isFreeDrive && !isDragMode && !isTimeTrial && !isPractice && (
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
        )}

        {/* Time trial: best time block */}
        {isTimeTrial && (
          <View style={[styles.hudPanel, { backgroundColor: colors.hudBg }]}>
            <Text style={[styles.lapLabel, { color: colors.mutedForeground }]}>BEST</Text>
            <Text style={[styles.bestTimeBlock, { color: colors.gold }]}>
              {data.bestLapTime < Infinity ? formatTime(data.bestLapTime) : '--'}
            </Text>
          </View>
        )}

        {/* Top-right controls */}
        <View style={styles.topRight}>
          {showFPS && fps !== undefined && (
            <View style={[styles.fpsBadge, { backgroundColor: colors.hudBg }]}>
              <Text style={[styles.fpsText, { color: fps >= 30 ? colors.success : colors.primary }]}>
                {fps}fps
              </Text>
            </View>
          )}
          {weather && weather !== 'sunny' && (
            <View style={[styles.iconBtn, { backgroundColor: colors.hudBg }]}>
              <WeatherIcon weather={weather} color={colors.foreground} />
            </View>
          )}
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

      {/* ── DAMAGE INDICATOR (top-left, only when damaged) ────────── */}
      {health < 95 && (
        <View style={[styles.damagePanel, { backgroundColor: colors.hudBg }]} pointerEvents="none">
          <MaterialCommunityIcons name="car-wrench" size={11} color={healthColor} />
          <View style={[styles.damageTrack, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
            <View style={[styles.damageFill, { width: `${health}%` as any, backgroundColor: healthColor }]} />
          </View>
        </View>
      )}

      {/* ── DRIFT SCORE PANEL ───────────────────────────────────────── */}
      {isDriftMode && data.driftScore && (
        <View style={styles.driftPanel} pointerEvents="none">
          <Text style={[styles.driftTotal, { color: colors.accent }]}>
            {formatScore(data.driftScore.totalScore)}
          </Text>
          <View style={[styles.multiplierBadge, { borderColor: colors.accent }]}>
            <Text style={[styles.multiplierText, { color: colors.accent }]}>
              ×{data.driftScore.multiplier}
            </Text>
          </View>
          {data.driftScore.isActive && (
            <Text style={[styles.driftActive, { color: colors.gold }]}>
              +{formatScore(data.driftScore.currentDrift)}
            </Text>
          )}
          {data.driftScore.combo > 1 && (
            <Text style={[styles.comboText, { color: colors.primary }]}>
              COMBO ×{data.driftScore.combo}
            </Text>
          )}
        </View>
      )}

      {/* ── DRAG RACE INFO ──────────────────────────────────────────── */}
      {isDragMode && (
        <View style={styles.dragInfo} pointerEvents="none">
          {data.dragState === 'racing' && (
            <View style={[styles.dragTimeBox, { backgroundColor: colors.hudBg, borderColor: colors.accent }]}>
              <Text style={[styles.dragTimeLabel, { color: colors.mutedForeground }]}>ELAPSED</Text>
              <Text style={[styles.dragTimeValue, { color: colors.accent }]}>
                {formatTime(data.dragTime ?? 0)}
              </Text>
            </View>
          )}
          {data.topSpeed != null && data.topSpeed > 0 && (
            <View style={[styles.dragTopBox, { backgroundColor: colors.hudBg }]}>
              <Text style={[styles.dragTimeLabel, { color: colors.mutedForeground }]}>TOP</Text>
              <Text style={[styles.dragTopValue, { color: colors.foreground }]}>
                {Math.round(data.topSpeed)} <Text style={{ fontSize: 10 }}>km/h</Text>
              </Text>
            </View>
          )}
        </View>
      )}

      {/* ── MINIMAP ──────────────────────────────────────────────────── */}
      {data.minimap && (
        <View style={styles.minimapAnchor} pointerEvents="none">
          <MinimapOverlay data={data.minimap} color={colors.primary} />
        </View>
      )}

      {/* ── BOTTOM: Speed + Gear + RPM + Fuel + Damage ──────────────── */}
      <View style={styles.bottomBar} pointerEvents="none">
        {/* Speed */}
        <View style={[styles.speedBlock, { backgroundColor: colors.hudBg }]}>
          <Text style={[styles.speedValue, { color: colors.foreground }]}>
            {Math.round(Math.abs(data.speed))}
          </Text>
          <Text style={[styles.speedUnit, { color: colors.mutedForeground }]}>KM/H</Text>
        </View>

        {/* Gear */}
        <View style={[styles.gearBlock, { backgroundColor: colors.hudBg }]}>
          <Text style={[styles.gearLabel, { color: colors.mutedForeground }]}>GEAR</Text>
          <Text style={[styles.gearValue, { color: isRedline ? colors.primary : colors.foreground }]}>
            {data.gear}
          </Text>
        </View>

        {/* RPM + Fuel bar */}
        <View style={[styles.rpmBarOuter, { backgroundColor: colors.hudBg }]}>
          <Text style={[styles.rpmLabel, { color: colors.mutedForeground }]}>RPM</Text>
          <View style={styles.rpmTrack}>
            <View
              style={[
                styles.rpmFill,
                {
                  width: `${rpmPct * 100}%` as any,
                  backgroundColor: rpmColor,
                  opacity: isRedline ? (Math.sin(Date.now() / 80) * 0.3 + 0.9) : 1,
                },
              ]}
            />
            <View style={[styles.shiftMarker, { left: `${85}%` as any, borderColor: colors.gold }]} />
          </View>
          <Text style={[styles.rpmValue, { color: colors.mutedForeground }]}>
            {Math.round(data.rpm / 100) * 100}
          </Text>

          {/* Fuel bar */}
          <View style={styles.fuelRow}>
            <MaterialCommunityIcons name="fuel" size={9} color={fuelColor} />
            <View style={[styles.fuelTrack, { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
              <View style={[styles.fuelFill, { width: `${fuel * 100}%` as any, backgroundColor: fuelColor }]} />
            </View>
            {fuel < 0.20 && (
              <Text style={[styles.fuelWarning, { color: fuelColor }]}>LOW</Text>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 8,
    paddingTop: 4,
    gap: 6,
  },
  hudPanel: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
    minWidth: 52,
  },
  timePanel: {
    minWidth: 100,
    flex: 1,
  },
  lapLabel: {
    fontSize: 9,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 1,
  },
  lapValue: {
    fontSize: 16,
    fontFamily: 'Exo2_900Black',
    letterSpacing: 0.5,
  },
  lapTimeValue: {
    fontSize: 15,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 0.5,
  },
  bestTime: {
    fontSize: 9,
    fontFamily: 'Exo2_400Regular',
    letterSpacing: 0.5,
    marginTop: 1,
  },
  bestTimeBlock: {
    fontSize: 13,
    fontFamily: 'Exo2_700Bold',
  },
  posNumber: {
    fontSize: 22,
    fontFamily: 'Exo2_900Black',
    lineHeight: 24,
  },
  posSuffix: {
    fontSize: 11,
    fontFamily: 'Exo2_700Bold',
  },
  posOfTotal: {
    fontSize: 9,
    fontFamily: 'Exo2_400Regular',
  },
  topRight: {
    flexDirection: 'row',
    gap: 4,
    marginLeft: 'auto',
    alignItems: 'center',
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fpsBadge: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 4,
  },
  fpsText: {
    fontSize: 10,
    fontFamily: 'Exo2_700Bold',
  },
  // Damage panel
  damagePanel: {
    position: 'absolute',
    top: 46,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  damageTrack: {
    width: 60,
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  damageFill: {
    height: '100%',
    borderRadius: 3,
  },
  // Drift Panel
  driftPanel: {
    position: 'absolute',
    top: 60,
    left: 12,
    alignItems: 'flex-start',
    gap: 4,
  },
  driftTotal: {
    fontSize: 32,
    fontFamily: 'Exo2_900Black',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
  },
  multiplierBadge: {
    borderWidth: 1.5,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  multiplierText: {
    fontSize: 14,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 1,
  },
  driftActive: {
    fontSize: 20,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  comboText: {
    fontSize: 12,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 2,
  },
  // Drag info
  dragInfo: {
    position: 'absolute',
    top: 60,
    right: 12,
    alignItems: 'flex-end',
    gap: 6,
  },
  dragTimeBox: {
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
    minWidth: 100,
  },
  dragTimeLabel: {
    fontSize: 9,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 1.5,
  },
  dragTimeValue: {
    fontSize: 22,
    fontFamily: 'Exo2_900Black',
    letterSpacing: 0.5,
  },
  dragTopBox: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
  },
  dragTopValue: {
    fontSize: 18,
    fontFamily: 'Exo2_700Bold',
  },
  // Minimap
  minimapAnchor: {
    position: 'absolute',
    bottom: 96,
    right: 8,
  },
  minimapWrap: {
    width: MINIMAP_SIZE,
    height: MINIMAP_SIZE,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    overflow: 'hidden',
  },
  // Bottom
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingBottom: Platform.OS === 'web' ? 10 : 6,
    gap: 6,
  },
  speedBlock: {
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
    minWidth: 80,
  },
  speedValue: {
    fontSize: 36,
    fontFamily: 'Exo2_900Black',
    lineHeight: 40,
  },
  speedUnit: {
    fontSize: 9,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 2,
    marginTop: -2,
  },
  gearBlock: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    minWidth: 44,
  },
  gearLabel: {
    fontSize: 9,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 1,
  },
  gearValue: {
    fontSize: 28,
    fontFamily: 'Exo2_900Black',
    lineHeight: 32,
  },
  rpmBarOuter: {
    flex: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  rpmLabel: {
    fontSize: 9,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 1,
    marginBottom: 4,
  },
  rpmTrack: {
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 5,
    overflow: 'visible',
    position: 'relative',
  },
  rpmFill: {
    height: '100%',
    borderRadius: 5,
  },
  shiftMarker: {
    position: 'absolute',
    top: -3,
    width: 2,
    height: 16,
    borderLeftWidth: 1.5,
  },
  rpmValue: {
    fontSize: 9,
    fontFamily: 'Exo2_400Regular',
    marginTop: 3,
    textAlign: 'right',
  },
  // Fuel bar
  fuelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
  },
  fuelTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fuelFill: {
    height: '100%',
    borderRadius: 3,
  },
  fuelWarning: {
    fontSize: 8,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 1,
  },
});
