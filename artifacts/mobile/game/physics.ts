import { CarPhysicsState } from './types';

const GEAR_RATIOS = [0, 3.6, 2.2, 1.5, 1.15, 0.9, 0.73];
const FINAL_DRIVE = 3.7;
const TIRE_RADIUS = 0.34;
const MAX_GEAR = 6;
const IDLE_RPM = 850;
const REDLINE_RPM = 8200;
const SHIFT_UP_RPM = 7200;
const SHIFT_DOWN_RPM = 2200;

interface Controls {
  throttle: number; // 0-1
  brake: number;    // 0-1
  steer: number;    // -1 to 1
  handbrake: boolean;
}

export function updatePhysics(
  car: CarPhysicsState,
  controls: Controls,
  dt: number,
  gripMultiplier: number = 1.0 // 0.5 for rain, 0.7 for grass
) {
  if (car.finished) return;

  const maxSpeed = car.maxSpeedMPS;
  const effectiveGrip = car.gripFactor * gripMultiplier;

  // ── Engine ────────────────────────────────────────────────────────────────
  // Power curve: more torque at mid-range RPM
  const rpmRatio = Math.min(car.rpm / REDLINE_RPM, 1);
  const torqueCurve = 1.0 - Math.pow(rpmRatio - 0.65, 2) * 0.8;
  const engineForce = controls.throttle * car.accelFactor * torqueCurve * 9.81;

  // ── Braking ───────────────────────────────────────────────────────────────
  const brakeForce = controls.brake * car.brakeFactor * 8.0 * 9.81;

  // ── Drag / rolling resistance ─────────────────────────────────────────────
  const dragCoef = 0.010 + (car.speed / maxSpeed) * 0.006;
  const drag = dragCoef * car.speed * car.speed;
  const rolling = 0.018 * 9.81;

  // ── Longitudinal acceleration ─────────────────────────────────────────────
  let netAccel = engineForce - brakeForce - drag - rolling;

  // Off-track speed scrub
  if (car.offTrack) {
    netAccel -= 4.0;
  }

  // Handbrake
  if (controls.handbrake && car.speed > 2) {
    netAccel -= 12.0;
    car.drifting = true;
  } else {
    car.drifting = Math.abs(controls.steer) > 0.7 && car.speed > 18 && controls.handbrake;
  }

  car.speed += netAccel * dt;
  car.speed = Math.max(-6, Math.min(maxSpeed, car.speed));

  // ── Lateral / steering ────────────────────────────────────────────────────
  // Speed-dependent steering rate: more responsive at low speed, less at high
  const speedNorm = Math.min(car.speed / maxSpeed, 1);
  const steerSensitivity = effectiveGrip * 2.2 * (1 - speedNorm * 0.55);
  const speedFactor = Math.min(car.speed / 8, 1); // No steer when nearly stopped

  const angularVel = controls.steer * steerSensitivity * speedFactor;
  car.heading += angularVel * dt;

  // Normalise heading
  while (car.heading > Math.PI) car.heading -= 2 * Math.PI;
  while (car.heading < -Math.PI) car.heading += 2 * Math.PI;

  // ── Position ──────────────────────────────────────────────────────────────
  car.x += Math.sin(car.heading) * car.speed * dt;
  car.z += Math.cos(car.heading) * car.speed * dt;

  // ── RPM ───────────────────────────────────────────────────────────────────
  const wheelRPM = (Math.abs(car.speed) / (2 * Math.PI * TIRE_RADIUS)) * 60;
  const targetRPM = wheelRPM * GEAR_RATIOS[car.gear] * FINAL_DRIVE;
  car.rpm = Math.max(IDLE_RPM, Math.min(REDLINE_RPM, targetRPM));

  // Add RPM blip on throttle lift
  if (controls.throttle > 0.1 && car.rpm < 2500 && car.speed < 5) {
    car.rpm = 2500 + controls.throttle * 2000;
  }

  // ── Auto gear shift ───────────────────────────────────────────────────────
  if (car.rpm > SHIFT_UP_RPM && car.gear < MAX_GEAR && car.speed > 1) {
    car.gear = Math.min(MAX_GEAR, car.gear + 1);
  } else if (car.rpm < SHIFT_DOWN_RPM && car.gear > 1) {
    car.gear = Math.max(1, car.gear - 1);
  }

  // ── Timers ────────────────────────────────────────────────────────────────
  car.totalTime += dt;
  car.currentLapTime += dt;
}
