import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useSettings } from '@/context/SettingsContext';
import { GameSettings, CameraType } from '@/game/types';

function Section({ title, colors }: { title: string; colors: any }) {
  return (
    <Text style={[styles.section, { color: colors.mutedForeground }]}>{title}</Text>
  );
}

function ChoiceRow<T extends string>({
  label, icon, value, options, onChange, colors,
}: {
  label: string;
  icon: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  colors: any;
}) {
  return (
    <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
      <View style={styles.settingLabel}>
        <MaterialCommunityIcons name={icon as any} size={16} color={colors.mutedForeground} />
        <Text style={[styles.settingName, { color: colors.foreground }]}>{label}</Text>
      </View>
      <View style={styles.choiceBtns}>
        {options.map(o => (
          <TouchableOpacity
            key={o.id}
            onPress={() => { onChange(o.id); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            style={[
              styles.choiceBtn,
              {
                backgroundColor: value === o.id ? colors.primary + '22' : colors.card,
                borderColor: value === o.id ? colors.primary : colors.border,
              },
            ]}
            activeOpacity={0.8}
          >
            <Text style={[styles.choiceBtnText, { color: value === o.id ? colors.primary : colors.foreground }]}>
              {o.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function ToggleRow({
  label, icon, value, onChange, colors, hint,
}: {
  label: string; icon: string; value: boolean; onChange: (v: boolean) => void; colors: any; hint?: string;
}) {
  return (
    <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
      <View style={styles.settingLabel}>
        <MaterialCommunityIcons name={icon as any} size={16} color={colors.mutedForeground} />
        <View>
          <Text style={[styles.settingName, { color: colors.foreground }]}>{label}</Text>
          {hint && <Text style={[styles.settingHint, { color: colors.mutedForeground }]}>{hint}</Text>}
        </View>
      </View>
      <TouchableOpacity
        onPress={() => { onChange(!value); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
        style={[
          styles.toggle,
          { backgroundColor: value ? colors.primary : colors.border },
        ]}
        activeOpacity={0.85}
      >
        <View style={[
          styles.toggleThumb,
          { transform: [{ translateX: value ? 20 : 2 }] },
        ]} />
      </TouchableOpacity>
    </View>
  );
}

function VolumeRow({
  label, icon, value, onChange, colors,
}: {
  label: string; icon: string; value: number; onChange: (v: number) => void; colors: any;
}) {
  const steps = [0, 0.25, 0.5, 0.75, 1.0];
  return (
    <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
      <View style={styles.settingLabel}>
        <MaterialCommunityIcons name={icon as any} size={16} color={colors.mutedForeground} />
        <Text style={[styles.settingName, { color: colors.foreground }]}>{label}</Text>
      </View>
      <View style={styles.volumeSteps}>
        {steps.map(s => (
          <TouchableOpacity
            key={s}
            onPress={() => { onChange(s); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            style={[
              styles.volStep,
              {
                backgroundColor: value >= s ? colors.primary : colors.border,
                borderColor: value === s ? colors.primary : colors.border,
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { settings, updateSetting, resetSettings } = useSettings();

  const topInset = Platform.OS === 'web' ? 67 : insets.top;
  const bottomInset = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topInset + 4, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>SETTINGS</Text>
        <TouchableOpacity onPress={() => { resetSettings(); Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); }}>
          <Text style={[styles.resetText, { color: colors.primary }]}>RESET</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Graphics */}
        <Section title="GRAPHICS" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ChoiceRow
            label="Quality"
            icon="image-filter-hdr"
            value={settings.graphicsQuality}
            options={[
              { id: 'low', label: 'Low' },
              { id: 'medium', label: 'Med' },
              { id: 'high', label: 'High' },
              { id: 'ultra', label: 'Ultra' },
            ]}
            onChange={v => updateSetting('graphicsQuality', v)}
            colors={colors}
          />
          <ToggleRow
            label="Shadows"
            icon="weather-sunny"
            value={settings.shadows ?? true}
            onChange={v => updateSetting('shadows', v)}
            colors={colors}
            hint="Dynamic shadows (high/ultra only)"
          />
          <ToggleRow
            label="Motion Blur"
            icon="blur"
            value={settings.motionBlur ?? false}
            onChange={v => updateSetting('motionBlur', v)}
            colors={colors}
            hint="Camera motion blur at speed"
          />
          <ToggleRow
            label="Ambient Occlusion"
            icon="circle-half-full"
            value={settings.ambientOcclusion ?? false}
            onChange={v => updateSetting('ambientOcclusion', v)}
            colors={colors}
            hint="Contact shadows (high/ultra)"
          />
          <ToggleRow
            label="HDR"
            icon="brightness-7"
            value={settings.hdr ?? false}
            onChange={v => updateSetting('hdr', v)}
            colors={colors}
            hint="High dynamic range rendering"
          />
          <ToggleRow
            label="Show FPS"
            icon="speedometer"
            value={settings.showFPS}
            onChange={v => updateSetting('showFPS', v)}
            colors={colors}
          />
        </View>

        {/* Controls */}
        <Section title="CONTROLS" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ChoiceRow
            label="Steering"
            icon="gesture-swipe"
            value={settings.controlType}
            options={[
              { id: 'buttons', label: 'Buttons' },
              { id: 'tilt', label: 'Tilt' },
            ]}
            onChange={v => updateSetting('controlType', v)}
            colors={colors}
          />
          <ChoiceRow
            label="Camera"
            icon="camera"
            value={settings.cameraType}
            options={[
              { id: 'chase', label: 'Chase' },
              { id: 'cockpit', label: 'Cockpit' },
              { id: 'hood', label: 'Hood' },
              { id: 'bumper', label: 'Bumper' },
              { id: 'cinematic', label: 'Cine' },
            ]}
            onChange={v => updateSetting('cameraType', v as CameraType)}
            colors={colors}
          />
        </View>

        {/* Driving Aids */}
        <Section title="DRIVING AIDS" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ToggleRow
            label="Auto Gearbox"
            icon="car-shift-pattern"
            value={settings.autoGear}
            onChange={v => updateSetting('autoGear', v)}
            colors={colors}
          />
          <ToggleRow
            label="ABS"
            icon="car-brake-abs"
            value={settings.abs}
            onChange={v => updateSetting('abs', v)}
            colors={colors}
            hint="Anti-lock braking system"
          />
          <ToggleRow
            label="TCS"
            icon="car-traction-control"
            value={settings.tcs}
            onChange={v => updateSetting('tcs', v)}
            colors={colors}
            hint="Traction control system"
          />
          <ToggleRow
            label="ESC"
            icon="car-esp"
            value={settings.esc}
            onChange={v => updateSetting('esc', v)}
            colors={colors}
            hint="Electronic stability control"
          />
        </View>

        {/* Audio */}
        <Section title="AUDIO" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <VolumeRow
            label="SFX Volume"
            icon="volume-high"
            value={settings.sfxVolume}
            onChange={v => updateSetting('sfxVolume', v)}
            colors={colors}
          />
          <VolumeRow
            label="Music Volume"
            icon="music"
            value={settings.musicVolume}
            onChange={v => updateSetting('musicVolume', v)}
            colors={colors}
          />
        </View>

        {/* Units */}
        <Section title="DISPLAY" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ChoiceRow
            label="Speed Units"
            icon="speedometer-slow"
            value={settings.units}
            options={[
              { id: 'metric', label: 'KM/H' },
              { id: 'imperial', label: 'MPH' },
            ]}
            onChange={v => updateSetting('units', v)}
            colors={colors}
          />
        </View>

        {/* Info */}
        <View style={[styles.infoCard, { borderColor: colors.border }]}>
          <Text style={[styles.infoTitle, { color: colors.foreground }]}>RaceX Racing Simulator</Text>
          <Text style={[styles.infoVersion, { color: colors.mutedForeground }]}>Version 1.0.0</Text>
          <Text style={[styles.infoSub, { color: colors.mutedForeground }]}>
            Built on Expo + Three.js • All rights reserved
          </Text>
        </View>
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
  headerTitle: { flex: 1, fontSize: 16, fontFamily: 'Exo2_900Black', letterSpacing: 3 },
  resetText: { fontSize: 11, fontFamily: 'Exo2_700Bold', letterSpacing: 1 },
  content: { paddingHorizontal: 14, paddingTop: 12, gap: 8 },
  section: {
    fontSize: 9, fontFamily: 'Exo2_700Bold', letterSpacing: 2.5,
    marginTop: 4, paddingHorizontal: 2,
  },
  card: {
    borderWidth: 1, borderRadius: 10, overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  settingLabel: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  settingName: { fontSize: 13, fontFamily: 'Exo2_700Bold' },
  settingHint: { fontSize: 9, fontFamily: 'Exo2_400Regular', marginTop: 1 },
  choiceBtns: { flexDirection: 'row', gap: 4 },
  choiceBtn: {
    borderWidth: 1, borderRadius: 5, paddingHorizontal: 8, paddingVertical: 5,
  },
  choiceBtnText: { fontSize: 10, fontFamily: 'Exo2_700Bold' },
  toggle: {
    width: 44, height: 24, borderRadius: 12,
    justifyContent: 'center',
  },
  toggleThumb: {
    width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff',
  },
  volumeSteps: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  volStep: { width: 22, height: 10, borderRadius: 5, borderWidth: 1 },
  infoCard: {
    borderWidth: 1, borderRadius: 10, padding: 16, alignItems: 'center', gap: 4, marginTop: 8,
  },
  infoTitle: { fontSize: 14, fontFamily: 'Exo2_700Bold' },
  infoVersion: { fontSize: 11, fontFamily: 'Exo2_400Regular' },
  infoSub: { fontSize: 9, fontFamily: 'Exo2_400Regular', textAlign: 'center' },
});
