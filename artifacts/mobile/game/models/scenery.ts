import * as THREE from 'three';

/** Trees, rocks, street lamps and the start-line grandstand. */

const trunkMaterial = new THREE.MeshLambertMaterial({ color: 0x4a3018 });
const metalMaterial = new THREE.MeshLambertMaterial({ color: 0x30343c });
const standMaterial = new THREE.MeshLambertMaterial({ color: 0x2a2f38 });
const standSeatMaterial = new THREE.MeshLambertMaterial({ color: 0x3c4350 });

export function createTree(scale: number, foliageColor: number, conifer: boolean): THREE.Group {
  const group = new THREE.Group();
  const foliage = new THREE.MeshLambertMaterial({ color: foliageColor });

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22 * scale, 0.34 * scale, 2.2 * scale, 6),
    trunkMaterial
  );
  trunk.position.y = 1.1 * scale;
  group.add(trunk);

  if (conifer) {
    const tiers: Array<[number, number, number]> = [
      [1.55, 2.4, 2.4],
      [1.2, 2.1, 3.6],
      [0.8, 1.8, 4.7],
    ];
    for (const [radius, height, y] of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(radius * scale, height * scale, 7), foliage);
      cone.position.y = y * scale;
      group.add(cone);
    }
  } else {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.55 * scale, 8, 6), foliage);
    crown.position.y = 3.1 * scale;
    crown.scale.set(1, 0.92, 1);
    group.add(crown);

    const top = new THREE.Mesh(new THREE.SphereGeometry(1.0 * scale, 7, 5), foliage);
    top.position.set(0.35 * scale, 4.1 * scale, -0.2 * scale);
    group.add(top);
  }

  return group;
}

export function createRock(scale: number, color: number): THREE.Mesh {
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(scale, 0),
    new THREE.MeshLambertMaterial({ color })
  );
  rock.scale.set(1, 0.68, 1);
  rock.rotation.y = Math.random() * Math.PI;
  rock.position.y = scale * 0.42;
  return rock;
}

export function createLampPost(night: boolean): THREE.Group {
  const group = new THREE.Group();

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 7, 6), metalMaterial);
  pole.position.y = 3.5;
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.12), metalMaterial);
  arm.position.set(0.8, 6.9, 0);
  group.add(arm);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.16, 0.34),
    new THREE.MeshBasicMaterial({ color: night ? 0xffe6a8 : 0x3a3f48 })
  );
  head.position.set(1.55, 6.82, 0);
  group.add(head);

  return group;
}

export interface Grandstand {
  group: THREE.Group;
  seats: Array<{ x: number; y: number; z: number }>;
}

export function createGrandstand(width: number): Grandstand {
  const group = new THREE.Group();
  const seats: Array<{ x: number; y: number; z: number }> = [];
  const rows = 4;

  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.5, rows * 2.6 + 1.4), standMaterial);
  base.position.set(0, 0.25, -(rows * 2.6) / 2);
  group.add(base);

  for (let row = 0; row < rows; row++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(width, 0.9, 2.6), standMaterial);
    step.position.set(0, 0.45 + row * 0.8, -row * 2.6);
    group.add(step);

    const bench = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, 0.14, 0.7), standSeatMaterial);
    bench.position.set(0, 0.96 + row * 0.8, -row * 2.6);
    group.add(bench);

    const count = Math.max(2, Math.floor(width / 4.5));
    for (let i = 0; i < count; i++) {
      seats.push({
        x: -width / 2 + (i + 0.5) * (width / count),
        y: 1.03 + row * 0.8,
        z: -row * 2.6,
      });
    }
  }

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(width, 5.2, 0.35), standMaterial);
  backWall.position.set(0, 2.6, -(rows - 1) * 2.6 - 1.5);
  group.add(backWall);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, rows * 2.6 + 1.6), standSeatMaterial);
  roof.position.set(0, 5.6, -(rows * 2.6) / 2);
  group.add(roof);

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.4, 6), metalMaterial);
    post.position.set(side * (width / 2 - 0.4), 2.7, -(rows - 1) * 2.6 - 1.4);
    group.add(post);
  }

  return { group, seats };
}
