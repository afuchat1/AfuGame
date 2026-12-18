import * as THREE from 'three';
import { TrackDef, WeatherCondition } from './types';
import { TrackGeometry } from './trackUtils';
import { createBuilding } from './models/buildingModel';
import { createHuman, HumanModel } from './models/humanModel';
import { createTree, createRock, createLampPost, createGrandstand } from './models/scenery';

/**
 * Builds the full 3D world around a track: buildings, vegetation, street
 * furniture, a start-line grandstand, trackside spectators and pedestrians.
 * Everything animated is returned through `update`.
 */

export interface World {
  update(time: number, dt: number, player: { x: number; z: number }): void;
}

export interface WorldOptions {
  track: TrackDef;
  geometry: TrackGeometry;
  weather: WeatherCondition;
  quality: 'low' | 'medium' | 'high' | 'ultra';
}

interface Spectator {
  model: HumanModel;
  x: number;
  z: number;
  cheer: number;
}

interface Walker {
  model: HumanModel;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  length: number;
  t: number;
  dir: number;
  speed: number;
}

const SHIRTS = [0xd94f4f, 0x4f7fd9, 0xe0b23a, 0x45b37a, 0xb85ad1, 0xe8e8ea, 0xef7d2e, 0x2f9ec4];
const PANTS = [0x1d2430, 0x2c3340, 0x3b3f4a, 0x24364f];
const SKINS = [0xf1c7a3, 0xd9a173, 0xb97a4e, 0x8a5a37, 0x5e3a24];

function pick<T>(list: T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

export function buildWorld(scene: THREE.Scene, options: WorldOptions): World {
  const { track, geometry, weather, quality } = options;
  const detailed = quality !== 'low';
  const spectators: Spectator[] = [];
  const walkers: Walker[] = [];
  const pts = geometry.samplePoints;
  const norms = geometry.normals;

  // ── Hand-placed environment objects ────────────────────────────────────
  track.environmentObjects.forEach((obj, i) => {
    if (obj.type === 'building') {
      const building = createBuilding({
        width: obj.scale * 6,
        depth: obj.scale * 6,
        height: obj.scale * 8,
        color: obj.color,
        weather,
        seed: i * 7919 + 13,
      });
      building.position.set(obj.x, 0, obj.z);
      building.rotation.y = Math.atan2(-obj.x, -obj.z);
      scene.add(building);
    } else if (obj.type === 'tree') {
      const conifer = track.environment === 'mountains';
      const tree = createTree(obj.scale, obj.color, conifer);
      tree.position.set(obj.x, 0, obj.z);
      tree.rotation.y = Math.random() * Math.PI;
      scene.add(tree);
    } else {
      const rock = createRock(obj.scale, obj.color);
      rock.position.set(obj.x, rock.position.y, obj.z);
      scene.add(rock);
    }
  });

  // ── Generated city blocks ──────────────────────────────────────────────
  if (track.environment === 'city' && pts.length > 0) {
    const step = detailed ? 13 : 22;
    for (let i = 0; i < pts.length; i += step) {
      for (const side of [-1, 1]) {
        if (Math.random() < 0.4) continue;
        const p = pts[i];
        const n = norms[i];
        const offset = 46 + Math.random() * 36;
        const width = 16 + Math.random() * 22;
        const depth = 16 + Math.random() * 22;
        const height = 24 + Math.random() * (detailed ? 52 : 30);
        const building = createBuilding({
          width,
          depth,
          height,
          color: pick([0x1a1a2a, 0x16161f, 0x20202f, 0x141420, 0x1e2432]),
          weather,
          seed: i * 131 + side * 17 + 5,
        });
        building.position.set(p.x + n.x * offset * side, 0, p.z + n.z * offset * side);
        building.rotation.y = Math.atan2(-n.x * side, -n.z * side);
        scene.add(building);
      }
    }
  }

  // ── Street lamps ───────────────────────────────────────────────────────
  if (pts.length > 0 && detailed) {
    const night = weather === 'night';
    for (let i = 4; i < pts.length; i += 18) {
      const side = i % 36 === 4 ? 1 : -1;
      const p = pts[i];
      const n = norms[i];
      const lamp = createLampPost(night);
      lamp.position.set(p.x + n.x * 12.6 * side, 0, p.z + n.z * 12.6 * side);
      lamp.rotation.y = Math.atan2(-n.x * side, -n.z * side);
      scene.add(lamp);
    }
  }

  // ── Start-line grandstand with a seated crowd ──────────────────────────
  if (pts.length > 0) {
    const standIndex = Math.min(6, pts.length - 1);
    const p = pts[standIndex];
    const n = norms[standIndex];
    const stand = createGrandstand(26);
    stand.group.position.set(p.x + n.x * 27, 0, p.z + n.z * 27);
    stand.group.rotation.y = Math.atan2(-n.x, -n.z);
    scene.add(stand.group);

    stand.seats.forEach((seat, i) => {
      if (i % 2 === 1) return;
      const human = createHuman({
        shirt: pick(SHIRTS),
        pants: pick(PANTS),
        skin: pick(SKINS),
        scale: 0.96 + Math.random() * 0.1,
      });
      const rotated = new THREE.Vector3(seat.x, seat.y, seat.z).applyEuler(stand.group.rotation);
      human.group.position.set(
        stand.group.position.x + rotated.x,
        rotated.y,
        stand.group.position.z + rotated.z
      );
      human.group.rotation.y = stand.group.rotation.y;
      scene.add(human.group);
      spectators.push({
        model: human,
        x: human.group.position.x,
        z: human.group.position.z,
        cheer: 0.6,
      });
    });
  }

  // ── Trackside spectators ───────────────────────────────────────────────
  const spectatorIndices = detailed ? [2, 30, 66, 100, 134, 170] : [2, 66, 134];
  for (const i of spectatorIndices) {
    if (i >= pts.length) continue;
    const p = pts[i];
    const n = norms[i];
    for (const side of [-1, 1]) {
      const count = Math.random() < 0.4 ? 2 : 1;
      for (let c = 0; c < count; c++) {
        const offset = 13.4 + c * 1.5 + Math.random() * 0.8;
        const human = createHuman({
          shirt: pick(SHIRTS),
          pants: pick(PANTS),
          skin: pick(SKINS),
          scale: 0.94 + Math.random() * 0.14,
        });
        const x = p.x + n.x * offset * side + (Math.random() - 0.5) * 1.6;
        const z = p.z + n.z * offset * side + (Math.random() - 0.5) * 1.6;
        human.group.position.set(x, 0, z);
        human.group.rotation.y = Math.atan2(-n.x * side, -n.z * side);
        scene.add(human.group);
        spectators.push({ model: human, x, z, cheer: 0 });
      }
    }
  }

  // ── Pedestrians strolling beside the circuit ───────────────────────────
  const walkerPaths: Array<[number, number, number]> = [
    [10, 46, 16],
    [70, 104, 15.5],
  ];
  for (const [from, to, offset] of walkerPaths) {
    if (from >= pts.length || to >= pts.length) continue;
    for (const side of [-1, 1]) {
      const a = pts[from];
      const b = pts[to];
      const ax = a.x + norms[from].x * offset * side;
      const az = a.z + norms[from].z * offset * side;
      const bx = b.x + norms[to].x * offset * side;
      const bz = b.z + norms[to].z * offset * side;
      const human = createHuman({
        shirt: pick(SHIRTS),
        pants: pick(PANTS),
        skin: pick(SKINS),
        scale: 0.95 + Math.random() * 0.1,
      });
      human.group.position.set(ax, 0, az);
      scene.add(human.group);
      const length = Math.max(1, Math.hypot(bx - ax, bz - az));
      walkers.push({
        model: human,
        ax, az, bx, bz, length,
        t: Math.random(),
        dir: side > 0 ? 1 : -1,
        speed: 1.1 + Math.random() * 0.4,
      });
    }
  }

  return {
    update(time: number, dt: number, player: { x: number; z: number }) {
      for (const s of spectators) {
        const dist = Math.hypot(player.x - s.x, player.z - s.z);
        const target = dist < 30 ? 1 : 0.08;
        s.cheer += (target - s.cheer) * Math.min(dt * 3, 1);
        s.model.update(time, 0, s.cheer);
      }

      for (const w of walkers) {
        w.t += (dt * w.speed * w.dir) / w.length;
        if (w.t >= 1) { w.t = 1; w.dir = -1; }
        if (w.t <= 0) { w.t = 0; w.dir = 1; }
        const x = w.ax + (w.bx - w.ax) * w.t;
        const z = w.az + (w.bz - w.az) * w.t;
        w.model.group.position.set(x, 0, z);
        w.model.group.rotation.y = Math.atan2((w.bx - w.ax) * w.dir, (w.bz - w.az) * w.dir);
        w.model.update(time, 1.1, 0);
      }
    },
  };
}
