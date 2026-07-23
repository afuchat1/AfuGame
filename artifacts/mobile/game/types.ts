export interface CarSpec {
  id: string;
  name: string;
  brand: string;
  horsepower: number;
  torque: number; // Nm
  weight: number; // kg
  topSpeed: number; // km/h
  acceleration: number; // 0-100 km/h in seconds
  drivetrain: 'FWD' | 'RWD' | 'AWD';
  gearRatios: number[];
  suspension: number; // 0-1
  tireGrip: number; // 0-1
  brakePerformance: number; // 0-1
  fuelCapacity: number;
  color: string; // default hex color
  price: number; // credits (0 = free starter)
  unlockLevel: number;
  statsSpeed: number; // 0-100 display stat
  statsAcceleration: number;
  statsHandling: number;
  statsBraking: number;
  description: string;
}

export interface TrackDef {
  id: string;
  name: string;
  location: string;
  environment: 'city' | 'mountains' | 'desert' | 'circuit';
  difficulty: 'easy' | 'medium' | 'hard';
  lapLength: number; // approx meters
  controlPoints: [number, number][]; // [x, z]
  groundColor: number; // THREE hex
  roadColor: number;
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  barrierColor: number;
  environmentObjects: Array<{
    type: 'tree' | 'building' | 'rock';
    x: number;
    z: number;
    scale: number;
    color: number;
  }>;
  unlockLevel: number;
}

export interface CarPhysicsState {
  x: number;
  z: number;
  heading: number; // radians, 0 = facing +Z
  speed: number; // m/s
  rpm: number;
  gear: number; // 1-6
  lapCount: number; // completed laps
  lapProgress: number; // 0-1
  lastProgress: number; // previous frame for lap detection
  totalTime: number; // seconds elapsed
  currentLapTime: number;
  lapTimes: number[];
  isPlayer: boolean;
  colorHex: number;
  maxSpeedMPS: number;
  accelFactor: number;
  gripFactor: number;
  brakeFactor: number;
  drifting: boolean;
  offTrack: boolean;
  finished: boolean;
  finishTime: number;
  // AI only
  aiWaypointIdx: number;
  aiTargetSpeed: number;
}

export type WeatherCondition = 'sunny' | 'cloudy' | 'rain' | 'night';
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
export type GameMode = 'quickrace' | 'career' | 'timetrial' | 'freedrive' | 'drift' | 'drag' | 'practice';
export type CameraType = 'chase' | 'cockpit' | 'hood' | 'bumper' | 'cinematic';

export interface RaceResults {
  position: number;
  totalTime: number;
  lapTimes: number[];
  bestLap: number;
  creditsEarned: number;
  xpEarned: number;
  raceId?: string;
}

export interface UpgradeLevel {
  engine: number; // 0-3
  turbo: number;
  suspension: number;
  tires: number;
  brakes: number;
  transmission: number;
}

export interface OwnedCar {
  carId: string;
  color: string;
  upgrades: UpgradeLevel;
  totalRaces: number;
  bestLapTime?: number;
}

export interface PlayerProgress {
  credits: number;
  xp: number;
  level: number;
  ownedCars: OwnedCar[];
  selectedCarId: string;
  careerProgress: Record<string, 'completed' | 'failed'>;
  achievements: string[];
  lastDailyReward: number;
  dailyStreak: number;
  totalRaces: number;
  totalWins: number;
}

export interface GameSettings {
  graphicsQuality: 'low' | 'medium' | 'high' | 'ultra';
  controlType: 'buttons' | 'tilt';
  sfxVolume: number;
  musicVolume: number;
  showFPS: boolean;
  autoGear: boolean;
  abs: boolean;
  tcs: boolean;
  cameraType: CameraType;
}

export interface CareerRace {
  id: string;
  name: string;
  cup: string;
  trackId: string;
  laps: number;
  opponents: number;
  difficulty: Difficulty;
  rewards: { credits: number; xp: number };
  unlockRaceId?: string;
}

export const CAREER_RACES: CareerRace[] = [
  // Rookie Cup
  { id: 'r1', name: 'City Sprint', cup: 'Rookie Cup', trackId: 'city_circuit', laps: 3, opponents: 5, difficulty: 'easy', rewards: { credits: 800, xp: 200 } },
  { id: 'r2', name: 'City Challenge', cup: 'Rookie Cup', trackId: 'city_circuit', laps: 5, opponents: 5, difficulty: 'easy', rewards: { credits: 1000, xp: 300 } },
  { id: 'r3', name: 'Desert Intro', cup: 'Rookie Cup', trackId: 'desert_speedway', laps: 3, opponents: 5, difficulty: 'easy', rewards: { credits: 1200, xp: 350 } },
  // Amateur Cup
  { id: 'a1', name: 'City Cup', cup: 'Amateur Cup', trackId: 'city_circuit', laps: 5, opponents: 5, difficulty: 'medium', rewards: { credits: 1500, xp: 500 }, unlockRaceId: 'r3' },
  { id: 'a2', name: 'Mountain Stage', cup: 'Amateur Cup', trackId: 'mountain_pass', laps: 3, opponents: 5, difficulty: 'medium', rewards: { credits: 1800, xp: 600 } },
  { id: 'a3', name: 'Desert Race', cup: 'Amateur Cup', trackId: 'desert_speedway', laps: 5, opponents: 5, difficulty: 'medium', rewards: { credits: 2000, xp: 700 } },
  // Pro Cup
  { id: 'p1', name: 'Pro City', cup: 'Pro Cup', trackId: 'city_circuit', laps: 7, opponents: 5, difficulty: 'hard', rewards: { credits: 3000, xp: 1000 }, unlockRaceId: 'a3' },
  { id: 'p2', name: 'Mountain Challenge', cup: 'Pro Cup', trackId: 'mountain_pass', laps: 5, opponents: 5, difficulty: 'hard', rewards: { credits: 3500, xp: 1200 } },
  { id: 'p3', name: 'Speedway Pro', cup: 'Pro Cup', trackId: 'desert_speedway', laps: 7, opponents: 5, difficulty: 'hard', rewards: { credits: 4000, xp: 1500 } },
  // Elite Cup
  { id: 'e1', name: 'City Masters', cup: 'Elite Cup', trackId: 'city_circuit', laps: 10, opponents: 5, difficulty: 'expert', rewards: { credits: 6000, xp: 2000 }, unlockRaceId: 'p3' },
  { id: 'e2', name: 'Mountain Kings', cup: 'Elite Cup', trackId: 'mountain_pass', laps: 7, opponents: 5, difficulty: 'expert', rewards: { credits: 7000, xp: 2500 } },
  { id: 'e3', name: 'Grand Final', cup: 'Elite Cup', trackId: 'desert_speedway', laps: 10, opponents: 5, difficulty: 'expert', rewards: { credits: 10000, xp: 5000 } },
];
