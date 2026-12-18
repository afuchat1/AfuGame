import * as THREE from 'three';

/**
 * Low-poly but fully articulated 3D human: hips, torso, head, two-segment
 * limbs driven by a walk cycle and a cheer pose. Used for trackside
 * spectators and pedestrians.
 */

export interface HumanOptions {
  shirt: number;
  pants: number;
  skin: number;
  hair?: number;
  scale?: number;
}

export interface HumanModel {
  group: THREE.Group;
  update(time: number, walkSpeed: number, cheer: number): void;
}

const materialCache = new Map<number, THREE.MeshLambertMaterial>();

function material(color: number): THREE.MeshLambertMaterial {
  let mat = materialCache.get(color);
  if (!mat) {
    mat = new THREE.MeshLambertMaterial({ color });
    materialCache.set(color, mat);
  }
  return mat;
}

const torsoGeometry = new THREE.CylinderGeometry(0.2, 0.16, 0.52, 8);
const headGeometry = new THREE.SphereGeometry(0.115, 12, 10);
const hairGeometry = new THREE.SphereGeometry(0.121, 10, 8);
const armGeometry = new THREE.CylinderGeometry(0.052, 0.044, 0.52, 6);
const handGeometry = new THREE.SphereGeometry(0.055, 6, 5);
const legGeometry = new THREE.CylinderGeometry(0.082, 0.066, 0.8, 6);
const shoeGeometry = new THREE.BoxGeometry(0.13, 0.09, 0.26);

export function createHuman(options: HumanOptions): HumanModel {
  const group = new THREE.Group();
  const bob = new THREE.Group();
  group.add(bob);

  const shirt = material(options.shirt);
  const pants = material(options.pants);
  const skin = material(options.skin);
  const hair = material(options.hair ?? 0x24180f);

  const torso = new THREE.Mesh(torsoGeometry, shirt);
  torso.position.y = 1.18;
  bob.add(torso);

  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.18, 8), pants);
  hips.position.y = 0.93;
  bob.add(hips);

  const head = new THREE.Mesh(headGeometry, skin);
  head.position.y = 1.58;
  bob.add(head);

  const hairMesh = new THREE.Mesh(hairGeometry, hair);
  hairMesh.position.y = 1.6;
  hairMesh.scale.set(1, 0.72, 1);
  bob.add(hairMesh);

  const arms: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.215, 1.4, 0);
    bob.add(pivot);

    const arm = new THREE.Mesh(armGeometry, shirt);
    arm.position.y = -0.26;
    pivot.add(arm);

    const hand = new THREE.Mesh(handGeometry, skin);
    hand.position.y = -0.55;
    pivot.add(hand);

    arms.push(pivot);
  }

  const legs: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.095, 0.9, 0);
    bob.add(pivot);

    const leg = new THREE.Mesh(legGeometry, pants);
    leg.position.y = -0.4;
    pivot.add(leg);

    const shoe = new THREE.Mesh(shoeGeometry, material(0x15161a));
    shoe.position.set(0, -0.83, 0.05);
    pivot.add(shoe);

    legs.push(pivot);
  }

  group.scale.setScalar(options.scale ?? 1);
  const phase = Math.random() * Math.PI * 2;

  return {
    group,
    update(time: number, walkSpeed: number, cheer: number) {
      const walk = Math.max(0, Math.min(walkSpeed, 1.6));
      const stride = Math.sin(time * 7 + phase) * 0.5 * walk;

      legs[0].rotation.x = stride;
      legs[1].rotation.x = -stride;

      const swing = stride * 0.85;
      const idle = Math.sin(time * 1.4 + phase) * 0.05;
      const wave = Math.sin(time * 9 + phase) * 0.22;

      arms[0].rotation.x = THREE.MathUtils.lerp(-swing + idle, -2.35 + wave, cheer);
      arms[1].rotation.x = THREE.MathUtils.lerp(swing + idle, -2.35 - wave, cheer);
      arms[0].rotation.z = cheer * 0.3;
      arms[1].rotation.z = -cheer * 0.3;

      bob.position.y =
        Math.abs(Math.sin(time * 7 + phase)) * 0.05 * walk +
        cheer * Math.abs(Math.sin(time * 4 + phase)) * 0.07;
    },
  };
}
