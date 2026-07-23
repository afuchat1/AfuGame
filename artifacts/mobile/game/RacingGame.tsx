import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View, StyleSheet, Text, TouchableOpacity, Dimensions, Platform,
} from 'react-native';
import { GLView } from 'expo-gl';
import * as THREE from 'three';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import {
  CarSpec, TrackDef, Difficulty, WeatherCondition, CameraType, GameMode, DriftScore,
} from './types';
import { updatePhysics, getGripMultiplier, Controls, PhysicsOptions } from './physics';
import { updateAI, initAIWaypoints } from './aiDriver';
import {
  buildTrackGeometry, getNearestTrackPoint,
  buildRoadMesh, buildBarriers, getStartPositions,
} from './trackUtils';
import { CarPhysicsState } from './types';
import GameHUD, { HUDData } from './GameHUD';
import { createDriftScore, updateDriftScore } from './driftScoring';
import { getUpgradedStats } from '@/constants/cars';
import { useSettings } from '@/context/SettingsContext';
import { useColors } from '@/hooks/useColors';
import { Accelerometer } from 'expo-sensors';

const AI_COLORS = [0x0044FF, 0xFFCC00, 0x00CC44, 0xFF6600, 0xCC00CC];

interface Props {
  carSpec: CarSpec;
  carColor: string;
  upgradeStats: ReturnType<typeof getUpgradedStats>;
  track: TrackDef;
  numOpponents: number;
  difficulty: Difficulty;
  weather: WeatherCondition;
  totalLaps: number;
  mode: GameMode;
  onPause: () => void;
  onRaceFinish: (
    position: number,
    totalTime: number,
    lapTimes: number[],
    extras?: { driftScore?: number; topSpeed?: number; dragTime?: number }
  ) => void;
}

function createCarMesh(colorHex: number): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: colorHex });
  const blackMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x112255, transparent: true, opacity: 0.75 });
  const lightMat = new THREE.MeshLambertMaterial({ color: 0xFFFFDD, emissive: 0xFFFF88, emissiveIntensity: 0.6 });
  const tailMat = new THREE.MeshLambertMaterial({ color: 0xFF0000, emissive: 0xFF0000, emissiveIntensity: 0.8 });
  const silverMat = new THREE.MeshLambertMaterial({ color: 0xAAAAAA });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.42, 4.0), mat);
  body.position.y = 0.28;
  group.add(body);
  const under = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 1.1), blackMat);
  under.position.set(0, 0.06, -1.4);
  group.add(under);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.5, 2.0), mat);
  cabin.position.set(0, 0.73, 0.1);
  group.add(cabin);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 0.06), glassMat);
  wind.position.set(0, 0.72, -0.95);
  wind.rotation.x = -0.32;
  group.add(wind);
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.38, 0.06), glassMat);
  rearWin.position.set(0, 0.70, 1.10);
  rearWin.rotation.x = 0.32;
  group.add(rearWin);
  [-1, 1].forEach(side => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.9), glassMat);
    sw.position.set(side * 0.8, 0.72, 0.1);
    group.add(sw);
  });
  [-0.6, 0.6].forEach(x => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.07), blackMat);
    post.position.set(x, 1.0, -1.78);
    group.add(post);
  });
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.45), blackMat);
  spoiler.position.set(0, 1.16, -1.78);
  group.add(spoiler);
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 0.3), blackMat);
  splitter.position.set(0, 0.12, -2.02);
  group.add(splitter);
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16);
  const hubGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.25, 8);
  [[-1.0, 1.35], [1.0, 1.35], [-1.0, -1.35], [1.0, -1.35]].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, blackMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.34, wz);
    group.add(wheel);
    const hub = new THREE.Mesh(hubGeo, silverMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.34, wz);
    group.add(hub);
  });
  [[-0.62, -2.02], [0.62, -2.02]].forEach(([hx, hz]) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.12, 0.05), lightMat);
    hl.position.set(hx, 0.38, hz);
    group.add(hl);
  });
  [[-0.62, 2.02], [0.62, 2.02]].forEach(([tx, tz]) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.10, 0.05), tailMat);
    tl.position.set(tx, 0.38, tz);
    group.add(tl);
  });

  return group;
}

function getWeatherFogDensity(weather: WeatherCondition, baseDensity: number): number {
  switch (weather) {
    case 'fog': return baseDensity * 5;
    case 'heavy_rain': return baseDensity * 2.5;
    case 'rain': return baseDensity * 1.6;
    case 'night': return baseDensity * 1.3;
    case 'cloudy': return baseDensity * 1.2;
    default: return baseDensity;
  }
}

function getWeatherAmbientIntensity(weather: WeatherCondition): number {
  switch (weather) {
    case 'night': return 0.22;
    case 'fog': return 0.45;
    case 'heavy_rain': return 0.38;
    case 'rain': return 0.48;
    case 'cloudy': return 0.60;
    default: return 0.60;
  }
}

export default function RacingGame({
  carSpec, carColor, upgradeStats, track, numOpponents, difficulty, weather, totalLaps,
  mode, onPause, onRaceFinish,
}: Props) {
  const insets = useSafeAreaInsets();
  const { settings } = useSettings();
  const colors = useColors();

  const ctrlRef = useRef<Controls>({ throttle: 0, brake: 0, steer: 0, handbrake: false });
  const steerLeftRef = useRef(false);
  const steerRightRef = useRef(false);

  const animFrameRef = useRef(0);
  const gameStartedRef = useRef(false);
  const countdownRef = useRef(3);
  const carsRef = useRef<CarPhysicsState[]>([]);
  const meshesRef = useRef<THREE.Group[]>([]);
  const waypointsRef = useRef<THREE.Vector3[]>([]);
  const cameraTypeRef = useRef<CameraType>(settings.cameraType);
  const fpsRef = useRef(0);
  const fpsCountRef = useRef(0);
  const fpsSampleRef = useRef(0);
  const finishCallbackFiredRef = useRef(false);
  const driftScoreRef = useRef<DriftScore>(createDriftScore());
  const headlightsOnRef = useRef(false);
  const shiftUpRef = useRef(false);
  const shiftDownRef = useRef(false);

  // For drag mode
  const dragStartTimeRef = useRef(0);
  const dragDistanceRef = useRef(0);
  const dragFinishedRef = useRef(false);
  const DRAG_DISTANCE = 402; // quarter mile in meters

  const [hudData, setHudData] = useState<HUDData>({
    speed: 0, rpm: 850, gear: 1, position: 1,
    totalCars: numOpponents + 1, lap: 1, totalLaps,
    time: 0, lapTime: 0, bestLapTime: Infinity,
    driftScore: createDriftScore(),
    dragState: 'staging',
    dragTime: 0,
    topSpeed: 0,
  });
  const [countdown, setCountdown] = useState(3);
  const [countdownGo, setCountdownGo] = useState(false);
  const [currentCamera, setCurrentCamera] = useState(settings.cameraType);
  const hudUpdateRef = useRef(0);

  // Tilt steering
  useEffect(() => {
    if (settings.controlType !== 'tilt') return;
    if (Platform.OS === 'web') return;
    const sub = Accelerometer.addListener(({ x }) => {
      ctrlRef.current.steer = Math.max(-1, Math.min(1, -x * 2.5));
    });
    Accelerometer.setUpdateInterval(16);
    return () => sub.remove();
  }, [settings.controlType]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (settings.controlType === 'buttons') {
        if (steerLeftRef.current) ctrlRef.current.steer = Math.max(-1, ctrlRef.current.steer - 0.08);
        else if (steerRightRef.current) ctrlRef.current.steer = Math.min(1, ctrlRef.current.steer + 0.08);
        else ctrlRef.current.steer *= 0.6; // return to center
      }
    }, 16);
    return () => clearInterval(interval);
  }, [settings.controlType]);

  const [headlightsOn, setHeadlightsOn] = useState(false);

  const switchCamera = useCallback(() => {
    const order: CameraType[] = ['chase', 'cockpit', 'hood', 'bumper', 'cinematic'];
    const idx = order.indexOf(cameraTypeRef.current);
    const next = order[(idx + 1) % order.length];
    cameraTypeRef.current = next;
    setCurrentCamera(next);
  }, []);

  const toggleHeadlights = useCallback(() => {
    headlightsOnRef.current = !headlightsOnRef.current;
    setHeadlightsOn(v => !v);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const shiftGearUp = useCallback(() => {
    shiftUpRef.current = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
  }, []);

  const shiftGearDown = useCallback(() => {
    shiftDownRef.current = true;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid);
  }, []);

  const onHorn = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  }, []);

  const onContextCreate = useCallback((gl: any) => {
    const W = gl.drawingBufferWidth;
    const H = gl.drawingBufferHeight;

    const renderer = new THREE.WebGLRenderer({
      canvas: {
        width: W, height: H, style: {},
        addEventListener: () => {}, removeEventListener: () => {},
        dispatchEvent: () => false,
        clientWidth: W, clientHeight: H,
        getBoundingClientRect: () => ({ left: 0, top: 0, right: W, bottom: H, width: W, height: H }),
      } as unknown as HTMLCanvasElement,
      context: gl,
      antialias: settings.graphicsQuality !== 'low',
    });
    renderer.setSize(W, H);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = settings.shadows !== false &&
      (settings.graphicsQuality === 'high' || settings.graphicsQuality === 'ultra');

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(
      weather === 'night' ? 0x010108
      : weather === 'fog' ? 0x8899AA
      : weather === 'heavy_rain' ? 0x111820
      : weather === 'rain' ? 0x0A1018
      : track.skyColor
    );

    const fogDensity = getWeatherFogDensity(weather, track.fogDensity);
    scene.fog = new THREE.FogExp2(
      weather === 'fog' ? 0xAABBCC : track.fogColor,
      fogDensity
    );

    // Lighting
    const ambientIntensity = getWeatherAmbientIntensity(weather);
    const ambient = new THREE.AmbientLight(0xffffff, ambientIntensity);
    scene.add(ambient);

    const sunIntensity = weather === 'night' ? 0.15 : weather === 'fog' ? 0.4 : weather === 'heavy_rain' ? 0.35 : 1.0;
    const sun = new THREE.DirectionalLight(
      weather === 'night' ? 0x3344AA : weather === 'rain' || weather === 'heavy_rain' ? 0x8899BB : 0xFFFFDD,
      sunIntensity
    );
    sun.position.set(100, 200, 100);
    sun.castShadow = renderer.shadowMap.enabled;
    scene.add(sun);

    // Night street lighting
    if (weather === 'night') {
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const r = 80;
        const lamp = new THREE.PointLight(0xFF9944, 1.8, 120);
        lamp.position.set(Math.cos(angle) * r, 18, Math.sin(angle) * r);
        scene.add(lamp);
      }
    }

    // Ground
    const groundColor = weather === 'rain' || weather === 'heavy_rain'
      ? new THREE.Color(track.groundColor).multiplyScalar(0.7).getHex()
      : track.groundColor;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1400, 1400),
      new THREE.MeshLambertMaterial({ color: groundColor })
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    // Track
    const trackGeo = buildTrackGeometry(track.controlPoints);
    waypointsRef.current = trackGeo.samplePoints;
    const roadColor = weather === 'rain' || weather === 'heavy_rain'
      ? new THREE.Color(track.roadColor).multiplyScalar(0.85).getHex()
      : track.roadColor;
    const roadMesh = buildRoadMesh(trackGeo, roadColor);
    scene.add(roadMesh);
    const barriers = buildBarriers(trackGeo, track.barrierColor);
    scene.add(barriers as unknown as THREE.Object3D);

    // Start/finish line
    const sfLine = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.06, 1.5),
      new THREE.MeshLambertMaterial({ color: 0xFFFFFF })
    );
    const sfPt = trackGeo.samplePoints[0];
    sfLine.position.set(sfPt.x, 0.06, sfPt.z);
    scene.add(sfLine);

    // Drag mode: add finish line at 402m
    if (mode === 'drag') {
      const dragFinish = new THREE.Mesh(
        new THREE.BoxGeometry(16, 0.08, 2.0),
        new THREE.MeshLambertMaterial({ color: 0xFFCC00 })
      );
      dragFinish.position.set(sfPt.x, 0.08, sfPt.z + DRAG_DISTANCE);
      scene.add(dragFinish);

      // Lane markings for drag strip
      for (let i = 0; i < 8; i++) {
        const mark = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.05, 8),
          new THREE.MeshLambertMaterial({ color: 0xFFFFFF })
        );
        mark.position.set(0, 0.05, sfPt.z + 50 + i * 40);
        scene.add(mark);
      }
    }

    // Environment objects
    track.environmentObjects.forEach(obj => {
      if (obj.type === 'tree') {
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.4, obj.scale * 1.5, 6),
          new THREE.MeshLambertMaterial({ color: 0x5A3A1A })
        );
        trunk.position.set(obj.x, obj.scale * 0.75, obj.z);
        scene.add(trunk);
        const foliageColor = weather === 'rain' || weather === 'night'
          ? new THREE.Color(obj.color).multiplyScalar(0.7).getHex()
          : obj.color;
        const foliage = new THREE.Mesh(
          new THREE.SphereGeometry(obj.scale * 1.2, 8, 6),
          new THREE.MeshLambertMaterial({ color: foliageColor })
        );
        foliage.position.set(obj.x, obj.scale * 1.8, obj.z);
        scene.add(foliage);
      } else if (obj.type === 'building') {
        const bldg = new THREE.Mesh(
          new THREE.BoxGeometry(obj.scale * 6, obj.scale * 8, obj.scale * 6),
          new THREE.MeshLambertMaterial({ color: obj.color })
        );
        bldg.position.set(obj.x, obj.scale * 4, obj.z);
        scene.add(bldg);
        // Windows (emissive squares on building faces)
        if (weather === 'night') {
          for (let w = 0; w < 4; w++) {
            const win = new THREE.Mesh(
              new THREE.BoxGeometry(0.8, 0.6, 0.05),
              new THREE.MeshLambertMaterial({ color: 0xFFEE88, emissive: 0xFFDD44, emissiveIntensity: 0.6 })
            );
            win.position.set(obj.x + (w % 2 - 0.5) * 3, obj.scale * (2 + Math.floor(w / 2) * 3), obj.z + obj.scale * 3 + 0.1);
            scene.add(win);
          }
        }
      } else {
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(obj.scale * 2, 0),
          new THREE.MeshLambertMaterial({ color: obj.color })
        );
        rock.position.set(obj.x, obj.scale, obj.z);
        scene.add(rock);
      }
    });

    const camera = new THREE.PerspectiveCamera(68, W / H, 0.1, 1500);

    // Cars
    const totalCars = mode === 'timetrial' || mode === 'freedrive' || mode === 'practice' || mode === 'drag'
      ? 1
      : numOpponents + 1;
    const startPositions = getStartPositions(trackGeo, totalCars);

    const physicsOpts: PhysicsOptions = {
      abs: settings.abs,
      tcs: settings.tcs,
      esc: (settings as any).esc ?? false,
      autoGear: settings.autoGear,
      drivetrain: carSpec.drivetrain,
    };

    const gripMult = getGripMultiplier(weather, false);
    const playerColorHex = parseInt(carColor.replace('#', ''), 16);
    const playerMesh = createCarMesh(playerColorHex);
    scene.add(playerMesh);

    const cars: CarPhysicsState[] = [];
    const carMeshes: THREE.Group[] = [];
    carMeshes.push(playerMesh);

    const playerCar: CarPhysicsState = {
      x: startPositions[0].x, z: startPositions[0].z,
      heading: startPositions[0].heading,
      speed: 0, lateralSpeed: 0, rpm: 850, gear: 1,
      lapCount: 0, lapProgress: 0, lastProgress: 0,
      totalTime: 0, currentLapTime: 0, lapTimes: [],
      isPlayer: true,
      colorHex: playerColorHex,
      maxSpeedMPS: upgradeStats.maxSpeedMPS,
      accelFactor: upgradeStats.accelFactor,
      gripFactor: upgradeStats.gripFactor,
      brakeFactor: upgradeStats.brakeFactor,
      drifting: false, driftAngle: 0, driftTime: 0,
      offTrack: false, offTrackTime: 0,
      finished: false, finishTime: 0,
      topSpeedReached: 0,
      fuel: 1.0,
      health: 100,
      aiWaypointIdx: 0, aiTargetSpeed: 0,
    };
    cars.push(playerCar);

    // AI opponents (not in solo modes)
    if (mode !== 'timetrial' && mode !== 'freedrive' && mode !== 'practice' && mode !== 'drag') {
      for (let i = 0; i < numOpponents; i++) {
        const aiMesh = createCarMesh(AI_COLORS[i % AI_COLORS.length]);
        scene.add(aiMesh);
        carMeshes.push(aiMesh);

        const difficultyMult =
          difficulty === 'easy' ? 0.78
          : difficulty === 'medium' ? 0.88
          : difficulty === 'hard' ? 0.96
          : 1.02;
        const aiVariance = (0.92 + Math.random() * 0.16) * difficultyMult;

        cars.push({
          x: startPositions[i + 1].x, z: startPositions[i + 1].z,
          heading: startPositions[i + 1].heading,
          speed: 0, lateralSpeed: 0, rpm: 850, gear: 1,
          lapCount: 0, lapProgress: 0, lastProgress: 0,
          totalTime: 0, currentLapTime: 0, lapTimes: [],
          isPlayer: false,
          colorHex: AI_COLORS[i % AI_COLORS.length],
          maxSpeedMPS: upgradeStats.maxSpeedMPS * aiVariance,
          accelFactor: upgradeStats.accelFactor * aiVariance,
          gripFactor: upgradeStats.gripFactor * aiVariance,
          brakeFactor: upgradeStats.brakeFactor,
          drifting: false, driftAngle: 0, driftTime: 0,
          offTrack: false, offTrackTime: 0,
          finished: false, finishTime: 0,
          topSpeedReached: 0,
          fuel: 1.0,
          health: 100,
          aiWaypointIdx: 0, aiTargetSpeed: 0,
        });
      }
    }

    initAIWaypoints(cars.filter(c => !c.isPlayer), waypointsRef.current);
    carsRef.current = cars;
    meshesRef.current = carMeshes;

    // Countdown
    let countdownVal = 3;
    setCountdown(3);
    const countdownInterval = setInterval(() => {
      countdownVal--;
      if (countdownVal > 0) {
        setCountdown(countdownVal);
      } else {
        clearInterval(countdownInterval);
        setCountdownGo(true);
        setTimeout(() => setCountdownGo(false), 900);
        gameStartedRef.current = true;
        dragStartTimeRef.current = 0;
      }
    }, 1000);

    // Drift session timer (5 minutes for drift mode)
    const DRIFT_DURATION = 300;

    let lastTime = performance.now();
    fpsSampleRef.current = lastTime;

    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      fpsCountRef.current++;
      if (now - fpsSampleRef.current >= 1000) {
        fpsRef.current = fpsCountRef.current;
        fpsCountRef.current = 0;
        fpsSampleRef.current = now;
      }

      const crs = carsRef.current;
      const wps = waypointsRef.current;
      const player = crs[0];

      if (gameStartedRef.current && !player.finished) {
        const currentGrip = getGripMultiplier(weather, player.offTrack);

        // Manual gear shift
        if (!physicsOpts.autoGear) {
          if (shiftUpRef.current && player.gear < 6) {
            player.gear++;
            shiftUpRef.current = false;
          }
          if (shiftDownRef.current && player.gear > 1) {
            player.gear--;
            shiftDownRef.current = false;
          }
        }

        // Player physics
        updatePhysics(player, ctrlRef.current, dt, currentGrip, physicsOpts);

        // AI physics
        for (let i = 1; i < crs.length; i++) {
          const ai = crs[i];
          if (ai.finished) continue;
          const aiCtrl = updateAI(ai, player, wps, difficulty, dt);
          const aiGrip = getGripMultiplier(weather, ai.offTrack);
          updatePhysics(ai, { ...aiCtrl, handbrake: false }, dt, aiGrip, {
            ...physicsOpts, drivetrain: 'RWD',
          });
        }

        // Drift scoring
        if (mode === 'drift') {
          driftScoreRef.current = updateDriftScore(
            driftScoreRef.current, player, dt, player.totalTime
          );
          // End drift session after time limit
          if (player.totalTime >= DRIFT_DURATION && !finishCallbackFiredRef.current) {
            finishCallbackFiredRef.current = true;
            onRaceFinish(1, player.totalTime, player.lapTimes, {
              driftScore: driftScoreRef.current.totalScore,
              topSpeed: player.topSpeedReached,
            });
          }
        }

        // Drag race mode
        if (mode === 'drag') {
          if (player.speed > 0.5 && dragStartTimeRef.current === 0) {
            dragStartTimeRef.current = player.totalTime;
          }
          const startPt = trackGeo.samplePoints[0];
          const dx = player.x - startPt.x;
          const dz = player.z - startPt.z;
          dragDistanceRef.current = Math.sqrt(dx * dx + dz * dz);

          if (dragDistanceRef.current >= DRAG_DISTANCE && !dragFinishedRef.current) {
            dragFinishedRef.current = true;
            const dragTime = dragStartTimeRef.current > 0
              ? player.totalTime - dragStartTimeRef.current
              : player.totalTime;
            if (!finishCallbackFiredRef.current) {
              finishCallbackFiredRef.current = true;
              onRaceFinish(1, player.totalTime, [], {
                dragTime,
                topSpeed: player.topSpeedReached,
              });
            }
          }
        }

        // Lap tracking (all modes except drag)
        if (mode !== 'drag') {
          for (const car of crs) {
            if (car.finished) continue;
            const nearest = getNearestTrackPoint({ x: car.x, z: car.z }, wps);
            const newProgress = nearest.t;
            car.offTrack = nearest.dist > 11.0;

            if (car.lastProgress > 0.85 && newProgress < 0.15) {
              car.lapCount++;
              car.lapTimes.push(car.currentLapTime);
              car.currentLapTime = 0;
              if (car.isPlayer) {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              }
              // Finish condition (not for freedrive/practice/drift)
              const hasFinishCondition = mode !== 'freedrive' && mode !== 'practice' && mode !== 'drift';
              if (car.isPlayer && hasFinishCondition && car.lapCount >= totalLaps) {
                car.finished = true;
                car.finishTime = car.totalTime;
                if (!finishCallbackFiredRef.current) {
                  finishCallbackFiredRef.current = true;
                  const pos = calculatePosition(crs);
                  onRaceFinish(pos, car.totalTime, car.lapTimes, { topSpeed: car.topSpeedReached });
                }
              }
              if (!car.isPlayer && car.lapCount >= totalLaps) {
                car.finished = true;
                car.finishTime = car.totalTime;
              }
            }

            car.lastProgress = newProgress;
            car.lapProgress = car.lapCount + newProgress;
          }
        }
      }

      // Mesh updates
      for (let i = 0; i < crs.length; i++) {
        const car = crs[i];
        const mesh = meshesRef.current[i];
        if (!mesh) continue;
        mesh.position.set(car.x, 0, car.z);
        mesh.rotation.y = car.heading + (car.driftAngle * 0.3);
      }

      // Camera
      const camType = cameraTypeRef.current;
      const ph = player.heading;
      const px = player.x, pz = player.z;

      if (camType === 'chase') {
        const dist = 12 + player.speed * 0.08;
        const height = 5 + player.speed * 0.04;
        const targetX = px - Math.sin(ph) * dist;
        const targetZ = pz - Math.cos(ph) * dist;
        camera.position.lerp(new THREE.Vector3(targetX, height, targetZ), 0.10);
        camera.lookAt(new THREE.Vector3(px + Math.sin(ph) * 6, 0.9, pz + Math.cos(ph) * 6));
      } else if (camType === 'cockpit') {
        camera.position.set(px + Math.sin(ph) * 1.5, 1.2, pz + Math.cos(ph) * 1.5);
        camera.lookAt(new THREE.Vector3(px + Math.sin(ph) * 18, 0.8, pz + Math.cos(ph) * 18));
      } else if (camType === 'hood') {
        camera.position.set(px + Math.sin(ph) * 2.8, 1.6, pz + Math.cos(ph) * 2.8);
        camera.lookAt(new THREE.Vector3(px + Math.sin(ph) * 22, 0.5, pz + Math.cos(ph) * 22));
      } else if (camType === 'bumper') {
        camera.position.set(px + Math.sin(ph) * 2.4, 0.48, pz + Math.cos(ph) * 2.4);
        camera.lookAt(new THREE.Vector3(px + Math.sin(ph) * 22, 0.4, pz + Math.cos(ph) * 22));
      } else {
        // Cinematic: sweeping orbiting shot
        const orbitAngle = player.totalTime * 0.22;
        const dist = 22 + Math.sin(player.totalTime * 0.15) * 4;
        const height = 7 + Math.sin(player.totalTime * 0.08) * 2;
        camera.position.lerp(
          new THREE.Vector3(
            px + Math.sin(ph + orbitAngle) * dist,
            height,
            pz + Math.cos(ph + orbitAngle) * dist
          ),
          0.025
        );
        camera.lookAt(new THREE.Vector3(px, 0.8, pz));
      }

      renderer.render(scene, camera);
      gl.endFrameEXP();

      // HUD update ~10fps
      if (now - hudUpdateRef.current > 100) {
        hudUpdateRef.current = now;
        const pos = crs.length > 1 ? calculatePosition(crs) : 1;
        const bestLap = player.lapTimes.length > 0 ? Math.min(...player.lapTimes) : Infinity;
        const dragElapsed = dragStartTimeRef.current > 0
          ? player.totalTime - dragStartTimeRef.current
          : 0;

        setHudData({
          speed: player.speed * 3.6,
          rpm: player.rpm,
          gear: player.gear,
          position: pos,
          totalCars: crs.length,
          lap: Math.min(player.lapCount + 1, totalLaps),
          totalLaps,
          time: player.totalTime,
          lapTime: player.currentLapTime,
          bestLapTime: bestLap,
          driftScore: { ...driftScoreRef.current },
          dragState: mode === 'drag' ? (dragFinishedRef.current ? 'finished' : player.speed > 0.5 ? 'racing' : 'staging') : undefined,
          dragTime: dragElapsed,
          topSpeed: player.topSpeedReached,
          fuel: player.fuel,
          health: player.health,
          minimap: {
            trackPoints: track.controlPoints,
            carX: player.x,
            carZ: player.z,
            carHeading: player.heading,
          },
        });
      }
    };

    animate();

    return trackGeo; // eslint-disable-line
  }, [carSpec, carColor, upgradeStats, track, numOpponents, difficulty, weather, totalLaps, mode, onRaceFinish, settings]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const cameraLabels: Record<CameraType, string> = {
    chase: 'CHASE', cockpit: 'COCKPIT', hood: 'HOOD', bumper: 'BUMPER', cinematic: 'CINE',
  };

  // Weather overlay color and opacity
  const weatherOverlay = (() => {
    switch (weather) {
      case 'rain': return { color: 'rgba(30,50,80,0.18)', showLines: true };
      case 'heavy_rain': return { color: 'rgba(20,35,60,0.32)', showLines: true };
      case 'fog': return { color: 'rgba(120,140,160,0.25)', showLines: false };
      case 'night': return { color: 'rgba(0,0,20,0.22)', showLines: false };
      default: return null;
    }
  })();

  return (
    <View style={styles.container}>
      <GLView style={styles.gl} onContextCreate={onContextCreate} />

      {/* Weather visual overlay */}
      {weatherOverlay && (
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: weatherOverlay.color }]}
          pointerEvents="none"
        />
      )}
      {/* Rain streaks */}
      {weatherOverlay?.showLines && (
        <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
          {Array.from({ length: weather === 'heavy_rain' ? 40 : 20 }).map((_, i) => (
            <View
              key={i}
              style={{
                position: 'absolute',
                left: `${(i * 7 + 3) % 100}%` as any,
                top: 0,
                bottom: 0,
                width: 1,
                backgroundColor: 'rgba(160,190,220,0.18)',
                transform: [{ skewX: '-15deg' }],
              }}
            />
          ))}
        </View>
      )}

      {/* HUD */}
      <GameHUD
        data={hudData}
        mode={mode}
        onPause={onPause}
        onCameraSwitch={switchCamera}
        cameraLabel={cameraLabels[currentCamera]}
        showFPS={settings.showFPS}
        fps={fpsRef.current}
        weather={weather}
      />

      {/* Countdown */}
      {countdown > 0 && (
        <View style={styles.countdownOverlay} pointerEvents="none">
          <Text style={[styles.countdownText, { color: colors.primary }]}>{countdown}</Text>
        </View>
      )}
      {countdownGo && (
        <View style={styles.countdownOverlay} pointerEvents="none">
          <Text style={[styles.goText, { color: colors.success }]}>GO!</Text>
        </View>
      )}

      {/* Touch controls */}
      <View style={[styles.controls, { paddingBottom: Math.max(insets.bottom, 8) }]} pointerEvents="box-none">
        {settings.controlType === 'buttons' && (
          <>
            <TouchableOpacity
              style={[styles.ctrlBtn, styles.steerBtn, { backgroundColor: colors.controlBg }]}
              onPressIn={() => { steerLeftRef.current = true; ctrlRef.current.steer = -1; }}
              onPressOut={() => { steerLeftRef.current = false; }}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={28} color={colors.foreground} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.ctrlBtn, styles.steerBtn, { backgroundColor: colors.controlBg }]}
              onPressIn={() => { steerRightRef.current = true; ctrlRef.current.steer = 1; }}
              onPressOut={() => { steerRightRef.current = false; }}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-forward" size={28} color={colors.foreground} />
            </TouchableOpacity>
          </>
        )}

        <View style={{ flex: 1 }} />

        {/* Horn */}
        <TouchableOpacity
          style={[styles.ctrlBtn, styles.hornBtn, { backgroundColor: colors.controlBg }]}
          onPress={onHorn}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="bugle" size={18} color={colors.foreground} />
        </TouchableOpacity>

        {/* Headlights */}
        <TouchableOpacity
          style={[
            styles.ctrlBtn, styles.hornBtn,
            { backgroundColor: headlightsOn ? 'rgba(255,220,80,0.55)' : colors.controlBg },
          ]}
          onPress={toggleHeadlights}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons
            name="car-light-high"
            size={18}
            color={headlightsOn ? '#FFDC50' : colors.foreground}
          />
        </TouchableOpacity>

        {/* Manual gear shift buttons */}
        {!settings.autoGear && (
          <>
            <TouchableOpacity
              style={[styles.ctrlBtn, styles.hornBtn, { backgroundColor: colors.controlBg }]}
              onPress={shiftGearUp}
              activeOpacity={0.7}
            >
              <Text style={[styles.ctrlLabel, { color: colors.accent }]}>▲</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.ctrlBtn, styles.hornBtn, { backgroundColor: colors.controlBg }]}
              onPress={shiftGearDown}
              activeOpacity={0.7}
            >
              <Text style={[styles.ctrlLabel, { color: colors.mutedForeground }]}>▼</Text>
            </TouchableOpacity>
          </>
        )}

        {/* Handbrake */}
        <TouchableOpacity
          style={[styles.ctrlBtn, styles.handbrakeBtn, { backgroundColor: colors.controlBg }]}
          onPressIn={() => { ctrlRef.current.handbrake = true; }}
          onPressOut={() => { ctrlRef.current.handbrake = false; }}
          activeOpacity={0.7}
        >
          <MaterialCommunityIcons name="car-brake-parking" size={22} color={colors.warning} />
        </TouchableOpacity>

        {/* Brake */}
        <TouchableOpacity
          style={[styles.ctrlBtn, styles.brakeBtn, { backgroundColor: 'rgba(220,30,30,0.85)' }]}
          onPressIn={() => { ctrlRef.current.brake = 1; }}
          onPressOut={() => { ctrlRef.current.brake = 0; }}
          activeOpacity={0.7}
        >
          <Text style={[styles.ctrlLabel, { color: '#fff' }]}>BRAKE</Text>
        </TouchableOpacity>

        {/* Gas */}
        <TouchableOpacity
          style={[styles.ctrlBtn, styles.gasBtn, { backgroundColor: 'rgba(0,180,50,0.88)' }]}
          onPressIn={() => { ctrlRef.current.throttle = 1; }}
          onPressOut={() => { ctrlRef.current.throttle = 0; }}
          activeOpacity={0.7}
        >
          <Text style={[styles.ctrlLabel, { color: '#fff' }]}>GAS</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function calculatePosition(cars: CarPhysicsState[]): number {
  const player = cars[0];
  let ahead = 0;
  for (let i = 1; i < cars.length; i++) {
    if (cars[i].lapProgress > player.lapProgress) ahead++;
  }
  return ahead + 1;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  gl: { flex: 1 },
  controls: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    gap: 8,
  },
  ctrlBtn: {
    borderRadius: 10, padding: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  steerBtn: { width: 64, height: 64 },
  hornBtn: { width: 46, height: 46 },
  brakeBtn: { minWidth: 80, height: 72 },
  gasBtn: { minWidth: 100, height: 80 },
  handbrakeBtn: { width: 54, height: 54 },
  ctrlLabel: { fontFamily: 'Exo2_900Black', fontSize: 14, letterSpacing: 1 },
  countdownOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center', justifyContent: 'center',
    pointerEvents: 'none',
  } as any,
  countdownText: {
    fontSize: 120, fontFamily: 'Exo2_900Black', opacity: 0.92,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 6,
  },
  goText: {
    fontSize: 80, fontFamily: 'Exo2_900Black', opacity: 0.95, letterSpacing: 8,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 6,
  },
});
