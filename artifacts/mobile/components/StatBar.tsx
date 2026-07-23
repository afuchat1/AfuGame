import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useColors } from '@/hooks/useColors';

interface Props {
  label: string;
  value: number; // 0-100
  maxValue?: number;
  color?: string;
  showValue?: boolean;
  compact?: boolean;
}

export default function StatBar({ label, value, maxValue = 100, color, showValue = true, compact = false }: Props) {
  const colors = useColors();
  const pct = Math.min(value / maxValue, 1);
  const barColor = color ?? colors.primary;

  return (
    <View style={[styles.container, compact && styles.compact]}>
      <Text style={[styles.label, { color: colors.mutedForeground }, compact && styles.labelCompact]}>
        {label}
      </Text>
      <View style={styles.row}>
        <View style={[styles.track, { backgroundColor: colors.border }]}>
          <View
            style={[
              styles.fill,
              {
                width: `${pct * 100}%` as any,
                backgroundColor: barColor,
              },
            ]}
          />
        </View>
        {showValue && (
          <Text style={[styles.value, { color: colors.foreground }, compact && styles.valueCompact]}>
            {Math.round(value)}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 8 },
  compact: { marginBottom: 4 },
  label: {
    fontSize: 11,
    fontFamily: 'Exo2_600SemiBold',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  labelCompact: { fontSize: 10, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  track: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
  value: {
    fontSize: 12,
    fontFamily: 'Exo2_700Bold',
    minWidth: 28,
    textAlign: 'right',
  },
  valueCompact: { fontSize: 10, minWidth: 22 },
});
