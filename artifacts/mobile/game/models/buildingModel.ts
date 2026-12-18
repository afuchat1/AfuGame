import * as THREE from 'three';
import { WeatherCondition } from '../types';

/**
 * Multi-storey 3D building: sculpted facade, instanced window grid that lights
 * up at night, a shopfront, entrance canopy and rooftop plant.
 */

export interface BuildingOptions {
  width: number;
  depth: number;
  height: number;
  color: number;
  weather: WeatherCondition;
  seed?: number;
}

function makeRandom(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const windowGeometry = new THREE.PlaneGeometry(1.7, 2.05);
const windowMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
const darkTrim = new THREE.MeshLambertMaterial({ color: 0x0e1118 });
const roofMaterial = new THREE.MeshLambertMaterial({ color: 0x22262e });
const plantMaterial = new THREE.MeshLambertMaterial({ color: 0x2c313a });

export function createBuilding(options: BuildingOptions): THREE.Group {
  const { width, depth, height, weather } = options;
  const rand = makeRandom(options.seed ?? Math.floor(Math.random() * 100000));
  const night = weather === 'night';
  const wet = weather === 'rain' || weather === 'heavy_rain';

  const group = new THREE.Group();

  const facadeColor = new THREE.Color(options.color);
  if (night) facadeColor.multiplyScalar(0.62);
  else if (wet) facadeColor.multiplyScalar(0.82);

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshLambertMaterial({ color: facadeColor.getHex() })
  );
  body.position.y = height / 2;
  group.add(body);

  // ── Window grid ────────────────────────────────────────────────────────
  const floors = Math.max(1, Math.floor((height - 5) / 3.4));
  const colsX = Math.max(1, Math.floor(width / 3.2));
  const colsZ = Math.max(1, Math.floor(depth / 3.2));
  const count = 2 * floors * colsX + 2 * floors * colsZ;

  const windows = new THREE.InstancedMesh(windowGeometry, windowMaterial, count);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 1);
  const color = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0);

  let index = 0;
  const placeWindow = (x: number, y: number, z: number, angle: number) => {
    position.set(x, y, z);
    rotation.setFromAxisAngle(up, angle);
    matrix.compose(position, rotation, scale);
    windows.setMatrixAt(index, matrix);

    const roll = rand();
    if (night) {
      if (roll < 0.5) color.setHex(0xffd48a);
      else if (roll < 0.66) color.setHex(0xcfe2ff);
      else color.setHex(0x0a0e16);
    } else if (wet) {
      color.setHex(roll < 0.4 ? 0x1b2735 : 0x101822);
    } else {
      color.setHex(roll < 0.35 ? 0x2b3b4d : 0x1d2937);
    }
    color.multiplyScalar(0.85 + rand() * 0.3);
    windows.setColorAt(index, color);
    index++;
  };

  const startY = 4.6;
  const stepY = (height - startY - 2.2) / Math.max(floors, 1);
  for (let f = 0; f < floors; f++) {
    const y = startY + f * stepY + stepY / 2;
    for (let c = 0; c < colsX; c++) {
      const x = (c - (colsX - 1) / 2) * (width / colsX);
      placeWindow(x, y, depth / 2 + 0.07, 0);
      placeWindow(x, y, -depth / 2 - 0.07, Math.PI);
    }
    for (let c = 0; c < colsZ; c++) {
      const z = (c - (colsZ - 1) / 2) * (depth / colsZ);
      placeWindow(width / 2 + 0.07, y, z, Math.PI / 2);
      placeWindow(-width / 2 - 0.07, y, z, -Math.PI / 2);
    }
  }
  windows.instanceMatrix.needsUpdate = true;
  if (windows.instanceColor) windows.instanceColor.needsUpdate = true;
  // The instance grid spans the whole facade, so keep it out of the
  // geometry-origin frustum test.
  windows.frustumCulled = false;
  group.add(windows);

  // ── Ground floor: shopfront, door and canopy ───────────────────────────
  const shopfront = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.14, 3.1, depth + 0.14),
    new THREE.MeshLambertMaterial({ color: night ? 0x0a0d14 : 0x141a24 })
  );
  shopfront.position.y = 1.55;
  group.add(shopfront);

  const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.5, 0.14), darkTrim);
  door.position.set(0, 1.25, depth / 2 + 0.1);
  group.add(door);

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(width * 0.6, 8), 0.16, 1.6),
    new THREE.MeshLambertMaterial({ color: options.color })
  );
  canopy.position.set(0, 3.25, depth / 2 + 0.75);
  group.add(canopy);

  if (night) {
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(width * 0.8, 14), 0.12, 0.1),
      new THREE.MeshBasicMaterial({ color: 0xfff0b8 })
    );
    glow.position.set(0, 3.05, depth / 2 + 0.1);
    group.add(glow);
  }

  // ── Roof ───────────────────────────────────────────────────────────────
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.9, 0.45, depth + 0.9), roofMaterial);
  roof.position.y = height + 0.22;
  group.add(roof);

  const plant = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(width * 0.22, 2.4), 1.5, Math.max(depth * 0.22, 2.4)),
    plantMaterial
  );
  plant.position.set(width * 0.18, height + 1.2, -depth * 0.18);
  group.add(plant);

  const vent = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.6), plantMaterial);
  vent.position.set(-width * 0.24, height + 0.9, depth * 0.2);
  group.add(vent);

  if (height > 34) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 7, 6), darkTrim);
    mast.position.set(-width * 0.18, height + 3.9, -depth * 0.18);
    group.add(mast);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xff3322 })
    );
    beacon.position.set(-width * 0.18, height + 7.4, -depth * 0.18);
    group.add(beacon);
  }

  return group;
}
