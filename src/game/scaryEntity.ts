import * as THREE from 'three';

export interface ScaryBlackEntityHandle {
  group: THREE.Group;
  position: THREE.Vector3;
  triggerAlert: () => void;
  update: (elapsed: number, playerX: number, playerZ: number, dt: number) => void;
}

/**
 * Builds the creepy Scary Black Entity standing on the Chalohouse left porch.
 * Zero AI combat/damage — atmospheric haunting entity that watches the player.
 */
export function createScaryBlackEntity(
  x: number,
  yBase: number,
  z: number
): ScaryBlackEntityHandle {
  const group = new THREE.Group();
  group.name = 'scary-black-entity';
  group.position.set(x, yBase, z);

  // Abyssal pitch-black body material + eerie glowing pinpoint eyes
  const voidMat = new THREE.MeshStandardMaterial({
    color: 0x050508,
    roughness: 0.92,
    metalness: 0.04,
  });
  const shadowAuraMat = new THREE.MeshBasicMaterial({
    color: 0x020204,
    transparent: true,
    opacity: 0.78,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xff1e38,
    emissiveIntensity: 2.4,
    roughness: 0.1,
  });
  const eyeGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff1e38,
    transparent: true,
    opacity: 0.32,
  });
  const mouthVoidMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
  });

  // 1. Dark shadow puddle beneath feet on porch deck
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.75, 20), shadowAuraMat);
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.y = 0.015;
  group.add(puddle);

  // 2. Spindly elongated legs
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 1.05, 8), voidMat);
  leftLeg.position.set(-0.18, 0.525, 0);
  leftLeg.rotation.z = 0.04;
  leftLeg.castShadow = true;

  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 1.05, 8), voidMat);
  rightLeg.position.set(0.18, 0.525, 0);
  rightLeg.rotation.z = -0.04;
  rightLeg.castShadow = true;
  group.add(leftLeg, rightLeg);

  // 3. Upper body pivot (sways & hunches eerily)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.02, 0);
  group.add(torsoPivot);

  // Tapered gaunt torso + hunched shoulders
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.19, 1.05, 10), voidMat);
  torso.position.y = 0.52;
  torso.scale.set(1.15, 1, 0.72);
  torso.castShadow = true;
  torsoPivot.add(torso);

  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.34), voidMat);
  shoulders.position.set(0, 0.96, 0.02);
  shoulders.castShadow = true;
  torsoPivot.add(shoulders);

  // Jagged shadow coat tendrils around waist
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.52, 5), voidMat);
    spike.position.set(Math.cos(a) * 0.2, 0.05, Math.sin(a) * 0.14);
    spike.rotation.x = Math.PI;
    spike.rotation.z = (Math.random() - 0.5) * 0.22;
    torsoPivot.add(spike);
  }

  // 4. Long spindly arms + 3 sharp claws each
  const buildSpindlyArm = (side: -1 | 1) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.44, 0.95, 0.04);

    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.72, 7), voidMat);
    upperArm.position.y = -0.36;
    upperArm.castShadow = true;

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.034, 0.72, 7), voidMat);
    forearm.position.set(0, -0.96, 0.1);
    forearm.rotation.x = -0.26;
    forearm.castShadow = true;

    armPivot.add(upperArm, forearm);

    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.22, 5), voidMat);
      claw.position.set(c * 0.04, -1.36, 0.2);
      claw.rotation.x = Math.PI + 0.18;
      armPivot.add(claw);
    }

    armPivot.rotation.z = side * 0.08;
    torsoPivot.add(armPivot);
    return armPivot;
  };

  const leftArmPivot = buildSpindlyArm(-1);
  const rightArmPivot = buildSpindlyArm(1);

  // 5. Gaunt Head with creepy cocked tilt + glowing piercing eyes + hollow mouth
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.14, 0.06);
  torsoPivot.add(headPivot);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), voidMat);
  cranium.scale.set(0.92, 1.24, 0.96);
  cranium.position.y = 0.22;
  cranium.castShadow = true;
  headPivot.add(cranium);

  // Elongated hollow void jaw/mouth
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.08), mouthVoidMat);
  mouth.position.set(0, 0.08, 0.2);
  headPivot.add(mouth);

  // Glowing white-crimson eyes + subtle crimson halo
  [-0.085, 0.085].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), eyeMat);
    eye.position.set(ex, 0.25, 0.21);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), eyeGlowMat);
    halo.position.set(ex, 0.25, 0.2);
    headPivot.add(eye, halo);
  });

  let alertTimer = 0;

  return {
    group,
    position: group.position,
    triggerAlert: () => {
      alertTimer = 0.55;
    },
    update: (elapsed: number, playerX: number, playerZ: number, dt: number) => {
      if (alertTimer > 0) {
        alertTimer = Math.max(0, alertTimer - dt);
      }

      // Eerie breathing & hunched sway
      torsoPivot.rotation.x = 0.08 + Math.sin(elapsed * 1.4) * 0.04;
      torsoPivot.rotation.z = Math.sin(elapsed * 0.9) * 0.035;

      // Long arms dangle and twitch slightly
      leftArmPivot.rotation.x = Math.sin(elapsed * 1.7) * 0.08;
      rightArmPivot.rotation.x = Math.cos(elapsed * 1.5) * 0.08;

      // Track player yaw naturally so it watches from the porch
      const dx = playerX - x;
      const dz = playerZ - z;
      const desiredYaw = Math.atan2(dx, dz);
      // Clamp yaw smoothly toward front/side porch view
      const targetHeadYaw = Math.max(-1.25, Math.min(1.25, desiredYaw));
      headPivot.rotation.y += (targetHeadYaw - headPivot.rotation.y) * Math.min(1, dt * 5);

      // Unnatural tilted head + occasional creepy snap twitch
      const twitch = Math.sin(elapsed * 27.3) > 0.975 ? 0.18 : 0;
      headPivot.rotation.z = 0.14 + Math.sin(elapsed * 1.2) * 0.04 + twitch;

      // Flare eyes when alerted/shot
      eyeMat.emissiveIntensity = alertTimer > 0 ? 5.0 : 2.3 + Math.sin(elapsed * 3.5) * 0.35;
      eyeGlowMat.opacity = alertTimer > 0 ? 0.65 : 0.32;
    },
  };
}
