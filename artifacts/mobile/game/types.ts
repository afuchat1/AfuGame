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
  lateralSpeed: number; // m/s sideways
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
  driftAngle: number; // radians
  driftTime: number; // seconds in current drift
  offTrack: boolean;
  offTrackTime: number;
  finished: boolean;
  finishTime: number;
  topSpeedReached: number; // km/h
  fuel: number;   // 0–1 normalized fuel level (1 = full)
  health: number; // 0–100, cosmetic damage indicator
  // AI only
  aiWaypointIdx: number;
  aiTargetSpeed: number;
}

export interface DriftScore {
  currentDrift: number;   // points in the active drift
  totalScore: number;     // total session score
  multiplier: number;     // x1, x2, x4, etc.
  bestDrift: number;      // best single drift
  combo: number;          // consecutive drifts
  isActive: boolean;
  lastDriftTime: number;
}

export interface DragRaceState {
  stage: 'staging' | 'countdown' | 'racing' | 'finished';
  countdownPhase: number; // 4 lights
  quarterMileTime: number; // seconds to 402m
  topSpeed: number; // km/h
  reaction: number; // reaction time seconds
  finished: boolean;
}

export type WeatherCondition = 'sunny' | 'cloudy' | 'rain' | 'heavy_rain' | 'fog' | 'night';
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
  // Mode-specific
  driftScore?: number;
  driftBest?: number;
  dragTime?: number;
  dragTopSpeed?: number;
  dragReaction?: number;
  topSpeedReached?: number;
  mode?: GameMode;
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
  totalPodiums: number;
  topSpeedRecord: number; // km/h
  bestDriftScore: number;
  bestDragTime: number;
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
  esc: boolean; // electronic stability control
  cameraType: CameraType;
  units: 'metric' | 'imperial';
  shadows: boolean;
  motionBlur: boolean;
  ambientOcclusion: boolean;
  hdr: boolean;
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
  weather?: WeatherCondition;
}

export const CAREER_RACES: CareerRace[] = [
  // Rookie Cup
  { id: 'r1', name: 'City Sprint', cup: 'Rookie Cup', trackId: 'city_circuit', laps: 2, opponents: 3, difficulty: 'easy', rewards: { credits: 600, xp: 150 } },
  { id: 'r2', name: 'Desert Intro', cup: 'Rookie Cup', trackId: 'desert_speedway', laps: 2, opponents: 3, difficulty: 'easy', rewards: { credits: 800, xp: 200 } },
  { id: 'r3', name: 'City Challenge', cup: 'Rookie Cup', trackId: 'city_circuit', laps: 3, opponents: 4, difficulty: 'easy', rewards: { credits: 1000, xp: 250 } },

  // Amateur Cup
  { id: 'a1', name: 'Mountain Sprint', cup: 'Amateur Cup', trackId: 'mountain_pass', laps: 2, opponents: 4, difficulty: 'medium', rewards: { credits: 1200, xp: 350 }, unlockRaceId: 'r3' },
  { id: 'a2', name: 'Neon City Night', cup: 'Amateur Cup', trackId: 'city_circuit', laps: 4, opponents: 5, difficulty: 'medium', rewards: { credits: 1500, xp: 450 }, weather: 'night' },
  { id: 'a3', name: 'Desert Storm', cup: 'Amateur Cup', trackId: 'desert_speedway', laps: 3, opponents: 5, difficulty: 'medium', rewards: { credits: 1800, xp: 550 }, weather: 'cloudy' },
  { id: 'a4', name: 'Alpine Pass', cup: 'Amateur Cup', trackId: 'mountain_pass', laps: 3, opponents: 5, difficulty: 'medium', rewards: { credits: 2000, xp: 650 } },

  // Pro Cup
  { id: 'p1', name: 'Coastal Blitz', cup: 'Pro Cup', trackId: 'highway_run', laps: 3, opponents: 5, difficulty: 'hard', rewards: { credits: 2800, xp: 900 }, unlockRaceId: 'a4' },
  { id: 'p2', name: 'Forest Fury', cup: 'Pro Cup', trackId: 'forest_trail', laps: 3, opponents: 5, difficulty: 'hard', rewards: { credits: 3200, xp: 1100 }, weather: 'rain' },
  { id: 'p3', name: 'Grand Prix', cup: 'Pro Cup', trackId: 'racing_circuit', laps: 4, opponents: 5, difficulty: 'hard', rewards: { credits: 3800, xp: 1400 } },
  { id: 'p4', name: 'Mountain Rain', cup: 'Pro Cup', trackId: 'mountain_pass', laps: 4, opponents: 5, difficulty: 'hard', rewards: { credits: 4000, xp: 1500 }, weather: 'rain' },

  // Elite Cup
  { id: 'e1', name: 'Night Circuit', cup: 'Elite Cup', trackId: 'racing_circuit', laps: 5, opponents: 5, difficulty: 'expert', rewards: { credits: 5500, xp: 1800 }, unlockRaceId: 'p4', weather: 'night' },
  { id: 'e2', name: 'Foggy Forest', cup: 'Elite Cup', trackId: 'forest_trail', laps: 4, opponents: 5, difficulty: 'expert', rewards: { credits: 6500, xp: 2200 }, weather: 'fog' },
  { id: 'e3', name: 'Highway Masters', cup: 'Elite Cup', trackId: 'highway_run', laps: 5, opponents: 5, difficulty: 'expert', rewards: { credits: 7500, xp: 2800 } },
  { id: 'e4', name: 'Grand Final', cup: 'Elite Cup', trackId: 'racing_circuit', laps: 7, opponents: 5, difficulty: 'expert', rewards: { credits: 12000, xp: 5000 }, weather: 'night' },
];
