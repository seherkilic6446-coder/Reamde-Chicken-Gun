import * as THREE from 'three';
import { createScaryBlackEntity, type ScaryBlackEntityHandle } from './scaryEntity';
import {
  createAsphaltTextures,
  createBuildingFacadeTexture,
  createGrassTextures,
  createWoodPlankTexture,
} from './textures';
import type { Aabb2D, MapId } from './types';

export interface BuiltMap {
  group: THREE.Group;
  arenaBound: number;
  colliders: Aabb2D[];
  playerSpawn: { x: number; z: number; yaw: number };
  enemySpawns: { x: number; z: number }[];
  pickupSpots: { x: number; z: number }[];
  scaryEntity?: ScaryBlackEntityHandle;
  skyColor: number;
  fogDensity: number;
  dispose: () => void;
}

function addBoxProp(
  parent: THREE.Group,
  colliders: Aabb2D[],
  w: number,
  h: number,
  d: number,
  x: number,
  yBase: number,
  z: number,
  mat: THREE.Material,
  solid = true
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, yBase + h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);

  if (solid) {
    colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      maxY: yBase + h,
    });
  }
  return mesh;
}

function buildChalohouseMap(anisotropy: number): BuiltMap {
  const group = new THREE.Group();
  const colliders: Aabb2D[] = [];
  const arenaBound = 36;
  const disposables: { dispose: () => void }[] = [];

  const grassTex = createGrassTextures(anisotropy);
  const woodTex = createWoodPlankTexture(anisotropy, '#9c6330');
  const redBarnTex = createWoodPlankTexture(anisotropy, '#b91c1c');
  disposables.push(grassTex.map, grassTex.bumpMap, woodTex, redBarnTex);

  // Extended terrain beyond playable zone (180x180)
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: grassTex.map,
    bumpMap: grassTex.bumpMap,
    bumpScale: 0.08,
    roughness: 0.88,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Dirt farmyard cross paths (+0.025 Y offset to avoid z-fighting)
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0xa17c55, roughness: 0.92, metalness: 0.0 });
  const pathNS = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 68), dirtMat);
  pathNS.rotation.x = -Math.PI / 2;
  pathNS.position.y = 0.025;
  pathNS.receiveShadow = true;
  const pathEW = new THREE.Mesh(new THREE.PlaneGeometry(68, 5.5), dirtMat);
  pathEW.rotation.x = -Math.PI / 2;
  pathEW.position.y = 0.03;
  pathEW.receiveShadow = true;
  group.add(pathNS, pathEW);

  // 1. CHALOHOUSE (Main Composite Farmhouse Landmark at z = -18, facing +Z toward player)
  const houseGroup = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: woodTex, roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72, metalness: 0.08 });
  const porchMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, metalness: 0.25 });

  // Foundation & Porch
  addBoxProp(houseGroup, colliders, 12.6, 0.35, 11.2, 0, 0, -18, porchMat, false);

  // Hollow Main House Perimeter Walls (door remains CLOSED at z = -14.36!)
  // Back wall
  addBoxProp(houseGroup, colliders, 11.4, 5.2, 0.32, 0, 0.35, -23.04, wallMat, true);

  // Left & Right side walls (solid so looking through front windows always shows dark room interior)
  addBoxProp(houseGroup, colliders, 0.32, 5.2, 8.8, -5.54, 0.35, -18.8, wallMat, true);
  addBoxProp(houseGroup, colliders, 0.32, 5.2, 8.8, 5.54, 0.35, -18.8, wallMat, true);

  // Front wall (z = -14.55, outer face at -14.4) with wider/lower transparent window openings at x = ±3.05 (spanning ±1.6..±4.5, y = 1.75..3.50)
  addBoxProp(houseGroup, colliders, 11.4, 1.4, 0.3, 0, 0.35, -14.55, wallMat, false); // Lower wall under windows (0.35..1.75)
  addBoxProp(houseGroup, colliders, 11.4, 2.05, 0.3, 0, 3.5, -14.55, wallMat, false); // Upper header above windows
  addBoxProp(houseGroup, colliders, 1.2, 1.75, 0.3, -5.1, 1.75, -14.55, wallMat, false); // Left outer pier
  addBoxProp(houseGroup, colliders, 3.2, 1.75, 0.3, 0, 1.75, -14.55, wallMat, false); // Center wall (behind closed door)
  addBoxProp(houseGroup, colliders, 1.2, 1.75, 0.3, 5.1, 1.75, -14.55, wallMat, false); // Right outer pier
  // Solid collider spanning full front wall + closed door so player cannot enter through door/windows
  colliders.push({
    minX: -5.7,
    maxX: 5.7,
    minZ: -14.75,
    maxZ: -14.32,
    maxY: 5.55,
  });

  // Interior dark wood floor, dim back backdrop & ceiling so inside of house looks moody and distinct through windows
  const interiorFloorMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.9 });
  const interiorBackMat = new THREE.MeshStandardMaterial({ color: 0x6b4b36, roughness: 0.88 });
  const interiorFloor = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.06, 8.2), interiorFloorMat);
  interiorFloor.position.set(0, 0.37, -18.8);
  interiorFloor.receiveShadow = true;
  const interiorBackPanel = new THREE.Mesh(new THREE.BoxGeometry(10.6, 4.9, 0.08), interiorBackMat);
  interiorBackPanel.position.set(0, 2.85, -22.84);
  const interiorCeiling = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.14, 8.5), porchMat);
  interiorCeiling.position.set(0, 5.45, -18.8);
  const interiorGlow = new THREE.PointLight(0xffdddd, 6.0, 16, 1.2);
  interiorGlow.position.set(0, 3.4, -18.5);
  houseGroup.add(interiorFloor, interiorBackPanel, interiorCeiling, interiorGlow);

  // Porch columns & overhang
  [-4.8, -1.8, 1.8, 4.8].forEach((px) => {
    addBoxProp(houseGroup, colliders, 0.32, 3.4, 0.32, px, 0.35, -12.9, trimMat, true);
  });
  addBoxProp(houseGroup, colliders, 12.2, 0.28, 3.4, 0, 3.75, -13.9, roofMat, false);
  // Pitched roof (2 angled slabs + solid gable infill)
  const roofLeft = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.32, 10.2), roofMat);
  roofLeft.position.set(-2.9, 6.65, -18.8);
  roofLeft.rotation.z = 0.42;
  roofLeft.castShadow = true;
  const roofRight = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.32, 10.2), roofMat);
  roofRight.position.set(2.9, 6.65, -18.8);
  roofRight.rotation.z = -0.42;
  roofRight.castShadow = true;
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-5.7, 0);
  gableShape.lineTo(5.7, 0);
  gableShape.lineTo(0, 2.55);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 8.78, bevelEnabled: false });
  const gableMesh = new THREE.Mesh(gableGeo, wallMat);
  gableMesh.position.set(0, 5.5, -23.19);
  gableMesh.castShadow = true;
  houseGroup.add(roofLeft, roofRight, gableMesh);
  // Chimney + closed front door + jambs + transparent front windows
  addBoxProp(houseGroup, colliders, 1.2, 3.2, 1.2, 3.4, 5.4, -20.5, new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85 }), false);
  addBoxProp(houseGroup, colliders, 0.22, 2.8, 0.28, -1.05, 0.35, -14.3, trimMat, false);
  addBoxProp(houseGroup, colliders, 0.22, 2.8, 0.28, 1.05, 0.35, -14.3, trimMat, false);
  addBoxProp(houseGroup, colliders, 1.8, 2.6, 0.16, 0, 0.35, -14.36, porchMat, false);

  const windowPaneMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  [-3.05, 3.05].forEach((wx) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.75, 0.08), windowPaneMat);
    pane.position.set(wx, 2.62, -14.48);
    houseGroup.add(pane);
    addBoxProp(houseGroup, colliders, 3.05, 0.16, 0.24, wx, 1.62, -14.32, trimMat, false);
    addBoxProp(houseGroup, colliders, 3.05, 0.14, 0.22, wx, 3.48, -14.32, trimMat, false);
  });

  // Scary Black Entity standing INSIDE the middle of the house (door stays closed!)
  const scaryEntity = createScaryBlackEntity(0, 0.38, -16.15);
  houseGroup.add(scaryEntity.group);
  colliders.push({
    minX: -0.65,
    maxX: 0.65,
    minZ: -16.8,
    maxZ: -15.5,
    maxY: 3.4,
  });

  group.add(houseGroup);

  // 2. RED BARN / COOP (on West flank x = -20, z = 4)
  const barnMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: redBarnTex, roughness: 0.8 });
  addBoxProp(group, colliders, 9.5, 4.8, 12, -20, 0, 4, barnMat, true);
  const barnRoofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
  const barnRoofL = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.3, 12.6), barnRoofMat);
  barnRoofL.position.set(-22.4, 5.9, 4);
  barnRoofL.rotation.z = 0.44;
  barnRoofL.castShadow = true;
  const barnRoofR = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.3, 12.6), barnRoofMat);
  barnRoofR.position.set(-17.6, 5.9, 4);
  barnRoofR.rotation.z = -0.44;
  barnRoofR.castShadow = true;
  const barnGableShape = new THREE.Shape();
  barnGableShape.moveTo(-4.75, 0);
  barnGableShape.lineTo(4.75, 0);
  barnGableShape.lineTo(0, 2.2);
  barnGableShape.closePath();
  const barnGable = new THREE.Mesh(
    new THREE.ExtrudeGeometry(barnGableShape, { depth: 11.96, bevelEnabled: false }),
    barnMat
  );
  barnGable.position.set(-20, 4.8, -1.98);
  group.add(barnRoofL, barnRoofR, barnGable);
  // Silo next to barn (tall landmark)
  const siloMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.65 });
  const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 10.5, 16), siloMat);
  silo.position.set(-20, 5.25, -4.5);
  silo.castShadow = true;
  const siloCap = new THREE.Mesh(new THREE.SphereGeometry(2.1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), roofMat);
  siloCap.position.set(-20, 10.5, -4.5);
  group.add(silo, siloCap);
  colliders.push({ minX: -22.2, maxX: -17.8, minZ: -6.7, maxZ: -2.3, maxY: 12 });

  // 3. FARM PICKUP TRUCK (East side x = 16, z = 6)
  const truckGroup = new THREE.Group();
  const truckPaint = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3, metalness: 0.55 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 });
  addBoxProp(truckGroup, colliders, 2.4, 1.0, 5.2, 16, 0.4, 6, truckPaint, true);
  addBoxProp(truckGroup, colliders, 2.2, 1.1, 2.0, 16, 1.4, 4.9, truckPaint, false);
  addBoxProp(truckGroup, colliders, 2.0, 0.75, 0.14, 16, 1.5, 3.9, glassMat, false);
  [
    [-1.22, -1.6],
    [1.22, -1.6],
    [-1.22, 1.6],
    [1.22, 1.6],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.36, 14), tireMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(16 + wx, 0.48, 6 + wz);
    wheel.castShadow = true;
    truckGroup.add(wheel);
  });
  group.add(truckGroup);

  // 4. HAY BALES & WOODEN CRATES (Tactical Cover Clusters)
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.92, metalness: 0.0 });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
  const coverSpots: [number, number, number, number, 'hay' | 'crate'][] = [
    [-7, -4, 2.2, 1.4, 'hay'],
    [-8.6, -2.6, 1.8, 1.4, 'hay'],
    [7.5, -6.5, 2.0, 1.6, 'crate'],
    [9.4, -6.5, 1.8, 1.4, 'hay'],
    [-6, 12, 2.1, 1.5, 'crate'],
    [8.5, 15, 2.2, 1.4, 'hay'],
    [0, -4, 1.6, 1.2, 'crate'],
    [18, -14, 2.4, 1.6, 'hay'],
  ];
  coverSpots.forEach(([x, z, w, h, kind]) => {
    addBoxProp(group, colliders, w, h, w, x, 0, z, kind === 'hay' ? hayMat : crateMat, true);
  });

  // 5. PERIMETER WOODEN FENCE + INSTANCED PINE TREES BEYOND PLAYABLE BOUND
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  for (let i = -32; i <= 32; i += 8) {
    addBoxProp(group, colliders, 7.6, 1.2, 0.25, i, 0, -arenaBound, fenceMat, true);
    addBoxProp(group, colliders, 7.6, 1.2, 0.25, i, 0, arenaBound, fenceMat, true);
    addBoxProp(group, colliders, 0.25, 1.2, 7.6, -arenaBound, 0, i, fenceMat, true);
    addBoxProp(group, colliders, 0.25, 1.2, 7.6, arenaBound, 0, i, fenceMat, true);
  }

  // Instanced Pine Trees around outer ring (36 trees)
  const treeCount = 36;
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.5, 3.2, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
  const crownGeo = new THREE.ConeGeometry(2.3, 5.4, 8);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
  trunks.castShadow = true;
  crowns.castShadow = true;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2;
    const dist = 42 + (i % 3) * 6;
    const tx = Math.cos(angle) * dist;
    const tz = Math.sin(angle) * dist;
    const s = 0.85 + (i % 4) * 0.14;

    dummy.position.set(tx, 1.6 * s, tz);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = angle;
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 5.0 * s, tz);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);

    tint.setHSL(0.32 + (i % 5) * 0.015, 0.55, 0.3 + (i % 3) * 0.05);
    crowns.setColorAt(i, tint);
  }
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  group.add(trunks, crowns);

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
    group.traverse((n) => {
      if ((n as THREE.Mesh).isMesh) {
        const m = n as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material.dispose();
      }
    });
  };

  return {
    group,
    arenaBound: arenaBound - 1,
    colliders,
    playerSpawn: { x: 0, z: 16, yaw: Math.PI }, // Facing North toward Chalohouse farmhouse!
    enemySpawns: [
      { x: -12, z: -8 },
      { x: 12, z: -10 },
      { x: -16, z: 18 },
      { x: 18, z: 18 },
      { x: 0, z: -26 },
      { x: -26, z: -18 },
    ],
    pickupSpots: [
      { x: -9, z: 2 },
      { x: 9, z: 2 },
      { x: 0, z: -9 },
      { x: 16, z: -10 },
    ],
    scaryEntity,
    skyColor: 0x7ec8f2,
    fogDensity: 0.0085,
    dispose,
  };
}

function buildBase01CityMap(anisotropy: number): BuiltMap {
  const group = new THREE.Group();
  const colliders: Aabb2D[] = [];
  const arenaBound = 40;
  const disposables: { dispose: () => void }[] = [];

  const asphaltTex = createAsphaltTextures(anisotropy);
  const facadeA = createBuildingFacadeTexture(anisotropy, '#64748b', '#38bdf8');
  const facadeB = createBuildingFacadeTexture(anisotropy, '#475569', '#93c5fd');
  const facadeC = createBuildingFacadeTexture(anisotropy, '#78716c', '#bae6fd');
  disposables.push(asphaltTex.map, facadeA, facadeB, facadeC);

  // Extended urban ground (180x180)
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: asphaltTex.map,
    roughness: 0.84,
    metalness: 0.06,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), asphaltMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Concrete sidewalks (+0.03 Y offset)
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const crosswalkMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
  const plazaCoords: [number, number, number, number][] = [
    [-20, -20, 18, 18],
    [20, -20, 18, 18],
    [-20, 20, 18, 18],
    [20, 20, 18, 18],
  ];
  plazaCoords.forEach(([x, z, w, d]) => {
    addBoxProp(group, colliders, w, 0.14, d, x, 0, z, sidewalkMat, false);
  });

  // Crosswalk stripes at central intersection
  for (let i = -3; i <= 3; i++) {
    const stripeN = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 3.2), crosswalkMat);
    stripeN.rotation.x = -Math.PI / 2;
    stripeN.position.set(i * 1.8, 0.03, -8.5);
    const stripeS = stripeN.clone();
    stripeS.position.set(i * 1.8, 0.03, 8.5);
    group.add(stripeN, stripeS);
  }

  // 4 Corner Multi-Story City Buildings (Composite with rooftop trims & HVAC)
  const matA = new THREE.MeshStandardMaterial({ color: 0xffffff, map: facadeA, roughness: 0.6 });
  const matB = new THREE.MeshStandardMaterial({ color: 0xffffff, map: facadeB, roughness: 0.55 });
  const matC = new THREE.MeshStandardMaterial({ color: 0xffffff, map: facadeC, roughness: 0.65 });
  const roofTrimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.5 });
  const antennaMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.8 });

  const cityBlocks: [number, number, number, number, number, THREE.Material][] = [
    [-20, -20, 12, 16, 12, matA],
    [20, -20, 12, 22, 12, matB], // Tall tower landmark visible from spawn
    [-20, 20, 12, 14, 12, matC],
    [20, 20, 12, 18, 12, matA],
  ];
  cityBlocks.forEach(([x, z, w, h, d, mat], idx) => {
    addBoxProp(group, colliders, w, h, d, x, 0.14, z, mat, true);
    addBoxProp(group, colliders, w + 0.5, 0.6, d + 0.5, x, 0.14 + h, z, roofTrimMat, false);
    addBoxProp(group, colliders, 2.4, 1.3, 2.2, x - 2, 0.74 + h, z + 1.5, roofTrimMat, false);
    if (idx === 1 || idx === 3) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 5.5, 8), antennaMat);
      spire.position.set(x + 2.5, h + 3.4, z - 2);
      group.add(spire);
    }
  });

  // Cargo Containers (Composite with dark frame trim & side ribs) & Concrete Jersey Barriers
  const containerBlue = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55, metalness: 0.35 });
  const containerOrange = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.58, metalness: 0.3 });
  const containerTrim = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 });
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });

  const addContainer = (x: number, z: number, w: number, d: number, mat: THREE.Material) => {
    addBoxProp(group, colliders, w, 2.6, d, x, 0, z, mat, true);
    addBoxProp(group, colliders, w + 0.16, 0.22, d + 0.16, x, 2.48, z, containerTrim, false);
    addBoxProp(group, colliders, w + 0.16, 0.22, d + 0.16, x, 0, z, containerTrim, false);
    const ribs = w > d ? 4 : 4;
    for (let r = -1.5; r <= 1.5; r += 3 / (ribs - 1)) {
      if (w > d) {
        addBoxProp(group, colliders, 0.16, 2.1, d + 0.1, x + r * 1.4, 0.24, z, mat, false);
      } else {
        addBoxProp(group, colliders, w + 0.1, 2.1, 0.16, x, 0.24, z + r * 1.4, mat, false);
      }
    }
  };
  addContainer(-6.5, -4, 2.6, 6.2, containerBlue);
  addContainer(7.5, -10, 6.2, 2.6, containerOrange);
  addContainer(7.0, 8, 2.6, 6.2, containerBlue);

  // Jersey barriers
  [
    [0, -14, 4.4, 1.1, 0.9],
    [-10, 4, 0.9, 1.1, 4.4],
    [13, 0, 0.9, 1.1, 4.4],
    [-4, 13, 4.4, 1.1, 0.9],
  ].forEach(([x, z, w, h, d]) => {
    addBoxProp(group, colliders, w, h, d, x, 0, z, barrierMat, true);
  });

  // Streetlamps (Composite 3-part: base, pole, glowing head)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.75 });
  const lampHeadMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  [
    [-10.5, -10.5],
    [10.5, -10.5],
    [-10.5, 10.5],
    [10.5, 10.5],
  ].forEach(([lx, lz]) => {
    addBoxProp(group, colliders, 0.45, 0.5, 0.45, lx, 0, lz, poleMat, true);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 8), poleMat);
    pole.position.set(lx, 2.8, lz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.14), poleMat);
    arm.position.set(lx + (lx < 0 ? 0.6 : -0.6), 5.3, lz);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.35), lampHeadMat);
    bulb.position.set(lx + (lx < 0 ? 1.1 : -1.1), 5.2, lz);
    group.add(pole, arm, bulb);
  });

  // Perimeter city walls / outer skyline silhouettes (InstancedMesh)
  const skylineCount = 24;
  const skyGeo = new THREE.BoxGeometry(12, 26, 12);
  const skyMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 });
  const skyline = new THREE.InstancedMesh(skyGeo, skyMat, skylineCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < skylineCount; i++) {
    const a = (i / skylineCount) * Math.PI * 2;
    const dist = 56 + (i % 2) * 8;
    const hScale = 0.65 + (i % 4) * 0.32;
    dummy.position.set(Math.cos(a) * dist, 13 * hScale, Math.sin(a) * dist);
    dummy.scale.set(1, hScale, 1);
    dummy.rotation.y = a;
    dummy.updateMatrix();
    skyline.setMatrixAt(i, dummy.matrix);
  }
  skyline.computeBoundingSphere();
  group.add(skyline);

  // Guard perimeter bollards at arenaBound
  for (let i = -36; i <= 36; i += 9) {
    addBoxProp(group, colliders, 8.2, 1.2, 0.6, i, 0, -arenaBound, barrierMat, true);
    addBoxProp(group, colliders, 8.2, 1.2, 0.6, i, 0, arenaBound, barrierMat, true);
    addBoxProp(group, colliders, 0.6, 1.2, 8.2, -arenaBound, 0, i, barrierMat, true);
    addBoxProp(group, colliders, 0.6, 1.2, 8.2, arenaBound, 0, i, barrierMat, true);
  }

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
    group.traverse((n) => {
      if ((n as THREE.Mesh).isMesh) {
        const m = n as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material.dispose();
      }
    });
  };

  return {
    group,
    arenaBound: arenaBound - 1,
    colliders,
    playerSpawn: { x: 0, z: 22, yaw: Math.PI }, // Open avenue facing central intersection & tall tower!
    enemySpawns: [
      { x: -12, z: -24 },
      { x: 12, z: -24 },
      { x: -28, z: 0 },
      { x: 28, z: 0 },
      { x: 0, z: -30 },
      { x: 14, z: 24 },
    ],
    pickupSpots: [
      { x: 0, z: 0 },
      { x: -11, z: -11 },
      { x: 11, z: 11 },
      { x: 0, z: -20 },
    ],
    skyColor: 0x93c5fd,
    fogDensity: 0.0095,
    dispose,
  };
}

export function buildGameMap(mapId: MapId, anisotropy: number): BuiltMap {
  return mapId === 'base01' ? buildBase01CityMap(anisotropy) : buildChalohouseMap(anisotropy);
}
