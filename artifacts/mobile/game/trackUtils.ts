import * as THREE from 'three';

export interface TrackGeometry {
  curve: THREE.CatmullRomCurve3;
  samplePoints: THREE.Vector3[]; // 200 evenly-spaced points
  tangents: THREE.Vector3[];
  normals: THREE.Vector3[];
}

const NUM_SAMPLES = 200;

export function buildTrackGeometry(controlPoints: [number, number][]): TrackGeometry {
  const pts = controlPoints.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);

  const samplePoints = curve.getPoints(NUM_SAMPLES);
  const tangents: THREE.Vector3[] = [];
  const normals: THREE.Vector3[] = [];

  for (let i = 0; i < samplePoints.length; i++) {
    const t = i / NUM_SAMPLES;
    const tan = curve.getTangent(t).normalize();
    tangents.push(tan);
    normals.push(new THREE.Vector3(-tan.z, 0, tan.x));
  }

  return { curve, samplePoints, tangents, normals };
}

export function getNearestTrackPoint(
  pos: { x: number; z: number },
  samplePoints: THREE.Vector3[]
): { index: number; t: number; dist: number } {
  let minDist = Infinity;
  let nearestIdx = 0;

  for (let i = 0; i < samplePoints.length; i++) {
    const sp = samplePoints[i];
    const dx = pos.x - sp.x;
    const dz = pos.z - sp.z;
    const d = dx * dx + dz * dz;
    if (d < minDist) {
      minDist = d;
      nearestIdx = i;
    }
  }

  return {
    index: nearestIdx,
    t: nearestIdx / samplePoints.length,
    dist: Math.sqrt(minDist),
  };
}

export function buildRoadMesh(
  geo: TrackGeometry,
  roadColor: number
): THREE.Mesh {
  const pts = geo.samplePoints;
  const norms = geo.normals;
  const HALF_W = 8;
  const n = pts.length;

  const verts: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const idx = i % n;
    const p = pts[idx];
    const norm = norms[idx];

    verts.push(p.x - norm.x * HALF_W, 0.02, p.z - norm.z * HALF_W);
    verts.push(p.x + norm.x * HALF_W, 0.02, p.z + norm.z * HALF_W);
  }

  for (let i = 0; i < n; i++) {
    const b = i * 2;
    indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();

  const mat = new THREE.MeshLambertMaterial({ color: roadColor });
  return new THREE.Mesh(roadGeo, mat);
}

export function buildCurbMesh(geo: TrackGeometry): THREE.Mesh[] {
  const pts = geo.samplePoints;
  const norms = geo.normals;
  const HALF_W = 8;
  const CURB_W = 1.2;
  const n = pts.length;
  const meshes: THREE.Mesh[] = [];

  const leftVerts: number[] = [];
  const rightVerts: number[] = [];
  const leftIndices: number[] = [];
  const rightIndices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const idx = i % n;
    const p = pts[idx];
    const norm = norms[idx];
    const isEven = i % 8 < 4;

    const curbColor = isEven ? 0xCC2200 : 0xEEEEEE;
    // We just make two meshes with alternating colors using segments

    leftVerts.push(
      p.x - norm.x * HALF_W, 0.04, p.z - norm.z * HALF_W,
      p.x - norm.x * (HALF_W + CURB_W), 0.04, p.z - norm.z * (HALF_W + CURB_W)
    );
    rightVerts.push(
      p.x + norm.x * HALF_W, 0.04, p.z + norm.z * HALF_W,
      p.x + norm.x * (HALF_W + CURB_W), 0.04, p.z + norm.z * (HALF_W + CURB_W)
    );

    if (i < n) {
      const b = i * 2;
      leftIndices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      rightIndices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const buildSide = (verts: number[], inds: number[], color: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    g.setIndex(inds);
    g.computeVertexNormals();
    return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color }));
  };

  meshes.push(buildSide(leftVerts, leftIndices, 0xAA1100));
  meshes.push(buildSide(rightVerts, rightIndices, 0xAA1100));
  return meshes;
}

export function buildBarriers(
  geo: TrackGeometry,
  barrierColor: number
): THREE.Mesh {
  const pts = geo.samplePoints;
  const norms = geo.normals;
  const BARRIER_DIST = 10.5;
  const n = pts.length;

  const leftBoxes: THREE.BoxGeometry[] = [];
  const merged: THREE.Mesh[] = [];

  const mat = new THREE.MeshLambertMaterial({ color: barrierColor });

  // Create barrier posts every ~15 units
  for (let i = 0; i < n; i += 3) {
    const p = pts[i];
    const norm = norms[i];

    [-1, 1].forEach(side => {
      const bx = p.x + norm.x * BARRIER_DIST * side;
      const bz = p.z + norm.z * BARRIER_DIST * side;
      const barrier = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.8, 2.5),
        mat
      );
      barrier.position.set(bx, 0.4, bz);
      const angle = Math.atan2(norm.x * side, norm.z * side);
      barrier.rotation.y = angle;
      merged.push(barrier);
    });
  }

  // Group into a single merged mesh for performance
  const group = new THREE.Group();
  merged.forEach(m => group.add(m));

  // Return as a group cast as a mesh (caller adds to scene)
  return group as unknown as THREE.Mesh;
}

export function getStartPositions(
  geo: TrackGeometry,
  count: number
): Array<{ x: number; z: number; heading: number }> {
  const positions: Array<{ x: number; z: number; heading: number }> = [];
  const n = geo.samplePoints.length;

  for (let i = 0; i < count; i++) {
    // Grid formation: 2 wide, spread behind
    const row = Math.floor(i / 2);
    const col = i % 2;
    const spacing = 10;
    const rowOffset = row * spacing;
    const colOffset = (col === 0 ? -4.5 : 4.5);

    // Go backward along track from start
    const ptIdx = Math.max(0, n - 1 - Math.floor(rowOffset / 5));
    const p = geo.samplePoints[ptIdx];
    const t = geo.tangents[ptIdx];
    const norm = geo.normals[ptIdx];

    positions.push({
      x: p.x + norm.x * colOffset,
      z: p.z + norm.z * colOffset,
      heading: Math.atan2(t.x, t.z),
    });
  }

  return positions;
}
