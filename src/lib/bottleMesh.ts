import * as THREE from 'three';
import {
  buildCanBodyPoints,
  buildCanBottomCapPoints,
  buildCanProfile,
  buildCanTopCapPoints,
} from './bottleMath';
import { FLAVOURS, type FlavourKey } from './flavours';
import { BOTTLE_BODY_RADIUS } from './layout';

export interface BottleRig {
  poseGroup: THREE.Group;
  alignGroup: THREE.Group;
  spinGroup: THREE.Group;
  bodyMat: THREE.MeshPhysicalMaterial;
  labelMat: THREE.MeshPhysicalMaterial;
  aluminumMat: THREE.MeshPhysicalMaterial;
  dropletMat: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

/**
 * Builds a realistic beveled aluminum pull-tab paddle with finger loop & lift nose.
 */
function buildPullTabGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const w = 38;
  const len = 96;
  const r = w / 2;

  shape.moveTo(-r, -16);
  shape.lineTo(-r, len - r);
  shape.absarc(0, len - r, r, Math.PI, 0, true);
  shape.lineTo(r, -16);
  shape.absarc(0, -16, r * 0.88, 0, Math.PI, true);
  shape.closePath();

  // Finger loop cutout hole
  const hole = new THREE.Path();
  hole.absarc(0, len - r - 4, r * 0.56, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  // Small rivet slot cutout near center
  const frontHole = new THREE.Path();
  frontHole.absarc(0, 18, r * 0.32, 0, Math.PI * 2, true);
  shape.holes.push(frontHole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 3.4,
    bevelEnabled: true,
    bevelThickness: 1.2,
    bevelSize: 1.1,
    bevelSegments: 3,
    curveSegments: 24,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function createBottleRig(
  initialFlavour: FlavourKey,
  canWrapTextures: Record<FlavourKey, THREE.Texture>,
  brushedRoughnessMap: THREE.Texture,
): BottleRig {
  const profile = buildCanProfile(2);
  const f = FLAVOURS[initialFlavour];

  const poseGroup = new THREE.Group();
  const alignGroup = new THREE.Group();
  alignGroup.rotation.z = -Math.PI / 2;
  const spinGroup = new THREE.Group();

  poseGroup.add(alignGroup);
  alignGroup.add(spinGroup);

  // 1. Raw Brushed Aluminum End Caps (Bottom chime + dome punt, Top shoulder + rolled double-seam + countersunk lid)
  const aluminumMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#dde3ea'),
    metalness: 0.92,
    roughness: 0.24,
    roughnessMap: brushedRoughnessMap,
    anisotropy: 0.85,
    clearcoat: 0.25,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.15,
    toneMapped: false,
  });

  const bottomCapPts = buildCanBottomCapPoints(profile).map((p) => new THREE.Vector2(p.r, p.u));
  const bottomCapGeo = new THREE.LatheGeometry(bottomCapPts, 128);
  const bottomCapMesh = new THREE.Mesh(bottomCapGeo, aluminumMat);
  spinGroup.add(bottomCapMesh);

  const topCapPts = buildCanTopCapPoints(profile).map((p) => new THREE.Vector2(p.r, p.u));
  const topCapGeo = new THREE.LatheGeometry(topCapPts, 128);
  const topCapMesh = new THREE.Mesh(topCapGeo, aluminumMat);
  spinGroup.add(topCapMesh);

  // Stamped dark score-line groove ring on the recessed lid (u = 672.5)
  const scoreRingGeo = new THREE.TorusGeometry(54, 1.3, 12, 64);
  scoreRingGeo.rotateX(Math.PI / 2);
  const scoreRingMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#7a828c'),
    metalness: 0.85,
    roughness: 0.4,
    toneMapped: false,
  });
  const scoreRingMesh = new THREE.Mesh(scoreRingGeo, scoreRingMat);
  scoreRingMesh.position.y = 672.5;
  spinGroup.add(scoreRingMesh);

  // 2. 3D Pull-Tab & Rivet seated flush on top lid (u = 673)
  const pullTabGeo = buildPullTabGeometry();
  const pullTabMesh = new THREE.Mesh(pullTabGeo, aluminumMat);
  pullTabMesh.position.set(0, 673.2, -14);
  pullTabMesh.rotation.y = 0.35;
  pullTabMesh.scale.setScalar(0.88);
  spinGroup.add(pullTabMesh);

  const rivetGeo = new THREE.CylinderGeometry(7.5, 8.5, 5.5, 24);
  const rivetMesh = new THREE.Mesh(rivetGeo, aluminumMat);
  rivetMesh.position.set(0, 675, 0);
  spinGroup.add(rivetMesh);

  // 3. Anodized Metallic Body Sleeve (u = 44..602)
  const bodyPts = buildCanBodyPoints(profile).map((p) => new THREE.Vector2(p.r, p.u));
  const bodyGeo = new THREE.LatheGeometry(bodyPts, 128);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(f.canBodyColor),
    metalness: 0.62,
    roughness: 0.28,
    roughnessMap: brushedRoughnessMap,
    clearcoat: 0.55,
    clearcoatRoughness: 0.14,
    emissive: new THREE.Color(f.canEmissive),
    emissiveIntensity: 0.3,
    envMapIntensity: 1.05,
    toneMapped: false,
  });
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  spinGroup.add(bodyMesh);

  // 4. Full-Wrap 360-degree Printed Can Label (u = 48..594, radius R + 0.55)
  const labelGeo = new THREE.CylinderGeometry(
    BOTTLE_BODY_RADIUS + 0.55,
    BOTTLE_BODY_RADIUS + 0.55,
    546,
    128,
    1,
    true,
    -Math.PI,
    Math.PI * 2,
  );
  const labelMat = new THREE.MeshPhysicalMaterial({
    map: canWrapTextures[initialFlavour],
    metalness: 0.32,
    roughness: 0.3,
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
    envMapIntensity: 0.95,
    toneMapped: false,
  });
  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.y = 321;
  spinGroup.add(labelMesh);

  // 5. Chilled Condensation Droplets (clear specular dew domes on cylindrical wall)
  const dropletCount = 110;
  const dropletGeo = new THREE.SphereGeometry(1, 14, 12);
  const dropletMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0c1216'),
    roughness: 0.015,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    specularIntensity: 1.0,
    envMapIntensity: 2.4,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    toneMapped: false,
  });
  const droplets = new THREE.InstancedMesh(dropletGeo, dropletMat, dropletCount);
  droplets.frustumCulled = false;

  const dummy = new THREE.Object3D();
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < dropletCount; i++) {
    const theta = rand() * Math.PI * 2;
    const u = 66 + rand() * 510;
    const size = 1.8 + Math.pow(rand(), 1.8) * 4.4;
    const r = BOTTLE_BODY_RADIUS + 0.55;

    dummy.position.set(r * Math.sin(theta), u, r * Math.cos(theta));
    dummy.rotation.set(0, theta, 0);
    dummy.scale.set(size * 0.9, size * 1.18, size * 0.48);
    dummy.updateMatrix();
    droplets.setMatrixAt(i, dummy.matrix);
  }
  droplets.instanceMatrix.needsUpdate = true;
  spinGroup.add(droplets);

  return {
    poseGroup,
    alignGroup,
    spinGroup,
    bodyMat,
    labelMat,
    aluminumMat,
    dropletMat,
    dispose: () => {
      bottomCapGeo.dispose();
      topCapGeo.dispose();
      scoreRingGeo.dispose();
      pullTabGeo.dispose();
      rivetGeo.dispose();
      bodyGeo.dispose();
      labelGeo.dispose();
      dropletGeo.dispose();
      aluminumMat.dispose();
      scoreRingMat.dispose();
      bodyMat.dispose();
      labelMat.dispose();
      dropletMat.dispose();
    },
  };
}

export function applyFlavourToBottle(
  rig: BottleRig,
  flavourKey: FlavourKey,
  canWrapTextures: Record<FlavourKey, THREE.Texture>,
): void {
  const f = FLAVOURS[flavourKey];
  rig.bodyMat.color.set(f.canBodyColor);
  rig.bodyMat.emissive.set(f.canEmissive);
  rig.labelMat.map = canWrapTextures[flavourKey];
  rig.labelMat.needsUpdate = true;
}
