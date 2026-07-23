import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Platform, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useColors } from '@/hooks/useColors';
import { useSettings } from '@/context/SettingsContext';
import { useGame } from '@/context/GameContext';
import { GameSettings } from '@/game/types';

type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
type ControlType = 'buttons' | 'tilt';

function SectionHeader({ label, colors }: { label: string; colors: any }) {
  return (
    <Text style={[styles.sectionHeader, { color: colors.mutedForeground }]}>{label}</Text>
  );
}

function ToggleRow({
  icon, label, value, onToggle, colors,
}: { icon: any; label: string; value: boolean; onToggle: (v: boolean) => void; colors: any }) {
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <MaterialCommunityIcons name={icon} size={18} color={colors.accent} style={styles.rowIcon} />
      <Text style={[styles.rowLabel, { color: colors.foreground }]}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={value ? '#fff' : colors.mutedForeground}
      />
    </View>
  );
}

function VolumeRow({
  icon, label, value, onChange, colors,
}: { icon: any; label: string; value: number; onChange: (v: number) => void; colors: any }) {
  const steps = [0, 0.25, 0.5, 0.75, 1.0];
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <MaterialCommunityIcons name={icon} size={18} color={colors.accent} style={styles.rowIcon} />
      <Text style={[styles.rowLabel, { color: colors.foreground }]}>{label}</Text>
      <View style={styles.volumeSteps}>
        {steps.map(s => (
          <TouchableOpacity
            key={s}
            onPress={() => onChange(s)}
            style={[
              styles.volStep,
              { backgroundColor: value >= s ? colors.primary : colors.secondary, borderColor: colors.border },
            ]}
          />
        ))}
      </View>
    </View>
  );
}

function ChoiceRow({
  icon, label, choices, value, onChange, colors,
}: { icon: any; label: string; choices: string[]; value: string; onChange: (v: string) => void; colors: any }) {
  return (
    <View style={[styles.choiceRow, { borderBottomColor: colors.border }]}>
      <View style={styles.choiceHeader}>
        <MaterialCommunityIcons name={icon} size={18} color={colors.accent} style={styles.rowIcon} />
        <Text style={[styles.rowLabel, { color: colors.foreground }]}>{label}</Text>
      </View>
      <View style={styles.choiceBtns}>
        {choices.map(c => (
          <TouchableOpacity
            key={c}
            onPress={() => onChange(c)}
            style={[
              styles.choiceBtn,
              {
                backgroundColor: value === c ? colors.primary : colors.secondary,
                borderColor: value === c ? colors.primary : colors.border,
              },
            ]}
            activeOpacity={0.8}
          >
            <Text style={[styles.choiceBtnText, { color: value === c ? '#fff' : colors.mutedForeground }]}>
              {c.toUpperCase()}
            </Text>
          </TouchableOpacity>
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
  const { progress } = useGame();

  const topInset = Platform.OS === 'web' ? 67 : insets.top;
  const bottomInset = Platform.OS === 'web' ? 34 : insets.bottom;

  const handleReset = () => {
    Alert.alert(
      'Reset Settings',
      'Reset all settings to defaults?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: resetSettings },
      ]
    );
  };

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
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>SETTINGS</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset + 20 }]}
      >
        {/* Graphics */}
        <SectionHeader label="GRAPHICS" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ChoiceRow
            icon="monitor"
            label="Quality"
            choices={['low', 'medium', 'high', 'ultra']}
            value={settings.graphicsQuality}
            onChange={(v) => updateSetting('graphicsQuality', v as GraphicsQuality)}
            colors={colors}
          />
          <ToggleRow
            icon="speedometer"
            label="Show FPS"
            value={settings.showFPS}
            onToggle={(v) => updateSetting('showFPS', v)}
            colors={colors}
          />
        </View>

        {/* Controls */}
        <SectionHeader label="CONTROLS" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ChoiceRow
            icon="controller-classic"
            label="Control Type"
            choices={['buttons', 'tilt']}
            value={settings.controlType}
            onChange={(v) => updateSetting('controlType', v as ControlType)}
            colors={colors}
          />
          <ChoiceRow
            icon="camera"
            label="Camera"
            choices={['chase', 'cockpit', 'hood', 'bumper']}
            value={settings.cameraType}
            onChange={(v) => updateSetting('cameraType', v as GameSettings['cameraType'])}
            colors={colors}
          />
        </View>

        {/* Driver Aids */}
        <SectionHeader label="DRIVER AIDS" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ToggleRow
            icon="car-brake-alert"
            label="ABS (Anti-lock Braking)"
            value={settings.abs}
            onToggle={(v) => updateSetting('abs', v)}
            colors={colors}
          />
          <ToggleRow
            icon="car-traction-control"
            label="Traction Control"
            value={settings.tcs}
            onToggle={(v) => updateSetting('tcs', v)}
            colors={colors}
          />
          <ToggleRow
            icon="cog-transfer"
            label="Automatic Gears"
            value={settings.autoGear}
            onToggle={(v) => updateSetting('autoGear', v)}
            colors={colors}
          />
        </View>

        {/* Audio */}
        <SectionHeader label="AUDIO" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <VolumeRow
            icon="volume-high"
            label="Sound Effects"
            value={settings.sfxVolume}
            onChange={(v) => updateSetting('sfxVolume', v)}
            colors={colors}
          />
          <VolumeRow
            icon="music"
            label="Music"
            value={settings.musicVolume}
            onChange={(v) => updateSetting('musicVolume', v)}
            colors={colors}
          />
        </View>

        {/* About */}
        <SectionHeader label="ABOUT" colors={colors} />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <MaterialCommunityIcons name="information" size={18} color={colors.accent} style={styles.rowIcon} />
            <Text style={[styles.rowLabel, { color: colors.foreground }]}>Version</Text>
            <Text style={[styles.rowValue, { color: colors.mutedForeground }]}>1.0.0</Text>
          </View>
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <MaterialCommunityIcons name="account" size={18} color={colors.accent} style={styles.rowIcon} />
            <Text style={[styles.rowLabel, { color: colors.foreground }]}>Total Races</Text>
            <Text style={[styles.rowValue, { color: colors.mutedForeground }]}>{progress.totalRaces}</Text>
          </View>
          <View style={[styles.row, { borderBottomColor: 'transparent' }]}>
            <MaterialCommunityIcons name="trophy" size={18} color={colors.accent} style={styles.rowIcon} />
            <Text style={[styles.rowLabel, { color: colors.foreground }]}>Total Wins</Text>
            <Text style={[styles.rowValue, { color: colors.gold }]}>{progress.totalWins}</Text>
          </View>
        </View>

        {/* Reset */}
        <TouchableOpacity
          onPress={handleReset}
          style={[styles.resetBtn, { backgroundColor: colors.destructive + '22', borderColor: colors.destructive }]}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="restore" size={18} color={colors.destructive} />
          <Text style={[styles.resetText, { color: colors.destructive }]}>RESET SETTINGS</Text>
        </TouchableOpacity>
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
    gap: 12,
  },
  headerTitle: { fontSize: 16, fontFamily: 'Exo2_900Black', letterSpacing: 3 },
  content: { padding: 14 },
  sectionHeader: {
    fontSize: 10,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 2,
    marginBottom: 6,
    marginTop: 14,
  },
  card: {
    borderWidth: 1,
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  rowIcon: { marginRight: 12 },
  rowLabel: { flex: 1, fontSize: 13, fontFamily: 'Exo2_600SemiBold' },
  rowValue: { fontSize: 12, fontFamily: 'Exo2_400Regular' },
  choiceRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  choiceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  choiceBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  choiceBtn: {
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  choiceBtnText: {
    fontSize: 10,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 0.5,
  },
  volumeSteps: {
    flexDirection: 'row',
    gap: 4,
  },
  volStep: {
    width: 22,
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 12,
    marginTop: 16,
  },
  resetText: {
    fontSize: 13,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 1.5,
  },
});
