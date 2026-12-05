import * as THREE from 'three';
import type { FootId, GunId, HatId } from './types';

export interface ChickenRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  rightWingPivot: THREE.Group;
  leftWingPivot: THREE.Group;
  headGroup: THREE.Group;
  hatAnchor: THREE.Group;
  gunAnchor: THREE.Group;
  muzzlePoint: THREE.Object3D;
  hitFlashMeshes: THREE.Mesh[];
  setLoadout: (hat: HatId, foot: FootId, gun: GunId) => void;
  dispose: () => void;
}

function makeMat(color: number, roughness = 0.65, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function buildHatGroup(hat: HatId): THREE.Group {
  const g = new THREE.Group();
  if (hat === 'none') return g;

  if (hat === 'cap') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      makeMat(0xdc2626, 0.6, 0.05)
    );
    dome.position.y = 0.02;
    const brim = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.04, 0.28),
      makeMat(0x991b1b, 0.5, 0.05)
    );
    brim.position.set(0, 0.02, 0.2);
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), makeMat(0xffffff, 0.4));
    button.position.y = 0.29;
    g.add(dome, brim, button);
  } else if (hat === 'viking') {
    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.29, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      makeMat(0x94a3b8, 0.3, 0.8)
    );
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.295, 0.295, 0.07, 16),
      makeMat(0x475569, 0.35, 0.85)
    );
    band.position.y = 0.02;
    const hornGeo = new THREE.ConeGeometry(0.06, 0.26, 10);
    const hornMat = makeMat(0xfef3c7, 0.55, 0.05);
    const leftHorn = new THREE.Mesh(hornGeo, hornMat);
    leftHorn.position.set(-0.27, 0.16, 0);
    leftHorn.rotation.z = Math.PI * 0.35;
    const rightHorn = new THREE.Mesh(hornGeo, hornMat);
    rightHorn.position.set(0.27, 0.16, 0);
    rightHorn.rotation.z = -Math.PI * 0.35;
    g.add(helm, band, leftHorn, rightHorn);
  } else if (hat === 'tophat') {
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.04, 18),
      makeMat(0x0f172a, 0.45, 0.1)
    );
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.23, 0.34, 18),
      makeMat(0x1e293b, 0.5, 0.1)
    );
    crown.position.y = 0.18;
    const ribbon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.245, 0.245, 0.07, 18),
      makeMat(0xeab308, 0.25, 0.75)
    );
    ribbon.position.y = 0.06;
    g.add(brim, crown, ribbon);
  } else if (hat === 'tactical') {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
      makeMat(0x4d7c0f, 0.72, 0.1)
    );
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.1, 0.12),
      makeMat(0x38bdf8, 0.15, 0.8)
    );
    visor.position.set(0, 0.05, 0.25);
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.05, 0.42),
      makeMat(0x365314, 0.8, 0.05)
    );
    strap.position.y = 0.06;
    g.add(shell, visor, strap);
  } else if (hat === 'crown') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.21, 0.14, 16),
      makeMat(0xfacc15, 0.22, 0.9)
    );
    base.position.y = 0.07;
    g.add(base);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.14, 8),
        makeMat(0xfde047, 0.2, 0.9)
      );
      spike.position.set(Math.cos(a) * 0.19, 0.2, Math.sin(a) * 0.19);
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.035),
        makeMat(i % 2 === 0 ? 0xef4444 : 0x38bdf8, 0.15, 0.2)
      );
      gem.position.set(Math.cos(a) * 0.23, 0.08, Math.sin(a) * 0.23);
      g.add(spike, gem);
    }
  }
  return g;
}

function buildFootShoeGroup(foot: FootId): THREE.Group {
  const g = new THREE.Group();
  if (foot === 'claws') {
    const mat = makeMat(0xf59e0b, 0.55, 0.05);
    [-0.07, 0, 0.07].forEach((ox) => {
      const toe = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, 0.22), mat);
      toe.position.set(ox, 0.025, 0.06);
      g.add(toe);
    });
    return g;
  }

  const colorMap: Record<Exclude<FootId, 'claws'>, number> = {
    sneakers: 0xef4444,
    boots: 0x27272a,
    gold: 0xeab308,
    rocket: 0x0284c7,
  };
  const soleColor = foot === 'sneakers' ? 0xf8fafc : foot === 'gold' ? 0x78350f : 0x0f172a;
  const mainMat = makeMat(colorMap[foot], foot === 'gold' ? 0.22 : 0.55, foot === 'gold' ? 0.85 : 0.15);
  const soleMat = makeMat(soleColor, 0.75, 0.05);

  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.06, 0.34), soleMat);
  sole.position.set(0, 0.03, 0.05);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.14, 0.29), mainMat);
  upper.position.set(0, 0.12, 0.03);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.12, 10), mainMat);
  cuff.position.set(0, 0.2, -0.02);
  g.add(sole, upper, cuff);

  if (foot === 'rocket') {
    const pod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.055, 0.16, 10),
      makeMat(0xf97316, 0.3, 0.7)
    );
    pod.position.set(0, 0.12, -0.15);
    g.add(pod);
  }
  return g;
}

function buildGunGroup(gunId: GunId): { group: THREE.Group; muzzleZ: number; muzzleY: number } {
  const g = new THREE.Group();
  const darkSteel = makeMat(0x334155, 0.35, 0.82);
  const gripMat = makeMat(0x1e293b, 0.78, 0.1);
  const woodMat = makeMat(0x92400e, 0.72, 0.05);

  if (gunId === 'pistol') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.42), darkSteel);
    slide.position.set(0, 0.06, 0.16);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.14, 10), darkSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.07, 0.4);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.2, 0.11), gripMat);
    grip.position.set(0, -0.07, 0.02);
    grip.rotation.x = 0.22;
    g.add(slide, barrel, grip);
    return { group: g, muzzleZ: 0.48, muzzleY: 0.07 };
  }

  if (gunId === 'shotgun') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.32), woodMat);
    stock.position.set(0, 0.02, -0.04);
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.28), darkSteel);
    receiver.position.set(0, 0.05, 0.18);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.52, 10), darkSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.08, 0.54);
    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.24, 10), woodMat);
    pump.rotation.x = Math.PI / 2;
    pump.position.set(0, 0.02, 0.48);
    g.add(stock, receiver, barrel, pump);
    return { group: g, muzzleZ: 0.82, muzzleY: 0.08 };
  }

  if (gunId === 'ak47') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, 0.28), woodMat);
    stock.position.set(0, 0.03, -0.06);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.36), darkSteel);
    body.position.set(0, 0.06, 0.2);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.24), woodMat);
    handguard.position.set(0, 0.05, 0.48);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.36, 10), darkSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.08, 0.72);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.11), makeMat(0xb45309, 0.45, 0.4));
    mag.position.set(0, -0.1, 0.26);
    mag.rotation.x = 0.28;
    g.add(stock, body, handguard, barrel, mag);
    return { group: g, muzzleZ: 0.92, muzzleY: 0.08 };
  }

  if (gunId === 'bazooka') {
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.96, 14),
      makeMat(0x3f6212, 0.65, 0.2)
    );
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.12, 0.32);
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.11, 0.14, 14),
      makeMat(0x365314, 0.5, 0.4)
    );
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, 0.12, 0.84);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.1), gripMat);
    grip.position.set(0, -0.02, 0.26);
    g.add(tube, cone, grip);
    return { group: g, muzzleZ: 0.92, muzzleY: 0.12 };
  }

  // Laser blaster
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.16, 0.56),
    makeMat(0x0284c7, 0.28, 0.65)
  );
  chassis.position.set(0, 0.06, 0.28);
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.36, 12),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );
  core.rotation.x = Math.PI / 2;
  core.position.set(0, 0.08, 0.44);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.1), gripMat);
  grip.position.set(0, -0.06, 0.08);
  g.add(chassis, core, grip);
  return { group: g, muzzleZ: 0.65, muzzleY: 0.08 };
}

export function createChickenRig(options: {
  featherColor?: number;
  hat?: HatId;
  foot?: FootId;
  gun?: GunId;
  shadowTexture?: THREE.Texture;
}): ChickenRig {
  const featherColor = options.featherColor ?? 0xfefefe;
  const root = new THREE.Group();

  // Contact shadow disc grounded on Y = 0.015
  if (options.shadowTexture) {
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 20),
      new THREE.MeshBasicMaterial({
        map: options.shadowTexture,
        transparent: true,
        depthWrite: false,
        opacity: 0.48,
      })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.015;
    root.add(shadowDisc);
  }

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const featherMat = makeMat(featherColor, 0.78, 0.02);
  const combMat = makeMat(0xef4444, 0.55, 0.05);
  const beakMat = makeMat(0xf59e0b, 0.45, 0.08);
  const eyeWhiteMat = makeMat(0xffffff, 0.2, 0.0);
  const pupilMat = makeMat(0x0f172a, 0.15, 0.1);
  const legMat = makeMat(0xf59e0b, 0.6, 0.05);

  const hitFlashMeshes: THREE.Mesh[] = [];

  // 1. Primary body
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), featherMat);
  torso.scale.set(0.95, 1.08, 1.12);
  torso.position.set(0, 0.74, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);
  hitFlashMeshes.push(torso);

  // 2. Tail feathers
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0.82, -0.44);
  [-0.22, 0, 0.22].forEach((ry, idx) => {
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 8), featherMat);
    feather.position.set(ry * 0.5, idx === 1 ? 0.08 : 0.02, -0.06);
    feather.rotation.x = -Math.PI * 0.38;
    feather.rotation.z = -ry;
    tailGroup.add(feather);
  });
  bodyPivot.add(tailGroup);

  // 3. Head group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.24, 0.12);
  bodyPivot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), featherMat);
  head.castShadow = true;
  headGroup.add(head);
  hitFlashMeshes.push(head);

  // Comb (3 rounded ridges)
  [-0.08, 0, 0.08].forEach((oz, idx) => {
    const ridge = new THREE.Mesh(
      new THREE.SphereGeometry(idx === 1 ? 0.085 : 0.068, 10, 10),
      combMat
    );
    ridge.position.set(0, 0.28 + (idx === 1 ? 0.02 : 0), oz);
    headGroup.add(ridge);
  });

  // Beak + wattle
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 8), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.02, 0.31);
  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), combMat);
  wattle.position.set(0, -0.12, 0.25);
  headGroup.add(beak, wattle);

  // Eyes
  [-0.12, 0.12].forEach((ox) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), eyeWhiteMat);
    eye.position.set(ox, 0.06, 0.23);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), pupilMat);
    pupil.position.set(ox * 1.04, 0.06, 0.275);
    headGroup.add(eye, pupil);
  });

  // 4. Hat Anchor
  const hatAnchor = new THREE.Group();
  hatAnchor.position.set(0, 0.22, 0);
  headGroup.add(hatAnchor);

  // 5. Wings
  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(-0.44, 0.82, 0);
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.42), featherMat);
  leftWing.position.set(-0.04, -0.1, 0);
  leftWingPivot.add(leftWing);
  bodyPivot.add(leftWingPivot);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(0.44, 0.82, 0.08);
  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.38), featherMat);
  rightWing.position.set(0.04, -0.06, 0.08);
  rightWingPivot.add(rightWing);
  bodyPivot.add(rightWingPivot);

  // 6. Gun Anchor + muzzle
  const gunAnchor = new THREE.Group();
  gunAnchor.position.set(0.08, -0.1, 0.24);
  rightWingPivot.add(gunAnchor);

  const muzzlePoint = new THREE.Object3D();
  gunAnchor.add(muzzlePoint);

  // 7. Legs + Feet
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.18, 0.34, 0);
  const leftShin = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8), legMat);
  leftShin.position.y = -0.15;
  const leftFootAnchor = new THREE.Group();
  leftFootAnchor.position.y = -0.34;
  leftLegPivot.add(leftShin, leftFootAnchor);
  root.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.18, 0.34, 0);
  const rightShin = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8), legMat);
  rightShin.position.y = -0.15;
  const rightFootAnchor = new THREE.Group();
  rightFootAnchor.position.y = -0.34;
  rightLegPivot.add(rightShin, rightFootAnchor);
  root.add(rightLegPivot);

  const clearGroup = (grp: THREE.Group) => {
    while (grp.children.length > 0) {
      const child = grp.children[0];
      grp.remove(child);
      child.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) {
          const m = node as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
    }
  };

  const setLoadout = (hat: HatId, foot: FootId, gun: GunId) => {
    clearGroup(hatAnchor);
    hatAnchor.add(buildHatGroup(hat));

    clearGroup(leftFootAnchor);
    clearGroup(rightFootAnchor);
    leftFootAnchor.add(buildFootShoeGroup(foot));
    rightFootAnchor.add(buildFootShoeGroup(foot));

    // Clear gunAnchor children except muzzlePoint
    for (let i = gunAnchor.children.length - 1; i >= 0; i--) {
      const ch = gunAnchor.children[i];
      if (ch === muzzlePoint) continue;
      gunAnchor.remove(ch);
      ch.traverse((node) => {
        if ((node as THREE.Mesh).isMesh) {
          const m = node as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
    }

    const builtGun = buildGunGroup(gun);
    gunAnchor.add(builtGun.group);
    muzzlePoint.position.set(0, builtGun.muzzleY, builtGun.muzzleZ);
  };

  setLoadout(options.hat ?? 'none', options.foot ?? 'claws', options.gun ?? 'pistol');

  const dispose = () => {
    root.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const m = node as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material.dispose();
      }
    });
  };

  return {
    root,
    bodyPivot,
    leftLegPivot,
    rightLegPivot,
    rightWingPivot,
    leftWingPivot,
    headGroup,
    hatAnchor,
    gunAnchor,
    muzzlePoint,
    hitFlashMeshes,
    setLoadout,
    dispose,
  };
}
