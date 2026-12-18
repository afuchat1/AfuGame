import * as THREE from 'three';

/**
 * Sculpted 3D car built from a bevelled extruded body silhouette.
 * Front of the car points towards +Z (the direction of travel in physics).
 */

export interface CarModelOptions {
  colorHex: number;
  /** Adds a rear wing for high-performance cars. */
  spoiler?: boolean;
}

export interface CarModel {
  group: THREE.Group;
  /** Advance wheel rotation from travelled distance and steer the front axle. */
  updateWheels(distance: number, steer: number): void;
  setBrakeLights(on: boolean): void;
  setHeadlights(on: boolean): void;
}

const WHEEL_RADIUS = 0.34;
const WHEEL_WIDTH = 0.26;
const FRONT_AXLE_Z = 1.4;
const REAR_AXLE_Z = -1.38;
const HALF_TRACK = 0.86;
const BODY_DEPTH = 1.66;
const BODY_BEVEL = 0.13;

// Side silhouette of the car in (z, y) — front bumper → nose → hood →
// windscreen → roof → rear glass → boot → rear bumper → floor.
const BODY_PROFILE: Array<[number, number]> = [
  [2.24, 0.12],
  [2.34, 0.42],
  [2.26, 0.62],
  [1.62, 0.74],
  [0.74, 0.84],
  [0.30, 1.32],
  [-0.52, 1.36],
  [-1.06, 1.02],
  [-1.82, 0.9],
  [-2.2, 0.7],
  [-2.26, 0.42],
  [-2.1, 0.12],
];

const paintCache = new Map<number, THREE.MeshPhongMaterial>();

function bodyPaint(colorHex: number): THREE.MeshPhongMaterial {
  let mat = paintCache.get(colorHex);
  if (!mat) {
    mat = new THREE.MeshPhongMaterial({
      color: colorHex,
      shininess: 70,
      specular: 0x555555,
    });
    paintCache.set(colorHex, mat);
  }
  return mat;
}

let bodyGeometry: THREE.ExtrudeGeometry | null = null;

function getBodyGeometry(): THREE.ExtrudeGeometry {
  if (bodyGeometry) return bodyGeometry;
  const shape = new THREE.Shape();
  shape.moveTo(BODY_PROFILE[0][0], BODY_PROFILE[0][1]);
  for (let i = 1; i < BODY_PROFILE.length; i++) {
    shape.lineTo(BODY_PROFILE[i][0], BODY_PROFILE[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: BODY_DEPTH,
    bevelEnabled: true,
    bevelThickness: BODY_BEVEL,
    bevelSize: BODY_BEVEL,
    bevelSegments: 3,
    curveSegments: 8,
    steps: 1,
  });
  // Profile X → car Z, extrusion Z → car X.
  geo.rotateY(-Math.PI / 2);
  geo.translate(BODY_DEPTH / 2, 0, 0);
  bodyGeometry = geo;
  return geo;
}

let tireGeometry: THREE.CylinderGeometry | null = null;
let hubGeometry: THREE.CylinderGeometry | null = null;
let rimStarGeometry: THREE.ExtrudeGeometry | null = null;

function getWheelParts() {
  if (!tireGeometry) {
    tireGeometry = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, WHEEL_WIDTH, 20);
    hubGeometry = new THREE.CylinderGeometry(0.085, 0.085, WHEEL_WIDTH * 1.12, 10);
  }
  if (!rimStarGeometry) {
    // Five-spoke alloy face as a single extruded star.
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 === 0 ? 0.215 : 0.085;
      const angle = (i / 10) * Math.PI * 2;
      const px = Math.cos(angle) * radius;
      const py = Math.sin(angle) * radius;
      if (i === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(-0.025, 0, 0);
    rimStarGeometry = geo;
  }
  return {
    tire: tireGeometry,
    hub: hubGeometry as THREE.CylinderGeometry,
    rimStar: rimStarGeometry,
  };
}

const glassMaterial = new THREE.MeshPhongMaterial({
  color: 0x0a1626,
  shininess: 120,
  specular: 0x9fc4e8,
  transparent: true,
  opacity: 0.94,
  side: THREE.DoubleSide,
});

const rubberMaterial = new THREE.MeshLambertMaterial({ color: 0x0c0c0e });
const chromeMaterial = new THREE.MeshPhongMaterial({ color: 0xb8bcc4, shininess: 140, specular: 0xffffff });
const hubMaterial = new THREE.MeshPhongMaterial({ color: 0x2a2c30, shininess: 90, specular: 0x888888 });
const trimMaterial = new THREE.MeshLambertMaterial({ color: 0x101216 });
const headlightTemplate = new THREE.MeshPhongMaterial({
  color: 0xfff8e0,
  emissive: 0xfff2c0,
  emissiveIntensity: 0.9,
  shininess: 120,
});
const tailTemplate = new THREE.MeshPhongMaterial({
  color: 0x8a0c0c,
  emissive: 0xff1a1a,
  emissiveIntensity: 0.5,
});
const brakeTemplate = new THREE.MeshPhongMaterial({
  color: 0xa01010,
  emissive: 0xff2010,
  emissiveIntensity: 0.25,
});

interface Wheel {
  pivot: THREE.Group;
  spin: THREE.Group;
}

function createWheel(x: number, z: number, steerable: boolean): Wheel {
  const parts = getWheelParts();
  const pivot = new THREE.Group();
  pivot.position.set(x, WHEEL_RADIUS, z);

  const spin = new THREE.Group();
  pivot.add(spin);

  const tire = new THREE.Mesh(parts.tire, rubberMaterial);
  tire.rotation.z = Math.PI / 2;
  spin.add(tire);

  // Five-spoke alloy face so the wheel visibly turns while driving.
  const rim = new THREE.Mesh(parts.rimStar, chromeMaterial);
  rim.position.x = x > 0 ? WHEEL_WIDTH * 0.52 : -WHEEL_WIDTH * 0.52;
  spin.add(rim);

  const hub = new THREE.Mesh(parts.hub, hubMaterial);
  hub.rotation.z = Math.PI / 2;
  spin.add(hub);

  pivot.userData.steerable = steerable;
  return { pivot, spin };
}

function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: [number, number, number],
  rotation?: [number, number, number]
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(mesh);
  return mesh;
}

export function createCarModel(options: CarModelOptions): CarModel {
  const group = new THREE.Group();
  const paint = bodyPaint(options.colorHex);
  // Per-car light materials so each car's brake and head lights are independent.
  const headlightMaterial = headlightTemplate.clone();
  const tailMaterial = tailTemplate.clone();
  const brakeMaterial = brakeTemplate.clone();

  addMesh(group, getBodyGeometry(), paint, [0, 0, 0]);

  // Glass: windscreen, rear screen and side windows sit on the sculpted body.
  addMesh(
    group,
    new THREE.PlaneGeometry(1.3, 0.66),
    glassMaterial,
    [0, 1.1, 0.52],
    [-0.74, 0, 0]
  );
  addMesh(
    group,
    new THREE.PlaneGeometry(1.26, 0.64),
    glassMaterial,
    [0, 1.2, -0.79],
    [1.01, 0, 0]
  );
  addMesh(
    group,
    new THREE.PlaneGeometry(1.5, 0.4),
    glassMaterial,
    [0.955, 1.1, 0.02],
    [0, Math.PI / 2, 0]
  );
  addMesh(
    group,
    new THREE.PlaneGeometry(1.5, 0.4),
    glassMaterial,
    [-0.955, 1.1, 0.02],
    [0, Math.PI / 2, 0]
  );

  // Front end.
  addMesh(group, new THREE.BoxGeometry(0.92, 0.16, 0.1), trimMaterial, [0, 0.42, 2.3]);
  addMesh(group, new THREE.BoxGeometry(1.74, 0.07, 0.34), trimMaterial, [0, 0.1, 2.16]);
  addMesh(group, new THREE.BoxGeometry(0.44, 0.15, 0.1), headlightMaterial, [0.58, 0.57, 2.28]);
  addMesh(group, new THREE.BoxGeometry(0.44, 0.15, 0.1), headlightMaterial, [-0.58, 0.57, 2.28]);

  // Rear end.
  addMesh(group, new THREE.BoxGeometry(0.44, 0.15, 0.1), tailMaterial, [0.58, 0.62, -2.2]);
  addMesh(group, new THREE.BoxGeometry(0.44, 0.15, 0.1), tailMaterial, [-0.58, 0.62, -2.2]);
  const brakeBar = addMesh(group, new THREE.BoxGeometry(1.06, 0.06, 0.07), brakeMaterial, [0, 0.78, -2.16]);
  addMesh(group, new THREE.BoxGeometry(1.5, 0.18, 0.12), trimMaterial, [0, 0.3, -2.24]);

  // Mirrors and side skirts.
  addMesh(group, new THREE.BoxGeometry(0.16, 0.1, 0.08), paint, [1.0, 0.94, 0.5]);
  addMesh(group, new THREE.BoxGeometry(0.16, 0.1, 0.08), paint, [-1.0, 0.94, 0.5]);
  addMesh(group, new THREE.BoxGeometry(0.06, 0.14, 2.2), trimMaterial, [0.94, 0.22, 0.02]);
  addMesh(group, new THREE.BoxGeometry(0.06, 0.14, 2.2), trimMaterial, [-0.94, 0.22, 0.02]);

  if (options.spoiler) {
    addMesh(group, new THREE.BoxGeometry(1.72, 0.06, 0.38), trimMaterial, [0, 1.16, -1.96]);
    addMesh(group, new THREE.BoxGeometry(0.07, 0.26, 0.14), trimMaterial, [0.62, 1.04, -1.94]);
    addMesh(group, new THREE.BoxGeometry(0.07, 0.26, 0.14), trimMaterial, [-0.62, 1.04, -1.94]);
  }

  const wheels: Wheel[] = [
    createWheel(HALF_TRACK, FRONT_AXLE_Z, true),
    createWheel(-HALF_TRACK, FRONT_AXLE_Z, true),
    createWheel(HALF_TRACK, REAR_AXLE_Z, false),
    createWheel(-HALF_TRACK, REAR_AXLE_Z, false),
  ];
  wheels.forEach(w => group.add(w.pivot));

  let spinAngle = 0;

  return {
    group,
    updateWheels(distance: number, steer: number) {
      spinAngle += distance / WHEEL_RADIUS;
      for (const wheel of wheels) {
        wheel.spin.rotation.x = spinAngle;
        if (wheel.pivot.userData.steerable) {
          wheel.pivot.rotation.y = steer * 0.42;
        }
      }
    },
    setBrakeLights(on: boolean) {
      brakeMaterial.emissiveIntensity = on ? 1.8 : 0.25;
      tailMaterial.emissiveIntensity = on ? 1.4 : 0.5;
    },
    setHeadlights(on: boolean) {
      headlightMaterial.emissiveIntensity = on ? 2.2 : 0.9;
    },
  };
}

export { WHEEL_RADIUS };
