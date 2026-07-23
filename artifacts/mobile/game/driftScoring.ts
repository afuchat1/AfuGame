import { DriftScore, CarPhysicsState } from './types';

const MIN_DRIFT_ANGLE = 0.12; // radians (~7 degrees)
const MIN_DRIFT_SPEED = 10;   // m/s
const MULTIPLIER_THRESHOLDS = [0, 2000, 6000, 15000, 30000];
const MULTIPLIER_VALUES = [1, 2, 4, 8, 16];
const COMBO_WINDOW = 2.0; // seconds between drifts to maintain combo
const SCORE_RATE = 80; // base points per second while drifting

export function createDriftScore(): DriftScore {
  return {
    currentDrift: 0,
    totalScore: 0,
    multiplier: 1,
    bestDrift: 0,
    combo: 0,
    isActive: false,
    lastDriftTime: 0,
  };
}

export function updateDriftScore(
  score: DriftScore,
  car: CarPhysicsState,
  dt: number,
  totalTime: number
): DriftScore {
  const isDrifting = car.drifting &&
    Math.abs(car.driftAngle) > MIN_DRIFT_ANGLE &&
    car.speed > MIN_DRIFT_SPEED &&
    !car.offTrack;

  if (isDrifting) {
    if (!score.isActive) {
      // Start new drift — check combo window
      if (totalTime - score.lastDriftTime < COMBO_WINDOW) {
        score = { ...score, combo: score.combo + 1 };
      } else {
        score = { ...score, combo: 1 };
      }
      score = { ...score, isActive: true, currentDrift: 0 };
    }

    // Score = base rate * angle factor * speed factor * combo bonus
    const angleFactor = Math.min(Math.abs(car.driftAngle) / 0.5, 2.0);
    const speedFactor = Math.min(car.speed / 30, 1.5);
    const comboBonus = 1 + (score.combo - 1) * 0.25;
    const points = SCORE_RATE * angleFactor * speedFactor * comboBonus * score.multiplier * dt;

    const newCurrentDrift = score.currentDrift + points;

    // Determine multiplier from total score
    let multiplier = MULTIPLIER_VALUES[0];
    for (let i = MULTIPLIER_THRESHOLDS.length - 1; i >= 0; i--) {
      if (score.totalScore >= MULTIPLIER_THRESHOLDS[i]) {
        multiplier = MULTIPLIER_VALUES[i];
        break;
      }
    }

    return {
      ...score,
      currentDrift: newCurrentDrift,
      totalScore: score.totalScore + points,
      multiplier,
      bestDrift: Math.max(score.bestDrift, newCurrentDrift),
    };
  } else {
    if (score.isActive) {
      // Drift ended — bank the score, check if was decent
      return {
        ...score,
        isActive: false,
        currentDrift: 0,
        lastDriftTime: totalTime,
      };
    }
    return score;
  }
}

export function getDriftLabel(score: number): string {
  if (score < 500) return 'DRIFT';
  if (score < 2000) return 'GREAT DRIFT!';
  if (score < 6000) return 'AMAZING!';
  if (score < 15000) return 'INSANE!';
  return '🔥 LEGENDARY!';
}
