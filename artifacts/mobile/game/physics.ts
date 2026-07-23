import { CarPhysicsState } from './types';

const GEAR_RATIOS = [0, 3.6, 2.2, 1.5, 1.15, 0.9, 0.73];
const FINAL_DRIVE = 3.7;
const TIRE_RADIUS = 0.34;
const MAX_GEAR = 6;
const IDLE_RPM = 850;
const REDLINE_RPM = 8200;
const SHIFT_UP_RPM = 7400;
const SHIFT_DOWN_RPM = 2200;

export interface Controls {
  throttle: number; // 0-1
  brake: number;    // 0-1
  steer: number;    // -1 to 1
  handbrake: boolean;
}

export interface PhysicsOptions {
  abs: boolean;       // anti-lock braking
  tcs: boolean;       // traction control
  esc: boolean;       // electronic stability
  autoGear: boolean;
  drivetrain: 'FWD' | 'RWD' | 'AWD';
}

export function updatePhysics(
  car: CarPhysicsState,
  controls: Controls,
  dt: number,
  gripMultiplier: number = 1.0,
  options: PhysicsOptions = { abs: true, tcs: true, esc: false, autoGear: true, drivetrain: 'RWD' }
) {
  if (car.finished) return;

  const maxSpeed = car.maxSpeedMPS;
  const effectiveGrip = car.gripFactor * gripMultiplier;

  // ── Traction Control ─────────────────────────────────────────────────────
  let throttle = controls.throttle;
  if (options.tcs && car.speed < 10 && car.speed > 0.5) {
    // Reduce wheelspin at low speeds
    const tcsFactor = Math.min(car.speed / 10, 1);
    throttle = Math.min(throttle, tcsFactor + 0.3);
  }

  // ── Engine power curve ────────────────────────────────────────────────────
  const rpmRatio = Math.min(car.rpm / REDLINE_RPM, 1);
  const torqueCurve = 1.0 - Math.pow(rpmRatio - 0.65, 2) * 0.8;
  const engineForce = throttle * car.accelFactor * torqueCurve * 9.81;

  // ── Weight transfer ───────────────────────────────────────────────────────
  const weightTransferRear = throttle * 0.08;
  const weightTransferFront = controls.brake * 0.10;
  const drivetrainGrip =
    options.drivetrain === 'AWD' ? effectiveGrip :
    options.drivetrain === 'RWD' ? effectiveGrip * (1.0 + weightTransferRear * 0.5) :
    effectiveGrip * (1.0 - weightTransferRear * 0.3); // FWD loses grip under throttle

  // ── Braking with ABS ─────────────────────────────────────────────────────
  let brakeInput = controls.brake;
  if (options.abs && car.speed < 5 && brakeInput > 0.5) {
    // ABS: prevent lockup at very low speed
    brakeInput = Math.min(brakeInput, 0.4 + (car.speed / 5) * 0.6);
  }
  const brakeForce = brakeInput * car.brakeFactor * 9.0 * 9.81;

  // ── Aerodynamic drag ──────────────────────────────────────────────────────
  const speedRatio = car.speed / maxSpeed;
  const dragCoef = 0.010 + speedRatio * speedRatio * 0.008; // grows quadratically
  const drag = dragCoef * car.speed * car.speed;
  const rolling = 0.018 * 9.81;

  // ── Longitudinal net force ────────────────────────────────────────────────
  let netAccel = engineForce - brakeForce - drag - rolling;

  if (car.offTrack) {
    netAccel -= 5.5; // grass/gravel resistance
    car.offTrackTime = (car.offTrackTime || 0) + dt;
  } else {
    car.offTrackTime = Math.max(0, (car.offTrackTime || 0) - dt * 2);
  }

  // ── Handbrake / Drifting ──────────────────────────────────────────────────
  const rearGrip = drivetrainGrip;
  const wasHandbrake = controls.handbrake;

  if (wasHandbrake && car.speed > 3) {
    netAccel -= 14.0;
    car.lateralSpeed = car.lateralSpeed || 0;
    // Build lateral velocity (drift)
    const driftBuild = controls.steer * car.speed * 0.25;
    car.lateralSpeed += (driftBuild - car.lateralSpeed * 0.8) * dt;
    car.drifting = true;
  } else if (car.drifting) {
    // Drift bleed-off based on grip
    const bleed = rearGrip * 12.0;
    car.lateralSpeed = car.lateralSpeed * Math.max(0, 1 - bleed * dt);
    car.drifting = Math.abs(car.lateralSpeed) > 0.5;
  }

  if (!car.drifting) {
    car.lateralSpeed = (car.lateralSpeed || 0) * Math.max(0, 1 - rearGrip * 15 * dt);
  }

  // ESC: reduce oversteer
  if (options.esc && Math.abs(car.lateralSpeed) > 2.0 && !wasHandbrake) {
    car.lateralSpeed *= 0.85;
  }

  // ── Drift angle tracking ──────────────────────────────────────────────────
  const prevDriftAngle = car.driftAngle || 0;
  if (car.speed > 2) {
    const targetDriftAngle = Math.atan2(car.lateralSpeed || 0, Math.max(car.speed, 1));
    car.driftAngle = prevDriftAngle + (targetDriftAngle - prevDriftAngle) * Math.min(dt * 6, 1);
  } else {
    car.driftAngle *= 0.9;
  }

  car.speed += netAccel * dt;
  car.speed = Math.max(-8, Math.min(maxSpeed, car.speed));

  // ── Lateral / steering ────────────────────────────────────────────────────
  const speedNorm = Math.min(Math.abs(car.speed) / maxSpeed, 1);
  const steerSensitivity = drivetrainGrip * 2.4 * (1 - speedNorm * 0.55);
  const speedFactor = Math.min(Math.abs(car.speed) / 8, 1);

  let steerInput = controls.steer;
  // During drift, counter-steer is amplified
  if (car.drifting && car.lateralSpeed !== 0) {
    const driftSign = Math.sign(car.lateralSpeed);
    const steerSign = Math.sign(controls.steer);
    if (steerSign !== driftSign) {
      steerInput *= 1.4; // amplify counter-steer
    }
  }

  const angularVel = steerInput * steerSensitivity * speedFactor;
  car.heading += angularVel * dt;

  // Apply lateral slip to heading
  if (car.speed > 2 && Math.abs(car.lateralSpeed || 0) > 0.2) {
    const slipAngle = Math.atan2(car.lateralSpeed || 0, car.speed) * 0.4;
    car.heading += slipAngle * dt * 2;
  }

  // Normalise heading
  while (car.heading > Math.PI) car.heading -= 2 * Math.PI;
  while (car.heading < -Math.PI) car.heading += 2 * Math.PI;

  // ── Position ──────────────────────────────────────────────────────────────
  // Primary motion along heading
  car.x += Math.sin(car.heading) * car.speed * dt;
  car.z += Math.cos(car.heading) * car.speed * dt;
  // Lateral drift motion (perpendicular)
  const lat = car.lateralSpeed || 0;
  car.x += Math.cos(car.heading) * lat * dt;
  car.z -= Math.sin(car.heading) * lat * dt;

  // ── RPM ───────────────────────────────────────────────────────────────────
  const wheelRPM = (Math.abs(car.speed) / (2 * Math.PI * TIRE_RADIUS)) * 60;
  const targetRPM = wheelRPM * GEAR_RATIOS[car.gear] * FINAL_DRIVE;
  car.rpm = Math.max(IDLE_RPM, Math.min(REDLINE_RPM, targetRPM));

  // RPM blip on throttle at low speed
  if (throttle > 0.1 && car.rpm < 2500 && car.speed < 5) {
    car.rpm = 2500 + throttle * 2000;
  }
  // Rev up during drift
  if (car.drifting && throttle > 0.5) {
    car.rpm = Math.min(REDLINE_RPM, car.rpm + 400);
  }

  // ── Auto gear shift ───────────────────────────────────────────────────────
  if (options.autoGear) {
    if (car.rpm > SHIFT_UP_RPM && car.gear < MAX_GEAR && car.speed > 2) {
      car.gear = Math.min(MAX_GEAR, car.gear + 1);
    } else if (car.rpm < SHIFT_DOWN_RPM && car.gear > 1) {
      car.gear = Math.max(1, car.gear - 1);
    }
  }

  // ── Drift time tracking ───────────────────────────────────────────────────
  if (car.drifting && Math.abs(car.driftAngle) > 0.1) {
    car.driftTime = (car.driftTime || 0) + dt;
  } else {
    car.driftTime = 0;
  }

  // ── Top speed tracking ────────────────────────────────────────────────────
  const currentKph = Math.abs(car.speed) * 3.6;
  if (currentKph > (car.topSpeedReached || 0)) {
    car.topSpeedReached = currentKph;
  }

  // ── Fuel consumption (player only) ────────────────────────────────────────
  if (car.isPlayer && car.fuel !== undefined && car.fuel > 0) {
    // Full throttle drains ~1% per 6 seconds; idle ~0.03%/s
    const drainRate = 0.001 * (0.15 + throttle * 0.85);
    car.fuel = Math.max(0, car.fuel - drainRate * dt);
  }

  // ── Damage from hard off-track events (cosmetic) ──────────────────────────
  if (car.isPlayer && car.health !== undefined && car.offTrack && car.speed > 14) {
    // Gentle cosmetic damage — car never stops
    const damageRate = (car.speed - 14) * 0.06;
    car.health = Math.max(0, car.health - damageRate * dt);
  } else if (car.isPlayer && car.health !== undefined && !car.offTrack && car.health < 100) {
    // Slowly self-repair at 0.5 pts/s when back on track
    car.health = Math.min(100, car.health + 0.5 * dt);
  }

  // ── Timers ────────────────────────────────────────────────────────────────
  car.totalTime += dt;
  car.currentLapTime += dt;
}

export function getGripMultiplier(weather: string, offTrack: boolean): number {
  let base = 1.0;
  switch (weather) {
    case 'rain': base = 0.70; break;
    case 'heavy_rain': base = 0.52; break;
    case 'fog': base = 0.88; break;
    case 'cloudy': base = 0.95; break;
    case 'night': base = 0.90; break;
    default: base = 1.0;
  }
  if (offTrack) base *= 0.65;
  return base;
}

export function getBrakingMultiplier(weather: string): number {
  switch (weather) {
    case 'rain': return 0.65;
    case 'heavy_rain': return 0.50;
    case 'fog': return 0.85;
    default: return 1.0;
  }
}
