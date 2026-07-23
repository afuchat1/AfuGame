import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useGame } from '@/context/GameContext';
import { CARS, UPGRADE_COSTS, getUpgradedStats } from '@/constants/cars';
import { UpgradeLevel, OwnedCar } from '@/game/types';
import CarCard from '@/components/CarCard';
import StatBar from '@/components/StatBar';
import RaceButton from '@/components/RaceButton';

const CAR_COLORS = ['#CC2200','#0044BB','#FF7700','#006622','#882200','#880088','#006688','#CCAA00'];

type Tab = 'owned' | 'shop';

const UPGRADE_KEYS: Array<{ key: keyof UpgradeLevel; label: string; icon: string }> = [
  { key: 'engine', label: 'Engine', icon: 'engine' },
  { key: 'turbo', label: 'Turbo', icon: 'turbine' },
  { key: 'suspension', label: 'Suspension', icon: 'car-cog' },
  { key: 'tires', label: 'Tires', icon: 'tire' },
  { key: 'brakes', label: 'Brakes', icon: 'car-brake-alert' },
  { key: 'transmission', label: 'Gearbox', icon: 'cog-transfer' },
];

export default function GarageScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { progress, buyCar, selectCar, setCarColor, upgradeComponent } = useGame();

  const [tab, setTab] = useState<Tab>('owned');
  const [selectedCarId, setSelectedCarId] = useState(progress.selectedCarId);

  const topInset = Platform.OS === 'web' ? 67 : insets.top;
  const bottomInset = Platform.OS === 'web' ? 34 : insets.bottom;

  const ownedCar = progress.ownedCars.find(c => c.carId === selectedCarId);
  const carSpec = CARS.find(c => c.id === selectedCarId);
  const upgradedStats = ownedCar && carSpec
    ? getUpgradedStats(carSpec, ownedCar.upgrades)
    : null;

  const handleBuy = (carId: string, price: number) => {
    const ok = buyCar(carId, price);
    if (ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSelectedCarId(carId);
      setTab('owned');
    } else {
      Alert.alert('Not enough credits', 'Earn more credits by winning races.');
    }
  };

  const handleUpgrade = (component: keyof UpgradeLevel) => {
    const ok = upgradeComponent(selectedCarId, component);
    if (ok) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else {
      Alert.alert('Upgrade failed', 'Not enough credits or already at max level.');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topInset + 4, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>GARAGE</Text>
        <View style={styles.creditsRow}>
          <MaterialCommunityIcons name="currency-usd" size={14} color={colors.gold} />
          <Text style={[styles.credits, { color: colors.gold }]}>
            {progress.credits.toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        {/* LEFT panel - car list */}
        <View style={[styles.leftPanel, { borderRightColor: colors.border }]}>
          {/* Tabs */}
          <View style={[styles.tabs, { borderBottomColor: colors.border }]}>
            {(['owned', 'shop'] as Tab[]).map(t => (
              <TouchableOpacity
                key={t}
                onPress={() => setTab(t)}
                style={[
                  styles.tab,
                  { borderBottomColor: tab === t ? colors.primary : 'transparent' },
                ]}
              >
                <Text style={[styles.tabLabel, {
                  color: tab === t ? colors.primary : colors.mutedForeground,
                }]}>
                  {t.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
          >
            {tab === 'owned' && progress.ownedCars.map(oc => {
              const spec = CARS.find(c => c.id === oc.carId);
              if (!spec) return null;
              return (
                <CarCard
                  key={oc.carId}
                  car={spec}
                  isOwned
                  isSelected={selectedCarId === oc.carId}
                  onPress={() => {
                    setSelectedCarId(oc.carId);
                    selectCar(oc.carId);
                  }}
                  compact
                />
              );
            })}
            {tab === 'shop' && CARS.filter(c => !progress.ownedCars.some(o => o.carId === c.id)).map(car => (
              <View key={car.id}>
                <CarCard
                  car={car}
                  isOwned={false}
                  onPress={() => setSelectedCarId(car.id)}
                  compact
                />
                {progress.level >= car.unlockLevel && (
                  <RaceButton
                    title={`BUY • ${car.price.toLocaleString()}`}
                    onPress={() => handleBuy(car.id, car.price)}
                    variant="primary"
                    size="sm"
                    fullWidth
                  />
                )}
                {progress.level < car.unlockLevel && (
                  <Text style={[styles.lockText, { color: colors.mutedForeground }]}>
                    Unlock at level {car.unlockLevel}
                  </Text>
                )}
              </View>
            ))}
          </ScrollView>
        </View>

        {/* RIGHT panel - detail */}
        {carSpec && ownedCar ? (
          <ScrollView style={styles.rightPanel} showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.rightContent}>
            {/* Car preview */}
            <View style={[styles.carPreviewBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <MaterialCommunityIcons name="car-sports" size={72} color={ownedCar.color} />
              <Text style={[styles.carPreviewName, { color: colors.foreground }]}>{carSpec.name}</Text>
              <Text style={[styles.carPreviewBrand, { color: colors.mutedForeground }]}>{carSpec.brand}</Text>
            </View>

            {/* Color picker */}
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>PAINT</Text>
            <View style={styles.colorRow}>
              {CAR_COLORS.map(c => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setCarColor(selectedCarId, c)}
                  style={[
                    styles.colorDot,
                    { backgroundColor: c, borderColor: ownedCar.color === c ? '#fff' : 'transparent' },
                  ]}
                />
              ))}
            </View>

            {/* Upgrades */}
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>UPGRADES</Text>
            {UPGRADE_KEYS.map(({ key, label, icon }) => {
              const level = ownedCar.upgrades[key];
              const isMax = level >= 3;
              const nextCost = isMax ? 0 : UPGRADE_COSTS[level];
              return (
                <View key={key} style={[styles.upgradeRow, { borderColor: colors.border }]}>
                  <MaterialCommunityIcons name={icon as any} size={18} color={colors.accent} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.upgradeName, { color: colors.foreground }]}>{label}</Text>
                    <View style={styles.upgradeStars}>
                      {[0, 1, 2].map(i => (
                        <View
                          key={i}
                          style={[
                            styles.upgradeStar,
                            { backgroundColor: i < level ? colors.primary : colors.border },
                          ]}
                        />
                      ))}
                    </View>
                  </View>
                  {!isMax ? (
                    <TouchableOpacity
                      onPress={() => handleUpgrade(key)}
                      style={[styles.upgradeBtn, { borderColor: colors.primary }]}
                    >
                      <Text style={[styles.upgradeCost, { color: colors.primary }]}>
                        {nextCost.toLocaleString()}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={[styles.maxText, { color: colors.success }]}>MAX</Text>
                  )}
                </View>
              );
            })}

            {/* Stats */}
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>PERFORMANCE</Text>
            <StatBar label="Speed" value={carSpec.statsSpeed + ownedCar.upgrades.engine * 4} color={colors.primary} />
            <StatBar label="Acceleration" value={carSpec.statsAcceleration + ownedCar.upgrades.turbo * 4} color={colors.accent} />
            <StatBar label="Handling" value={carSpec.statsHandling + ownedCar.upgrades.suspension * 3 + ownedCar.upgrades.tires * 3} color={colors.success} />
            <StatBar label="Braking" value={carSpec.statsBraking + ownedCar.upgrades.brakes * 4} color={colors.warning} />

            <View style={{ height: bottomInset + 8 }} />
          </ScrollView>
        ) : carSpec && !ownedCar ? (
          <View style={styles.rightPanel}>
            <ScrollView contentContainerStyle={styles.rightContent}>
              <MaterialCommunityIcons name="car-sports" size={72} color={carSpec.color} />
              <Text style={[styles.carPreviewName, { color: colors.foreground }]}>{carSpec.name}</Text>
              <Text style={[styles.carPreviewBrand, { color: colors.mutedForeground }]}>{carSpec.description}</Text>
              <StatBar label="Speed" value={carSpec.statsSpeed} color={colors.primary} />
              <StatBar label="Acceleration" value={carSpec.statsAcceleration} color={colors.accent} />
              <StatBar label="Handling" value={carSpec.statsHandling} color={colors.success} />
              <StatBar label="Braking" value={carSpec.statsBraking} color={colors.warning} />
            </ScrollView>
          </View>
        ) : (
          <View style={styles.rightPanel}>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Select a car</Text>
          </View>
        )}
      </View>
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
  backBtn: { padding: 4 },
  headerTitle: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Exo2_900Black',
    letterSpacing: 3,
  },
  creditsRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  credits: { fontSize: 14, fontFamily: 'Exo2_700Bold' },
  body: { flex: 1, flexDirection: 'row' },
  leftPanel: {
    width: 220,
    borderRightWidth: 1,
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 2,
  },
  tabLabel: {
    fontSize: 11,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 1,
  },
  listContent: { padding: 10 },
  rightPanel: { flex: 1 },
  rightContent: { padding: 16, alignItems: 'flex-start' },
  carPreviewBox: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  carPreviewName: {
    fontSize: 20,
    fontFamily: 'Exo2_700Bold',
    marginTop: 8,
  },
  carPreviewBrand: {
    fontSize: 12,
    fontFamily: 'Exo2_400Regular',
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 10,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 2,
    marginBottom: 8,
    marginTop: 12,
  },
  colorRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  colorDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
  },
  upgradeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
    gap: 10,
    width: '100%',
  },
  upgradeName: {
    fontSize: 13,
    fontFamily: 'Exo2_600SemiBold',
    marginBottom: 4,
  },
  upgradeStars: {
    flexDirection: 'row',
    gap: 4,
  },
  upgradeStar: {
    width: 14,
    height: 4,
    borderRadius: 2,
  },
  upgradeBtn: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  upgradeCost: {
    fontSize: 11,
    fontFamily: 'Exo2_700Bold',
  },
  maxText: {
    fontSize: 10,
    fontFamily: 'Exo2_700Bold',
    letterSpacing: 1,
  },
  lockText: {
    fontSize: 11,
    fontFamily: 'Exo2_600SemiBold',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: 'Exo2_400Regular',
    padding: 20,
    textAlign: 'center',
  },
});
