import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { CarSpec } from '@/game/types';
import StatBar from './StatBar';

interface Props {
  car: CarSpec;
  isOwned?: boolean;
  isSelected?: boolean;
  onPress?: () => void;
  compact?: boolean;
}

function DrivetrainBadge({ type }: { type: string }) {
  const colors = useColors();
  return (
    <View style={[styles.badge, { borderColor: colors.border }]}>
      <Text style={[styles.badgeText, { color: colors.accent }]}>{type}</Text>
    </View>
  );
}

export default function CarCard({ car, isOwned = false, isSelected = false, onPress, compact = false }: Props) {
  const colors = useColors();

  const formattedPrice = car.price === 0
    ? 'FREE'
    : car.price.toLocaleString();

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      disabled={!onPress}
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: isSelected ? colors.primary : colors.border,
          borderWidth: isSelected ? 2 : 1,
        },
      ]}
    >
      {/* Car color swatch + name */}
      <View style={styles.header}>
        <View style={[styles.colorSwatch, { backgroundColor: car.color }]} />
        <View style={styles.nameBlock}>
          <Text style={[styles.brand, { color: colors.mutedForeground }]}>{car.brand}</Text>
          <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>{car.name}</Text>
        </View>
        <DrivetrainBadge type={car.drivetrain} />
        {isSelected && (
          <Ionicons name="checkmark-circle" size={18} color={colors.primary} style={{ marginLeft: 4 }} />
        )}
      </View>

      {/* Stats */}
      {!compact && (
        <View style={styles.stats}>
          <StatBar label="Speed" value={car.statsSpeed} color={colors.primary} compact />
          <StatBar label="Accel" value={car.statsAcceleration} color={colors.accent} compact />
          <StatBar label="Handling" value={car.statsHandling} color={colors.success} compact />
          <StatBar label="Braking" value={car.statsBraking} color={colors.warning} compact />
        </View>
      )}

      {/* Key specs row */}
      <View style={styles.specRow}>
        <SpecItem icon="speedometer" label={`${car.topSpeed} km/h`} colors={colors} />
        <SpecItem icon="engine" label={`${car.horsepower} hp`} colors={colors} />
        <SpecItem icon="car-cog" label={`${car.acceleration}s`} colors={colors} />
        {!isOwned && (
          <View style={styles.priceTag}>
            <MaterialCommunityIcons name="currency-usd" size={12} color={colors.gold} />
            <Text style={[styles.price, { color: colors.gold }]}>{formattedPrice}</Text>
          </View>
        )}
        {isOwned && (
          <View style={[styles.ownedBadge, { backgroundColor: colors.success + '22', borderColor: colors.success }]}>
            <Text style={[styles.ownedText, { color: colors.success }]}>OWNED</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

function SpecItem({ icon, label, colors }: { icon: any; label: string; colors: any }) {
  return (
    <View style={styles.specItem}>
      <MaterialCommunityIcons name={icon} size={12} color={colors.mutedForeground} />
      <Text style={[styles.specText, { color: colors.secondaryForeground }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  colorSwatch: {
    width: 24,
    height: 24,
    borderRadius: 4,
  },
  nameBlock: { flex: 1 },
  brand: {
    fontSize: 10,
    fontFamily: 'Exo2_600SemiBold',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  name: {
    fontSize: 15,
    fontFamily: 'Exo2_700Bold',
  },
  badge: {
    borderWidth: 1,
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 9,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 0.5,
  },
  stats: { marginBottom: 8 },
  specRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  specText: {
    fontSize: 11,
    fontFamily: 'Exo2_400Regular',
  },
  priceTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: 'auto',
  },
  price: {
    fontSize: 13,
    fontFamily: 'Exo2_700Bold',
  },
  ownedBadge: {
    marginLeft: 'auto',
    borderWidth: 1,
    borderRadius: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  ownedText: {
    fontSize: 9,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 0.5,
  },
});
