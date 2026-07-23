import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PlayerProgress, OwnedCar, UpgradeLevel } from '@/game/types';
import { UPGRADE_COSTS } from '@/constants/cars';
import { ACHIEVEMENTS, getAchievementById } from '@/constants/achievements';

const STORAGE_KEY = '@racex_progress_v3';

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
      carId: 'city_hawk',
      color: '#3399FF',
      upgrades: { ...DEFAULT_UPGRADES },
      totalRaces: 0,
    },
  ],
  selectedCarId: 'city_hawk',
  careerProgress: {},
  achievements: [],
  lastDailyReward: 0,
  dailyStreak: 0,
  totalRaces: 0,
  totalWins: 0,
  totalPodiums: 0,
  topSpeedRecord: 0,
  bestDriftScore: 0,
  bestDragTime: 0,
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
  completeRace: (
    raceId: string | null,
    position: number,
    credits: number,
    xp: number,
    extras?: {
      topSpeed?: number;
      driftScore?: number;
      dragTime?: number;
      lapTime?: number;
      carId?: string;
    }
  ) => string[]; // returns newly unlocked achievement ids
  unlockAchievement: (id: string) => boolean;
  checkAchievements: (progress: PlayerProgress) => string[];
  claimDailyReward: () => number; // returns reward amount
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
          setProgress({
            ...DEFAULT_PROGRESS,
            ...saved,
            // Ensure ownedCars always has at least the starter
            ownedCars: saved.ownedCars?.length
              ? saved.ownedCars
              : DEFAULT_PROGRESS.ownedCars,
          });
        } catch { /* ignore parse errors */ }
      }
      setIsLoaded(true);
    });
  }, []);

  const save = useCallback((p: PlayerProgress) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  }, []);

  const update = useCallback((fn: (prev: PlayerProgress) => PlayerProgress) => {
    let next: PlayerProgress = DEFAULT_PROGRESS;
    setProgress(prev => {
      next = fn(prev);
      save(next);
      return next;
    });
    return next;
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
      const currentLevel = car.upgrades[component];
      if (currentLevel >= 3) return p;
      const cost = UPGRADE_COSTS[currentLevel];
      if (p.credits < cost) return p;
      success = true;
      return {
        ...p,
        credits: p.credits - cost,
        ownedCars: p.ownedCars.map(c =>
          c.carId === carId
            ? { ...c, upgrades: { ...c.upgrades, [component]: currentLevel + 1 } }
            : c
        ),
      };
    });
    return success;
  }, [update]);

  const unlockAchievement = useCallback((id: string): boolean => {
    let newlyUnlocked = false;
    update(p => {
      if (p.achievements.includes(id)) return p;
      const def = getAchievementById(id);
      if (!def) return p;
      newlyUnlocked = true;
      return {
        ...p,
        achievements: [...p.achievements, id],
        credits: p.credits + def.creditReward,
        xp: p.xp + def.xpReward,
        level: getLevelFromXP(p.xp + def.xpReward),
      };
    });
    return newlyUnlocked;
  }, [update]);

  const checkAchievements = useCallback((p: PlayerProgress): string[] => {
    const newly: string[] = [];
    const check = (id: string, condition: boolean) => {
      if (condition && !p.achievements.includes(id)) newly.push(id);
    };

    check('first_race', p.totalRaces >= 1);
    check('first_win', p.totalWins >= 1);
    check('podium_3', p.totalPodiums >= 3);
    check('win_10', p.totalWins >= 10);
    check('win_50', p.totalWins >= 50);
    check('races_25', p.totalRaces >= 25);
    check('races_100', p.totalRaces >= 100);
    check('speed_200', p.topSpeedRecord >= 200);
    check('speed_300', p.topSpeedRecord >= 300);
    check('first_drift', p.bestDriftScore > 0);
    check('drift_10k', p.bestDriftScore >= 10000);
    check('drift_50k', p.bestDriftScore >= 50000);
    check('first_drag', p.bestDragTime > 0 && p.bestDragTime < 9999);
    check('drag_sub10', p.bestDragTime > 0 && p.bestDragTime < 10);
    check('own_3_cars', p.ownedCars.length >= 3);
    check('own_5_cars', p.ownedCars.length >= 5);
    check('own_all_cars', p.ownedCars.length >= 10);
    check('first_upgrade', p.ownedCars.some(c =>
      Object.values(c.upgrades).some(v => v > 0)
    ));
    check('max_one_component', p.ownedCars.some(c =>
      Object.values(c.upgrades).some(v => v >= 3)
    ));
    check('fully_upgrade_car', p.ownedCars.some(c =>
      Object.values(c.upgrades).every(v => v >= 3)
    ));
    check('level_5', p.level >= 5);
    check('level_10', p.level >= 10);
    check('level_20', p.level >= 20);
    check('daily_7', p.dailyStreak >= 7);
    check('daily_30', p.dailyStreak >= 30);

    // Career cups
    const rookieRaces = ['r1', 'r2', 'r3'];
    const amateurRaces = ['a1', 'a2', 'a3', 'a4'];
    const proRaces = ['p1', 'p2', 'p3', 'p4'];
    const eliteRaces = ['e1', 'e2', 'e3', 'e4'];
    check('career_rookie', rookieRaces.every(id => p.careerProgress[id] === 'completed'));
    check('career_amateur', amateurRaces.every(id => p.careerProgress[id] === 'completed'));
    check('career_pro', proRaces.every(id => p.careerProgress[id] === 'completed'));
    check('career_elite', eliteRaces.every(id => p.careerProgress[id] === 'completed'));

    return newly;
  }, []);

  const completeRace = useCallback((
    raceId: string | null,
    position: number,
    credits: number,
    xp: number,
    extras?: {
      topSpeed?: number;
      driftScore?: number;
      dragTime?: number;
      lapTime?: number;
      carId?: string;
    }
  ): string[] => {
    let newAchievements: string[] = [];

    update(p => {
      const careerUpdate = raceId
        ? { ...p.careerProgress, [raceId]: position <= 3 ? 'completed' as const : p.careerProgress[raceId] }
        : p.careerProgress;

      const newXP = p.xp + xp;
      const newLevel = getLevelFromXP(newXP);

      // Update owned car stats
      const updatedCars = p.ownedCars.map(c => {
        if (c.carId !== (extras?.carId ?? p.selectedCarId)) return c;
        const newLap = extras?.lapTime;
        return {
          ...c,
          totalRaces: c.totalRaces + 1,
          bestLapTime: newLap && newLap > 0
            ? (c.bestLapTime ? Math.min(c.bestLapTime, newLap) : newLap)
            : c.bestLapTime,
        };
      });

      const updatedProgress: PlayerProgress = {
        ...p,
        credits: p.credits + credits,
        xp: newXP,
        level: newLevel,
        totalRaces: p.totalRaces + 1,
        totalWins: position === 1 ? p.totalWins + 1 : p.totalWins,
        totalPodiums: position <= 3 ? p.totalPodiums + 1 : p.totalPodiums,
        careerProgress: careerUpdate,
        ownedCars: updatedCars,
        topSpeedRecord: extras?.topSpeed
          ? Math.max(p.topSpeedRecord, extras.topSpeed)
          : p.topSpeedRecord,
        bestDriftScore: extras?.driftScore
          ? Math.max(p.bestDriftScore, extras.driftScore)
          : p.bestDriftScore,
        bestDragTime: extras?.dragTime && extras.dragTime > 0
          ? (p.bestDragTime > 0 ? Math.min(p.bestDragTime, extras.dragTime) : extras.dragTime)
          : p.bestDragTime,
      };

      newAchievements = checkAchievements(updatedProgress);
      // Unlock all newly earned achievements
      if (newAchievements.length > 0) {
        let bonusCredits = 0;
        let bonusXP = 0;
        for (const achId of newAchievements) {
          if (!updatedProgress.achievements.includes(achId)) {
            const def = getAchievementById(achId);
            if (def) {
              bonusCredits += def.creditReward;
              bonusXP += def.xpReward;
            }
          }
        }
        const finalXP = updatedProgress.xp + bonusXP;
        return {
          ...updatedProgress,
          achievements: [...updatedProgress.achievements, ...newAchievements],
          credits: updatedProgress.credits + bonusCredits,
          xp: finalXP,
          level: getLevelFromXP(finalXP),
        };
      }

      return updatedProgress;
    });

    return newAchievements;
  }, [update, checkAchievements]);

  const claimDailyReward = useCallback((): number => {
    let reward = 0;
    const now = Date.now();
    update(p => {
      const oneDayMs = 86400000;
      if (now - p.lastDailyReward < oneDayMs) return p;
      const newStreak = (now - p.lastDailyReward < oneDayMs * 2) ? p.dailyStreak + 1 : 1;
      reward = 200 + newStreak * 100;
      return {
        ...p,
        credits: p.credits + reward,
        lastDailyReward: now,
        dailyStreak: newStreak,
      };
    });
    return reward;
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
    unlockAchievement,
    checkAchievements,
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
