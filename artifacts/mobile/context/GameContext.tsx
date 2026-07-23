import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PlayerProgress, OwnedCar, UpgradeLevel } from '@/game/types';
import { UPGRADE_COSTS } from '@/constants/cars';

const STORAGE_KEY = '@racex_progress_v2';

const DEFAULT_UPGRADES: UpgradeLevel = {
  engine: 0,
  turbo: 0,
  suspension: 0,
  tires: 0,
  brakes: 0,
  transmission: 0,
};

const DEFAULT_PROGRESS: PlayerProgress = {
  credits: 5000,
  xp: 0,
  level: 1,
  ownedCars: [
    {
      carId: 'falcon_500',
      color: '#CC2200',
      upgrades: { ...DEFAULT_UPGRADES },
      totalRaces: 0,
    },
  ],
  selectedCarId: 'falcon_500',
  careerProgress: {},
  achievements: [],
  lastDailyReward: 0,
  dailyStreak: 0,
  totalRaces: 0,
  totalWins: 0,
};

function getLevelFromXP(xp: number): number {
  return Math.floor(1 + Math.sqrt(xp / 300));
}

function getXPForNextLevel(level: number): number {
  return Math.pow(level, 2) * 300;
}

interface GameContextValue {
  progress: PlayerProgress;
  isLoaded: boolean;
  addCredits: (amount: number) => void;
  spendCredits: (amount: number) => boolean;
  addXP: (amount: number) => void;
  buyCar: (carId: string, price: number) => boolean;
  selectCar: (carId: string) => void;
  setCarColor: (carId: string, color: string) => void;
  upgradeComponent: (carId: string, component: keyof UpgradeLevel) => boolean;
  completeRace: (raceId: string, position: number, credits: number, xp: number) => void;
  claimDailyReward: () => void;
  getSelectedCar: () => OwnedCar | undefined;
  xpToNextLevel: number;
  levelProgress: number; // 0-1
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<PlayerProgress>(DEFAULT_PROGRESS);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(raw => {
      if (raw) {
        try {
          const saved = JSON.parse(raw) as Partial<PlayerProgress>;
          setProgress({ ...DEFAULT_PROGRESS, ...saved });
        } catch { /* ignore parse errors */ }
      }
      setIsLoaded(true);
    });
  }, []);

  const save = useCallback((p: PlayerProgress) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  }, []);

  const update = useCallback((fn: (prev: PlayerProgress) => PlayerProgress) => {
    setProgress(prev => {
      const next = fn(prev);
      save(next);
      return next;
    });
  }, [save]);

  const addCredits = useCallback((amount: number) => {
    update(p => ({ ...p, credits: p.credits + amount }));
  }, [update]);

  const spendCredits = useCallback((amount: number): boolean => {
    let success = false;
    update(p => {
      if (p.credits >= amount) {
        success = true;
        return { ...p, credits: p.credits - amount };
      }
      return p;
    });
    return success;
  }, [update]);

  const addXP = useCallback((amount: number) => {
    update(p => {
      const newXP = p.xp + amount;
      const newLevel = getLevelFromXP(newXP);
      return { ...p, xp: newXP, level: newLevel };
    });
  }, [update]);

  const buyCar = useCallback((carId: string, price: number): boolean => {
    let success = false;
    update(p => {
      const alreadyOwned = p.ownedCars.some(c => c.carId === carId);
      if (alreadyOwned || p.credits < price) return p;
      success = true;
      const newCar: OwnedCar = {
        carId,
        color: '#CC2200',
        upgrades: { ...DEFAULT_UPGRADES },
        totalRaces: 0,
      };
      return { ...p, credits: p.credits - price, ownedCars: [...p.ownedCars, newCar] };
    });
    return success;
  }, [update]);

  const selectCar = useCallback((carId: string) => {
    update(p => ({ ...p, selectedCarId: carId }));
  }, [update]);

  const setCarColor = useCallback((carId: string, color: string) => {
    update(p => ({
      ...p,
      ownedCars: p.ownedCars.map(c => c.carId === carId ? { ...c, color } : c),
    }));
  }, [update]);

  const upgradeComponent = useCallback((carId: string, component: keyof UpgradeLevel): boolean => {
    let success = false;
    update(p => {
      const car = p.ownedCars.find(c => c.carId === carId);
      if (!car) return p;
      const level = car.upgrades[component];
      if (level >= 3) return p;
      const cost = UPGRADE_COSTS[level];
      if (p.credits < cost) return p;
      success = true;
      return {
        ...p,
        credits: p.credits - cost,
        ownedCars: p.ownedCars.map(c =>
          c.carId === carId
            ? { ...c, upgrades: { ...c.upgrades, [component]: level + 1 } }
            : c
        ),
      };
    });
    return success;
  }, [update]);

  const completeRace = useCallback((raceId: string, position: number, credits: number, xp: number) => {
    update(p => {
      const newXP = p.xp + xp;
      const wins = position === 1 ? p.totalWins + 1 : p.totalWins;
      return {
        ...p,
        credits: p.credits + credits,
        xp: newXP,
        level: getLevelFromXP(newXP),
        totalRaces: p.totalRaces + 1,
        totalWins: wins,
        careerProgress: {
          ...p.careerProgress,
          ...(raceId ? { [raceId]: 'completed' as const } : {}),
        },
      };
    });
  }, [update]);

  const claimDailyReward = useCallback(() => {
    const now = Date.now();
    update(p => {
      const oneDayMs = 86400000;
      if (now - p.lastDailyReward < oneDayMs) return p;
      const newStreak = (now - p.lastDailyReward < oneDayMs * 2) ? p.dailyStreak + 1 : 1;
      const reward = 200 + newStreak * 100;
      return {
        ...p,
        credits: p.credits + reward,
        lastDailyReward: now,
        dailyStreak: newStreak,
      };
    });
  }, [update]);

  const getSelectedCar = useCallback(() => {
    return progress.ownedCars.find(c => c.carId === progress.selectedCarId);
  }, [progress]);

  const currentLevelXP = getXPForNextLevel(progress.level - 1);
  const nextLevelXP = getXPForNextLevel(progress.level);
  const xpRange = nextLevelXP - currentLevelXP;
  const xpProgress = progress.xp - currentLevelXP;
  const levelProgress = Math.min(xpRange > 0 ? xpProgress / xpRange : 1, 1);

  const value: GameContextValue = {
    progress,
    isLoaded,
    addCredits,
    spendCredits,
    addXP,
    buyCar,
    selectCar,
    setCarColor,
    upgradeComponent,
    completeRace,
    claimDailyReward,
    getSelectedCar,
    xpToNextLevel: nextLevelXP - progress.xp,
    levelProgress,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
