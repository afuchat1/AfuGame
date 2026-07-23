import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View, StyleSheet, Text, TouchableOpacity, Dimensions, Platform,
} from 'react-native';
import { GLView } from 'expo-gl';
import * as THREE from 'three';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { CarSpec, TrackDef, Difficulty, WeatherCondition, CameraType } from './types';
import { updatePhysics } from './physics';
import { updateAI, initAIWaypoints } from './aiDriver';
import {
  buildTrackGeometry, getNearestTrackPoint,
  buildRoadMesh, buildBarriers, getStartPositions,
} from './trackUtils';
import { CarPhysicsState } from './types';
import GameHUD, { HUDData } from './GameHUD';
import { getUpgradedStats } from '@/constants/cars';
import { useSettings } from '@/context/SettingsContext';
import { useColors } from '@/hooks/useColors';
import { Accelerometer } from 'expo-sensors';

const AI_COLORS = [0x0044FF, 0xFFCC00, 0x00CC44, 0xFF6600, 0xCC00CC];
const CAR_COLORS = ['#0044FF', '#FFCC00', '#00CC44', '#FF6600', '#CC00CC'];

interface Props {
  carSpec: CarSpec;
  carColor: string;
  upgradeStats: ReturnType<typeof getUpgradedStats>;
  track: TrackDef;
  numOpponents: number;
  difficulty: Difficulty;
  weather: WeatherCondition;
  totalLaps: number;
  onPause: () => void;
  onRaceFinish: (position: number, totalTime: number, lapTimes: number[]) => void;
}

function createCarMesh(colorHex: number): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: colorHex });
  const blackMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x112255, transparent: true, opacity: 0.75 });
  const lightMat = new THREE.MeshLambertMaterial({ color: 0xFFFFDD, emissive: 0xFFFF88, emissiveIntensity: 0.6 });
  const tailMat = new THREE.MeshLambertMaterial({ color: 0xFF0000, emissive: 0xFF0000, emissiveIntensity: 0.8 });
  const silverMat = new THREE.MeshLambertMaterial({ color: 0xAAAAAA });

  // Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.42, 4.0), mat);
  body.position.y = 0.28;
  group.add(body);
  // Underbody
  const under = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 1.1), blackMat);
  under.position.set(0, 0.06, -1.4);
  group.add(under);
  // Cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.5, 2.0), mat);
  cabin.position.set(0, 0.73, 0.1);
  group.add(cabin);
  // Windshield
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 0.06), glassMat);
  wind.position.set(0, 0.72, -0.95);
  wind.rotation.x = -0.32;
  group.add(wind);
  // Rear window
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.38, 0.06), glassMat);
  rearWin.position.set(0, 0.70, 1.10);
  rearWin.rotation.x = 0.32;
  group.add(rearWin);
  // Side windows
  [-1, 1].forEach(side => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.9), glassMat);
    sw.position.set(side * 0.8, 0.72, 0.1);
    group.add(sw);
  });
  // Spoiler posts
  [-0.6, 0.6].forEach(x => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.07), blackMat);
    post.position.set(x, 1.0, -1.78);
    group.add(post);
  });
  // Spoiler wing
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.45), blackMat);
  spoiler.position.set(0, 1.16, -1.78);
  group.add(spoiler);
  // Front splitter
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 0.3), blackMat);
  splitter.position.set(0, 0.12, -2.02);
  group.add(splitter);
  // Wheels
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
  // Headlights
  [[-0.62, -2.02], [0.62, -2.02]].forEach(([hx, hz]) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.12, 0.05), lightMat);
    hl.position.set(hx, 0.38, hz);
    group.add(hl);
  });
  // Taillights
  [[-0.62, 2.02], [0.62, 2.02]].forEach(([tx, tz]) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.10, 0.05), tailMat);
    tl.position.set(tx, 0.38, tz);
    group.add(tl);
  });

  return group;
}

export default function RacingGame({
  carSpec, carColor, upgradeStats, track, numOpponents, difficulty, weather, totalLaps,
  onPause, onRaceFinish,
}: Props) {
  const insets = useSafeAreaInsets();
  const { settings } = useSettings();
  const colors = useColors();

  // ── Control refs (read by game loop, written by React touch handlers) ──────
  const ctrlRef = useRef({ throttle: 0, brake: 0, steer: 0, handbrake: false });
  const steerLeftRef = useRef(false);
  const steerRightRef = useRef(false);

  // ── Game loop state refs ───────────────────────────────────────────────────
  const animFrameRef = useRef(0);
  const lastTimeRef = useRef(0);
  const gameStartedRef = useRef(false);
  const countdownRef = useRef(3);
  const countdownTimerRef = useRef(0);
  const carsRef = useRef<CarPhysicsState[]>([]);
  const meshesRef = useRef<THREE.Group[]>([]);
  const waypointsRef = useRef<THREE.Vector3[]>([]);
  const cameraTypeRef = useRef<CameraType>(settings.cameraType);
  const fpsRef = useRef(0);
  const fpsCountRef = useRef(0);
  const fpsSampleRef = useRef(0);
  const finishCallbackFiredRef = useRef(false);

  // ── React state (updated at ~10fps) ───────────────────────────────────────
  const [hudData, setHudData] = useState<HUDData>({
    speed: 0, rpm: 850, gear: 1, position: 1,
    totalCars: numOpponents + 1, lap: 1, totalLaps,
    time: 0, lapTime: 0, bestLapTime: Infinity,
  });
  const [countdown, setCountdown] = useState(3);
  const [countdownGo, setCountdownGo] = useState(false);
  const [currentCamera, setCurrentCamera] = useState(settings.cameraType);
  const hudUpdateRef = useRef(0);

  // ── Tilt steering (accelerometer) ─────────────────────────────────────────
  useEffect(() => {
    if (settings.controlType !== 'tilt') return;
    if (Platform.OS === 'web') return; // Accelerometer not supported on web
    const sub = Accelerometer.addListener(({ x }) => {
      ctrlRef.current.steer = Math.max(-1, Math.min(1, -x * 2.5));
    });
    Accelerometer.setUpdateInterval(16);
    return () => sub.remove();
  }, [settings.controlType]);

  // Sync button steer to ctrl every frame
  useEffect(() => {
    const interval = setInterval(() => {
      if (settings.controlType === 'buttons') {
        if (steerLeftRef.current) ctrlRef.current.steer = -1;
        else if (steerRightRef.current) ctrlRef.current.steer = 1;
        else ctrlRef.current.steer = 0;
      }
    }, 16);
    return () => clearInterval(interval);
  }, [settings.controlType]);

  const switchCamera = useCallback(() => {
    const order: CameraType[] = ['chase', 'cockpit', 'hood', 'bumper'];
    const idx = order.indexOf(cameraTypeRef.current);
    const next = order[(idx + 1) % order.length];
    cameraTypeRef.current = next;
    setCurrentCamera(next);
  }, []);

  const onContextCreate = useCallback((gl: any) => {
    const W = gl.drawingBufferWidth;
    const H = gl.drawingBufferHeight;

    // ── Renderer ─────────────────────────────────────────────────────────────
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
    renderer.shadowMap.enabled = settings.graphicsQuality === 'high' || settings.graphicsQuality === 'ultra';

    // ── Scene ─────────────────────────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(track.skyColor);
    scene.fog = new THREE.FogExp2(track.fogColor, track.fogDensity);

    // ── Lighting ─────────────────────────────────────────────────────────────
    const ambient = new THREE.AmbientLight(0xffffff, weather === 'night' ? 0.3 : 0.55);
    scene.add(ambient);
    const sun = new THREE.DirectionalLight(0xffffff, weather === 'night' ? 0.2 : 1.0);
    sun.position.set(100, 200, 100);
    sun.castShadow = renderer.shadowMap.enabled;
    scene.add(sun);
    if (weather === 'night') {
      const streetLight = new THREE.PointLight(0xFF8844, 1.5, 80);
      streetLight.position.set(0, 20, 0);
      scene.add(streetLight);
    }

    // ── Ground ────────────────────────────────────────────────────────────────
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1200, 1200),
      new THREE.MeshLambertMaterial({ color: track.groundColor })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    scene.add(ground);

    // ── Track ─────────────────────────────────────────────────────────────────
    const trackGeo = buildTrackGeometry(track.controlPoints);
    waypointsRef.current = trackGeo.samplePoints;
    const roadMesh = buildRoadMesh(trackGeo, track.roadColor);
    scene.add(roadMesh);
    const barriers = buildBarriers(trackGeo, track.barrierColor);
    scene.add(barriers as unknown as THREE.Object3D);

    // Start/finish line
    const sfLine = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.05, 1.5),
      new THREE.MeshLambertMaterial({ color: 0xFFFFFF })
    );
    const sfPt = trackGeo.samplePoints[0];
    sfLine.position.set(sfPt.x, 0.05, sfPt.z);
    scene.add(sfLine);

    // ── Environment objects ───────────────────────────────────────────────────
    track.environmentObjects.forEach(obj => {
      let geo: THREE.BufferGeometry;
      if (obj.type === 'tree') {
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.3, 0.4, obj.scale * 1.5, 6),
          new THREE.MeshLambertMaterial({ color: 0x5A3A1A })
        );
        trunk.position.set(obj.x, obj.scale * 0.75, obj.z);
        scene.add(trunk);
        const foliage = new THREE.Mesh(
          new THREE.SphereGeometry(obj.scale * 1.2, 8, 6),
          new THREE.MeshLambertMaterial({ color: obj.color })
        );
        foliage.position.set(obj.x, obj.scale * 1.8, obj.z);
        scene.add(foliage);
        return;
      } else if (obj.type === 'building') {
        geo = new THREE.BoxGeometry(obj.scale * 6, obj.scale * 8, obj.scale * 6);
      } else {
        geo = new THREE.DodecahedronGeometry(obj.scale * 2, 0);
      }
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: obj.color }));
      mesh.position.set(obj.x, obj.scale * (obj.type === 'building' ? 4 : 1), obj.z);
      scene.add(mesh);
    });

    // ── Camera ────────────────────────────────────────────────────────────────
    const camera = new THREE.PerspectiveCamera(68, W / H, 0.1, 1500);

    // ── Cars ─────────────────────────────────────────────────────────────────
    const totalCars = numOpponents + 1;
    const startPositions = getStartPositions(trackGeo, totalCars);

    const cars: CarPhysicsState[] = [];
    const carMeshes: THREE.Group[] = [];

    // Player car
    const playerColorHex = parseInt(carColor.replace('#', '0x'));
    const playerMesh = createCarMesh(playerColorHex);
    scene.add(playerMesh);
    carMeshes.push(playerMesh);

    const gripMult = weather === 'rain' ? 0.65 : 1.0;

    const playerCar: CarPhysicsState = {
      x: startPositions[0].x, z: startPositions[0].z,
      heading: startPositions[0].heading,
      speed: 0, rpm: 850, gear: 1,
      lapCount: 0, lapProgress: 0, lastProgress: 0,
      totalTime: 0, currentLapTime: 0, lapTimes: [],
      isPlayer: true,
      colorHex: playerColorHex,
      maxSpeedMPS: upgradeStats.maxSpeedMPS,
      accelFactor: upgradeStats.accelFactor,
      gripFactor: upgradeStats.gripFactor * (weather === 'rain' ? 0.7 : 1.0),
      brakeFactor: upgradeStats.brakeFactor,
      drifting: false, offTrack: false, finished: false, finishTime: 0,
      aiWaypointIdx: 0, aiTargetSpeed: 0,
    };
    cars.push(playerCar);

    // AI cars
    for (let i = 0; i < numOpponents; i++) {
      const aiMesh = createCarMesh(AI_COLORS[i % AI_COLORS.length]);
      scene.add(aiMesh);
      carMeshes.push(aiMesh);

      const aiSpec = carSpec; // same car class, different params
      const aiVariance = 0.9 + Math.random() * 0.2;
      cars.push({
        x: startPositions[i + 1].x, z: startPositions[i + 1].z,
        heading: startPositions[i + 1].heading,
        speed: 0, rpm: 850, gear: 1,
        lapCount: 0, lapProgress: 0, lastProgress: 0,
        totalTime: 0, currentLapTime: 0, lapTimes: [],
        isPlayer: false,
        colorHex: AI_COLORS[i % AI_COLORS.length],
        maxSpeedMPS: upgradeStats.maxSpeedMPS * aiVariance,
        accelFactor: upgradeStats.accelFactor * aiVariance,
        gripFactor: upgradeStats.gripFactor * (weather === 'rain' ? 0.7 : 1.0) * aiVariance,
        brakeFactor: upgradeStats.brakeFactor * aiVariance,
        drifting: false, offTrack: false, finished: false, finishTime: 0,
        aiWaypointIdx: 0, aiTargetSpeed: 0,
      });
    }

    initAIWaypoints(cars.filter(c => !c.isPlayer), waypointsRef.current);
    carsRef.current = cars;
    meshesRef.current = carMeshes;

    // ── Countdown then start ─────────────────────────────────────────────────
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
      }
    }, 1000);

    // ── Main game loop ────────────────────────────────────────────────────────
    let lastTime = performance.now();
    fpsSampleRef.current = lastTime;

    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // FPS counter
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
        // Player physics
        updatePhysics(player, {
          throttle: ctrlRef.current.throttle,
          brake: ctrlRef.current.brake,
          steer: ctrlRef.current.steer,
          handbrake: ctrlRef.current.handbrake,
        }, dt, weather === 'rain' ? 0.7 : 1.0);

        // AI physics
        for (let i = 1; i < crs.length; i++) {
          const ai = crs[i];
          if (ai.finished) continue;
          const aiCtrl = updateAI(ai, player, wps, difficulty, dt);
          updatePhysics(ai, { ...aiCtrl, handbrake: false }, dt, weather === 'rain' ? 0.7 : 1.0);
        }

        // Lap tracking for all cars
        for (const car of crs) {
          if (car.finished) continue;
          const nearest = getNearestTrackPoint({ x: car.x, z: car.z }, wps);
          const newProgress = nearest.t;
          car.offTrack = nearest.dist > 10.5;

          // Lap detection: progress wraps from ~0.95 -> ~0.05
          if (car.lastProgress > 0.85 && newProgress < 0.15) {
            car.lapCount++;
            car.lapTimes.push(car.currentLapTime);
            car.currentLapTime = 0;
            if (car.isPlayer) {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
            if (car.isPlayer && car.lapCount >= totalLaps) {
              car.finished = true;
              car.finishTime = car.totalTime;
              if (!finishCallbackFiredRef.current) {
                finishCallbackFiredRef.current = true;
                const pos = calculatePosition(crs);
                onRaceFinish(pos, car.totalTime, car.lapTimes);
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

      // ── Update meshes ───────────────────────────────────────────────────────
      for (let i = 0; i < crs.length; i++) {
        const car = crs[i];
        const mesh = meshesRef.current[i];
        if (!mesh) continue;
        mesh.position.set(car.x, 0, car.z);
        mesh.rotation.y = car.heading;
      }

      // ── Camera ───────────────────────────────────────────────────────────────
      const camType = cameraTypeRef.current;
      const ph = player.heading;
      const px = player.x, pz = player.z;

      if (camType === 'chase') {
        const targetX = px - Math.sin(ph) * 13;
        const targetZ = pz - Math.cos(ph) * 13;
        camera.position.lerp(new THREE.Vector3(targetX, 6, targetZ), 0.12);
        const lookAt = new THREE.Vector3(px + Math.sin(ph) * 5, 0.8, pz + Math.cos(ph) * 5);
        camera.lookAt(lookAt);
      } else if (camType === 'cockpit') {
        camera.position.set(px + Math.sin(ph) * 1.5, 1.1, pz + Math.cos(ph) * 1.5);
        camera.lookAt(new THREE.Vector3(px + Math.sin(ph) * 15, 0.8, pz + Math.cos(ph) * 15));
      } else if (camType === 'hood') {
        camera.position.set(px + Math.sin(ph) * 2.5, 1.5, pz + Math.cos(ph) * 2.5);
        camera.lookAt(new THREE.Vector3(px + Math.sin(ph) * 20, 0.5, pz + Math.cos(ph) * 20));
      } else { // bumper
        camera.position.set(px + Math.sin(ph) * 2.2, 0.45, pz + Math.cos(ph) * 2.2);
        camera.lookAt(new THREE.Vector3(px + Math.sin(ph) * 20, 0.4, pz + Math.cos(ph) * 20));
      }

      renderer.render(scene, camera);
      gl.endFrameEXP();

      // ── HUD update (10fps) ─────────────────────────────────────────────────
      if (now - hudUpdateRef.current > 100) {
        hudUpdateRef.current = now;
        const pos = calculatePosition(crs);
        const bestLap = player.lapTimes.length > 0
          ? Math.min(...player.lapTimes)
          : Infinity;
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
        });
      }
    };

    animate();
  }, [carSpec, carColor, upgradeStats, track, numOpponents, difficulty, weather, totalLaps, onRaceFinish, settings]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const cameraLabels: Record<CameraType, string> = {
    chase: 'CHASE', cockpit: 'COCKPIT', hood: 'HOOD', bumper: 'BUMPER', cinematic: 'TV',
  };

  return (
    <View style={styles.container}>
      <GLView style={styles.gl} onContextCreate={onContextCreate} />

      {/* HUD overlay */}
      <GameHUD
        data={hudData}
        onPause={onPause}
        onCameraSwitch={switchCamera}
        cameraLabel={cameraLabels[currentCamera]}
        showFPS={settings.showFPS}
        fps={fpsRef.current}
      />

      {/* Countdown overlay */}
      {countdown > 0 && (
        <View style={styles.countdownOverlay} pointerEvents="none">
          <Text style={[styles.countdownText, { color: colors.primary }]}>
            {countdown}
          </Text>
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
            {/* Steer left */}
            <TouchableOpacity
              style={[styles.ctrlBtn, styles.steerBtn, { backgroundColor: colors.controlBg }]}
              onPressIn={() => { steerLeftRef.current = true; }}
              onPressOut={() => { steerLeftRef.current = false; }}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={28} color={colors.foreground} />
            </TouchableOpacity>

            {/* Steer right */}
            <TouchableOpacity
              style={[styles.ctrlBtn, styles.steerBtn, { backgroundColor: colors.controlBg }]}
              onPressIn={() => { steerRightRef.current = true; }}
              onPressOut={() => { steerRightRef.current = false; }}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-forward" size={28} color={colors.foreground} />
            </TouchableOpacity>
          </>
        )}

        <View style={{ flex: 1 }} />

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
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    gap: 8,
  },
  ctrlBtn: {
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  steerBtn: {
    width: 64,
    height: 64,
  },
  brakeBtn: {
    minWidth: 80,
    height: 72,
  },
  gasBtn: {
    minWidth: 100,
    height: 80,
  },
  handbrakeBtn: {
    width: 54,
    height: 54,
  },
  ctrlLabel: {
    fontFamily: 'Exo2_900Black',
    fontSize: 14,
    letterSpacing: 1,
  },
  countdownOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  } as any,
  countdownText: {
    fontSize: 120,
    fontFamily: 'Exo2_900Black',
    opacity: 0.92,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 6,
  },
  goText: {
    fontSize: 80,
    fontFamily: 'Exo2_900Black',
    opacity: 0.95,
    letterSpacing: 8,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 6,
  },
});
