import * as THREE from 'three';
import { CarPhysicsState, Difficulty } from './types';

const SPEED_FACTORS: Record<Difficulty, number> = {
  easy: 0.60,
  medium: 0.74,
  hard: 0.87,
  expert: 0.96,
};

const RUBBER_BAND_RANGE = 80; // meters behind/ahead of player

export function updateAI(
  car: CarPhysicsState,
  playerCar: CarPhysicsState,
  samplePoints: THREE.Vector3[],
  difficulty: Difficulty,
  dt: number
): { steer: number; throttle: number; brake: number } {
  const n = samplePoints.length;

  // ── Advance waypoint when close ────────────────────────────────────────────
  const wp = samplePoints[car.aiWaypointIdx];
  const dx = wp.x - car.x;
  const dz = wp.z - car.z;
  const distToWP = Math.sqrt(dx * dx + dz * dz);

  if (distToWP < 18) {
    car.aiWaypointIdx = (car.aiWaypointIdx + 1) % n;
  }

  // ── Desired heading toward current waypoint ────────────────────────────────
  const targetHeading = Math.atan2(dx, dz);
  let headingError = targetHeading - car.heading;
  while (headingError > Math.PI) headingError -= 2 * Math.PI;
  while (headingError < -Math.PI) headingError += 2 * Math.PI;

  const steer = Math.max(-1, Math.min(1, headingError * 1.8));

  // ── Look ahead for corner severity ────────────────────────────────────────
  const lookIdx = (car.aiWaypointIdx + 5) % n;
  const lwp = samplePoints[lookIdx];
  const ldx = lwp.x - car.x;
  const ldz = lwp.z - car.z;
  const lookAheadHeading = Math.atan2(ldx, ldz);
  let cornerAngle = Math.abs(lookAheadHeading - car.heading);
  while (cornerAngle > Math.PI) cornerAngle = Math.abs(cornerAngle - 2 * Math.PI);

  // ── Target speed (difficulty + rubber-band) ────────────────────────────────
  let speedMult = SPEED_FACTORS[difficulty];

  // Rubber-band: close the gap if far behind player
  const progressDiff = car.lapProgress - playerCar.lapProgress;
  if (progressDiff < -0.15) {
    speedMult = Math.min(speedMult + 0.08, 0.99); // boost when behind
  } else if (progressDiff > 0.2) {
    speedMult = Math.max(speedMult - 0.06, 0.5); // slow when far ahead
  }

  car.aiTargetSpeed = car.maxSpeedMPS * speedMult;

  // ── Throttle & brake ────────────────────────────────────────────────────────
  const brakeThreshold = difficulty === 'expert' ? 0.6 : difficulty === 'hard' ? 0.5 : 0.4;
  const brakeAmount = cornerAngle > brakeThreshold
    ? Math.min(1, (cornerAngle - brakeThreshold) * 1.5)
    : 0;

  const throttleAmount = car.speed < car.aiTargetSpeed && brakeAmount < 0.2 ? 1 : 0;

  return { steer, throttle: throttleAmount, brake: brakeAmount };
}

export function initAIWaypoints(
  cars: CarPhysicsState[],
  samplePoints: THREE.Vector3[]
): void {
  const n = samplePoints.length;
  cars.forEach((car, i) => {
    if (!car.isPlayer) {
      // Start AI at different points to spread them out
      const offset = Math.floor((i / (cars.length)) * n);
      car.aiWaypointIdx = (n - offset + 5) % n;
    }
  });
}
