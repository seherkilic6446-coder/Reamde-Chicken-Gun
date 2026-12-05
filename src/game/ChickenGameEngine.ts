import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gameAudio } from './audio';
import { BOT_PLAYER_NAMES } from './catalog';
import { createChickenRig, type ChickenRig } from './chickenMesh';
import { buildGameMap, type BuiltMap } from './maps';
import {
  buildWaveConfig,
  computeGroundHeight,
  computeKillReward,
  getFootById,
  getGunById,
  resolveCircleAabbCollisions,
} from './rules';
import { createContactShadowTexture } from './textures';
import type {
  Aabb2D,
  AppScreen,
  EnemyArchetype,
  FootId,
  GameSettings,
  GunId,
  HatId,
  HudSnapshot,
  MapId,
  MatchMode,
  PlayerLoadout,
  SpawnableBlockKind,
} from './types';

// Pre-allocated scratch math objects (Zero-GC in animation loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _pointerNdc = new THREE.Vector2();

interface Projectile {
  active: boolean;
  fromEnemy: boolean;
  damage: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  explosiveRadius: number;
  life: number;
  mesh: THREE.Mesh;
}

interface BotPlayer {
  name: string;
  archetype: EnemyArchetype;
  rig: ChickenRig;
  hpBarFill: THREE.Mesh;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  fireCooldown: number;
  strafeDir: number;
  strafeTimer: number;
  walkPhase: number;
  hitFlash: number;
}

interface ParticleSlot {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

interface PickupItem {
  kind: 'coin' | 'medkit';
  mesh: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
  respawnTimer: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameOver: (snapshot: HudSnapshot) => void;
  onCoinsEarned: (amount: number) => void;
  onPauseRequested: () => void;
}

export class ChickenGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private anisotropy: number;
  private shadowTex: THREE.CanvasTexture;

  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();

  // State
  private screen: AppScreen = 'title';
  private loadout: PlayerLoadout;
  private settings: GameSettings;
  private selectedMap: MapId = 'chalohouse';

  // Lobby showcase stage
  private lobbyGroup: THREE.Group;
  private lobbyChicken: ChickenRig;
  private lobbyTurntableAngle = 0.25;
  private lobbyPointerX = 0;

  // Gameplay world
  private worldGroup: THREE.Group;
  private activeMap: BuiltMap | null = null;
  private playerRig: ChickenRig;
  private playerX = 0;
  private playerY = 0;
  private playerZ = 14;
  private playerVy = 0;
  private playerYaw = Math.PI;
  private playerPitch = -0.12;
  private playerGrounded = true;
  private playerWalkPhase = 0;
  private playerSquash = 1;
  private playerRecoil = 0;
  private playerHp = 100;
  private playerMaxHp = 100;

  private ammo = 12;
  private maxAmmo = 12;
  private fireCooldown = 0;
  private reloading = false;
  private reloadTimer = 0;
  private reloadDuration = 1.1;

  private projectiles: Projectile[] = [];
  private pickups: PickupItem[] = [];
  private spawnedBlocks: THREE.Object3D[] = [];
  private spawnedPlatforms: Aabb2D[] = [];
  private draggableProps: {
    kind: SpawnableBlockKind;
    group: THREE.Group;
    collider: Aabb2D | null;
    spark?: THREE.Mesh;
    x: number;
    y: number;
    z: number;
    yaw: number;
  }[] = [];
  private draggingProp: {
    kind: SpawnableBlockKind;
    group: THREE.Group;
    collider: Aabb2D | null;
    spark?: THREE.Mesh;
    x: number;
    y: number;
    z: number;
    yaw: number;
  } | null = null;
  private activeBombs: {
    group: THREE.Group;
    spark: THREE.Mesh;
    x: number;
    z: number;
    fuse: number;
  }[] = [];

  private score = 0;
  private coinsEarned = 0;
  private matchMode: MatchMode = 'solo';
  private wave = 1;
  private kills = 0;
  private botEntities: BotPlayer[] = [];
  private pendingSpawns: EnemyArchetype[] = [];
  private maxConcurrentBots = 4;
  private waveSpeedMul = 1;
  private waveHpMul = 1;
  private spawnTimer = 0;
  private waveBreakTimer = 0;
  private botNameCursor = 0;
  private killFeedText = '';
  private killFeedTimer = 0;
  private damageFlash = 0;
  private trauma = 0;
  private hudEmitTimer = 0;
  private entitySpotted = false;
  private matchElapsed = 0;
  private cameraCloseMode = false;

  // Pooled particles
  private particleCount = 120;
  private particles: ParticleSlot[] = [];
  private particleMesh: THREE.InstancedMesh;

  // Input
  private raycaster = new THREE.Raycaster();
  private keysHeld = new Set<string>();
  private mouseFireHeld = false;
  private virtualFireHeld = false;
  private fireBuffered = 0;
  private jumpBuffered = 0;
  private pointerLocked = false;
  private dragLooking = false;

  // Lights
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  constructor(
    container: HTMLElement,
    initialLoadout: PlayerLoadout,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.loadout = { ...initialLoadout };
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;

    // Detect software WebGL cleanly via renderer string
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1f6f32);
    this.scene.fog = new THREE.FogExp2(0x1f6f32, 0.018);

    // Mandatory studio environment map for PBR
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = (container.clientWidth || 1280) / (container.clientHeight || 720);
    this.camera = new THREE.PerspectiveCamera(58, aspect, 0.15, 220);
    this.camera.position.set(0, 1.55, 4.7);
    this.camera.lookAt(0, 0.85, 0);

    // 3-Point Warm/Cool Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x2f5e2e, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff4dc, 1.55);
    this.keyLight.position.set(22, 34, 18);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 90;
    const d = 32;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.6);
    this.rimLight.position.set(-16, 12, -20);
    this.scene.add(this.rimLight);

    this.shadowTex = createContactShadowTexture();

    // Lobby Showcase Group (Green Background + Pedestal + Chicken Hero)
    this.lobbyGroup = new THREE.Group();
    const pedestalMat = new THREE.MeshStandardMaterial({ color: 0x3fa34d, roughness: 0.78 });
    const pedestalRimMat = new THREE.MeshStandardMaterial({ color: 0x1e5628, roughness: 0.6 });
    const pedestalTop = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.35, 32), pedestalMat);
    pedestalTop.position.y = -0.175;
    pedestalTop.receiveShadow = true;
    const pedestalBase = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.85, 0.45, 32), pedestalRimMat);
    pedestalBase.position.y = -0.55;
    const lobbyFloor = new THREE.Mesh(
      new THREE.CircleGeometry(28, 32),
      new THREE.MeshStandardMaterial({ color: 0x267a38, roughness: 0.92 })
    );
    lobbyFloor.rotation.x = -Math.PI / 2;
    lobbyFloor.position.y = -0.78;
    lobbyFloor.receiveShadow = true;
    this.lobbyGroup.add(pedestalTop, pedestalBase, lobbyFloor);

    this.lobbyChicken = createChickenRig({
      hat: this.loadout.hat,
      foot: this.loadout.foot,
      gun: this.loadout.gun,
      shadowTexture: this.shadowTex,
    });
    this.lobbyGroup.add(this.lobbyChicken.root);
    this.scene.add(this.lobbyGroup);

    // Gameplay World Group
    this.worldGroup = new THREE.Group();
    this.worldGroup.visible = false;
    this.scene.add(this.worldGroup);

    this.playerRig = createChickenRig({
      hat: this.loadout.hat,
      foot: this.loadout.foot,
      gun: this.loadout.gun,
      shadowTexture: this.shadowTex,
    });
    this.worldGroup.add(this.playerRig.root);

    // Pooled InstancedMesh Particles
    const pGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const pMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, this.particleCount);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < this.particleCount; i++) {
      this.particles.push({
        active: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        size: 1,
        color: 0xffffff,
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0xffffff));
    }
    this.worldGroup.add(this.particleMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.frameId = requestAnimationFrame(this.tick);
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.addEventListener('mousedown', this.onCanvasMouseDown);
    window.addEventListener('mouseup', this.onWindowMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
  }

  private unbindEvents() {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('mousedown', this.onCanvasMouseDown);
    window.removeEventListener('mouseup', this.onWindowMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
  }

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onWindowBlur = () => {
    this.keysHeld.clear();
    this.mouseFireHeld = false;
    this.virtualFireHeld = false;
    this.dragLooking = false;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.onWindowBlur();
    }
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.screen !== 'playing') return;
    const code = e.code;
    this.keysHeld.add(code);

    if (code === 'Space') {
      e.preventDefault();
      this.jumpBuffered = 0.14;
    } else if (code === 'KeyF') {
      this.fireBuffered = 0.14;
    } else if (code === 'KeyR') {
      this.triggerReload();
    } else if (code === 'Escape' || code === 'KeyP') {
      this.callbacks.onPauseRequested();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private onCanvasMouseDown = (e: MouseEvent) => {
    if (this.screen !== 'playing') return;
    if (e.button === 0) {
      // If currently dragging a block, clicking again stops dragging and drops it cleanly
      if (this.draggingProp) {
        this.stopDraggingProp();
        return;
      }

      // Check if click hits a spawned block to start dragging
      if (this.draggableProps.length > 0) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        if (this.pointerLocked) {
          _pointerNdc.set(0, 0);
        } else if (rect.width > 0 && rect.height > 0) {
          _pointerNdc.set(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            -((e.clientY - rect.top) / rect.height) * 2 + 1
          );
        }
        this.raycaster.setFromCamera(_pointerNdc, this.camera);
        const roots = this.draggableProps.map((d) => d.group);
        const hits = this.raycaster.intersectObjects(roots, true);
        if (hits.length > 0 && hits[0].distance <= 28) {
          let obj: THREE.Object3D | null = hits[0].object;
          while (obj && !roots.includes(obj as THREE.Group)) {
            obj = obj.parent;
          }
          const matched = this.draggableProps.find((d) => d.group === obj);
          if (matched) {
            this.startDraggingProp(matched);
            return;
          }
        }
      }

      this.mouseFireHeld = true;
      this.fireBuffered = 0.14;
      this.dragLooking = true;
      if (!this.pointerLocked && this.renderer.domElement.requestPointerLock) {
        try {
          const maybePromise = this.renderer.domElement.requestPointerLock() as unknown as Promise<void>;
          maybePromise?.catch?.(() => {});
        } catch {
          // Headless browsers may reject PointerLock; drag/keyboard fallback works seamlessly
        }
      }
    }
  };

  private onWindowMouseUp = () => {
    this.mouseFireHeld = false;
    this.dragLooking = false;
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.screen === 'title' || this.screen === 'store') {
      const rect = this.renderer.domElement.getBoundingClientRect();
      if (rect.width > 0) {
        this.lobbyPointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      }
      return;
    }
    if (this.screen !== 'playing') return;
    if (this.pointerLocked || this.dragLooking) {
      const sens = 0.0012 + (this.settings.sensitivity / 100) * 0.0028;
      this.playerYaw -= e.movementX * sens;
      this.playerPitch = THREE.MathUtils.clamp(
        this.playerPitch - e.movementY * sens,
        -0.55,
        0.38
      );
    }
  };

  public setVirtualFire(firing: boolean) {
    this.virtualFireHeld = firing;
  }

  public triggerVirtualJump() {
    if (this.screen === 'playing') {
      this.jumpBuffered = 0.14;
    }
  }

  public toggleCameraView() {
    this.cameraCloseMode = !this.cameraCloseMode;
    this.emitHud();
  }

  public spawnBlock(kind: SpawnableBlockKind) {
    if (this.screen !== 'playing' || !this.activeMap) return;

    const bound = Math.max(4, this.activeMap.arenaBound - 2);
    const sx = THREE.MathUtils.clamp(
      this.playerX + Math.sin(this.playerYaw) * 3.1,
      -bound,
      bound
    );
    const sz = THREE.MathUtils.clamp(
      this.playerZ + Math.cos(this.playerYaw) * 3.1,
      -bound,
      bound
    );

    if (kind === 'flat-horizontal') {
      const grp = new THREE.Group();
      const slabMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.55, metalness: 0.15 });
      const rimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.45 });
      const slab = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.34, 3.8), slabMat);
      slab.position.set(0, 0.17, 0);
      slab.castShadow = true;
      slab.receiveShadow = true;
      const rim = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.14, 3.96), rimMat);
      rim.position.set(0, 0.08, 0);
      grp.add(slab, rim);
      grp.position.set(sx, 0, sz);
      this.worldGroup.add(grp);
      this.spawnedBlocks.push(grp);

      const plat: Aabb2D = {
        minX: sx - 1.9,
        maxX: sx + 1.9,
        minZ: sz - 1.9,
        maxZ: sz + 1.9,
        maxY: 0.34,
      };
      this.spawnedPlatforms.push(plat);
      this.activeMap.colliders.push(plat);
      this.draggableProps.push({
        kind: 'flat-horizontal',
        group: grp,
        collider: plat,
        x: sx,
        y: 0,
        z: sz,
        yaw: 0,
      });
      this.spawnParticles(sx, 0.35, sz, 6, 0x38bdf8, 2.5);
      this.killFeedText = 'Spawned 1. Flat Block Horizontal · Click to Drag';
    } else if (kind === 'flat-vertical') {
      const baseY = computeGroundHeight(sx, sz, 5, this.spawnedPlatforms);
      const grp = new THREE.Group();
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.52, metalness: 0.18 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
      const panel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.7, 0.38), wallMat);
      panel.position.set(0, 1.35, 0);
      panel.castShadow = true;
      panel.receiveShadow = true;
      const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.24, 0.5), trimMat);
      baseTrim.position.set(0, 0.12, 0);
      grp.add(panel, baseTrim);
      grp.position.set(sx, baseY, sz);
      grp.rotation.y = this.playerYaw;
      this.worldGroup.add(grp);
      this.spawnedBlocks.push(grp);

      const c = Math.abs(Math.cos(this.playerYaw));
      const s = Math.abs(Math.sin(this.playerYaw));
      const halfW = c * 1.6 + s * 0.22;
      const halfD = s * 1.6 + c * 0.22;
      const col: Aabb2D = {
        minX: sx - halfW,
        maxX: sx + halfW,
        minZ: sz - halfD,
        maxZ: sz + halfD,
        maxY: baseY + 2.7,
      };
      this.activeMap.colliders.push(col);
      this.draggableProps.push({
        kind: 'flat-vertical',
        group: grp,
        collider: col,
        x: sx,
        y: baseY,
        z: sz,
        yaw: this.playerYaw,
      });
      this.spawnParticles(sx, baseY + 1.3, sz, 8, 0xfacc15, 2.8);
      this.killFeedText = 'Spawned 2. Flat Block Verticaly · Click to Drag';
    } else {
      const baseY = computeGroundHeight(sx, sz, 5, this.spawnedPlatforms);
      const grp = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.72 });
      const capMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.8 });
      const fuseMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 });
      const sparkMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xff3b00,
        emissiveIntensity: 2.4,
        roughness: 0.2,
      });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), bodyMat);
      body.position.y = 0.46;
      body.castShadow = true;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.16, 10), capMat);
      collar.position.y = 0.92;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 6), fuseMat);
      stem.position.set(0.05, 1.08, 0);
      stem.rotation.z = -0.35;
      const spark = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), sparkMat);
      spark.position.set(0.11, 1.2, 0);

      grp.add(body, collar, stem, spark);
      grp.position.set(sx, baseY, sz);
      this.worldGroup.add(grp);
      this.activeBombs.push({ group: grp, spark, x: sx, z: sz, fuse: 2.5 });
      this.draggableProps.push({
        kind: 'bomb',
        group: grp,
        collider: null,
        spark,
        x: sx,
        y: baseY,
        z: sz,
        yaw: 0,
      });
      this.spawnParticles(sx, baseY + 0.6, sz, 5, 0xf97316, 2.2);
      this.killFeedText = 'Placed 3. Bomb — Click to Drag!';
    }

    gameAudio.playClick();
    this.killFeedTimer = 2.0;
    this.emitHud();
  }

  public triggerReload() {
    if (this.screen !== 'playing' || this.reloading || this.ammo >= this.maxAmmo) return;
    this.reloading = true;
    this.reloadTimer = 0;
    this.reloadDuration = getGunById(this.loadout.gun).reloadTime;
    gameAudio.playReload();
    this.emitHud();
  }

  public updateLoadout(next: PlayerLoadout) {
    const gunChanged = next.gun !== this.loadout.gun;
    this.loadout = { ...next };
    this.lobbyChicken.setLoadout(next.hat, next.foot, next.gun);
    this.playerRig.setLoadout(next.hat, next.foot, next.gun);
    if (gunChanged) {
      const gun = getGunById(next.gun);
      this.maxAmmo = gun.magSize;
      this.ammo = gun.magSize;
      this.reloading = false;
      this.emitHud();
    }
  }

  public updateSettings(next: GameSettings) {
    this.settings = { ...next };
    gameAudio.enabled = next.soundEnabled;
    gameAudio.volume = next.volume / 100;
  }

  public setScreen(screen: AppScreen) {
    this.screen = screen;
    if (screen !== 'playing' && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    if (screen !== 'playing') {
      this.keysHeld.clear();
      this.mouseFireHeld = false;
      this.virtualFireHeld = false;
    }

    const inLobby =
      screen === 'boot' ||
      screen === 'title' ||
      screen === 'store' ||
      screen === 'android-settings' ||
      screen === 'server-connecting' ||
      screen === 'server-browser' ||
      screen === 'server-error';
    this.lobbyGroup.visible = inLobby;
    this.worldGroup.visible = !inLobby;

    if (inLobby) {
      // Green ChaloApps signature background
      this.scene.background = new THREE.Color(0x1f6f32);
      this.scene.fog = new THREE.FogExp2(0x1f6f32, 0.018);
    } else if (this.activeMap) {
      this.scene.background = new THREE.Color(this.activeMap.skyColor);
      this.scene.fog = new THREE.FogExp2(this.activeMap.skyColor, this.activeMap.fogDensity);
    }
  }

  public startOfflineMatch(mapId: MapId) {
    this.startMatch(mapId, 'solo');
  }

  public startMatch(mapId: MapId, mode: MatchMode = 'solo') {
    this.selectedMap = mapId;
    this.matchMode = mode;
    this.clearMatchEntities();

    if (this.activeMap) {
      this.worldGroup.remove(this.activeMap.group);
      this.activeMap.dispose();
    }

    this.activeMap = buildGameMap(mapId, this.anisotropy);
    this.worldGroup.add(this.activeMap.group);

    this.scene.background = new THREE.Color(this.activeMap.skyColor);
    this.scene.fog = new THREE.FogExp2(this.activeMap.skyColor, this.activeMap.fogDensity);

    // Spawn player on open path facing landmark
    this.playerX = this.activeMap.playerSpawn.x;
    this.playerY = 0;
    this.playerZ = this.activeMap.playerSpawn.z;
    this.playerYaw = this.activeMap.playerSpawn.yaw;
    this.playerPitch = -0.08;
    this.playerVy = 0;
    this.playerGrounded = true;
    this.playerHp = 100;
    this.playerMaxHp = 100;
    this.playerRig.setLoadout(this.loadout.hat, this.loadout.foot, this.loadout.gun);
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;

    const gun = getGunById(this.loadout.gun);
    this.maxAmmo = gun.magSize;
    this.ammo = gun.magSize;
    this.reloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0;

    this.score = 0;
    this.coinsEarned = 0;
    this.wave = 1;
    this.kills = 0;
    this.entitySpotted = false;
    this.matchElapsed = 0;
    this.damageFlash = 0;

    if (mode === 'bots') {
      this.beginWave(1);
      this.killFeedText = `${mapId === 'chalohouse' ? '1. Chalohouse' : '2. Base01 City'} · Bot Players Wave 1`;
    } else {
      this.pendingSpawns = [];
      this.killFeedText = `${mapId === 'chalohouse' ? '1. Chalohouse' : '2. Base01 City'} · Offline Solo`;
    }
    this.killFeedTimer = 3.0;

    // Spawn pickups
    this.activeMap.pickupSpots.forEach((spot, i) => {
      const kind = i % 2 === 0 ? 'coin' : 'medkit';
      const mesh = this.createPickupMesh(kind);
      mesh.position.set(spot.x, 0.78, spot.z);
      this.worldGroup.add(mesh);
      this.pickups.push({
        kind,
        mesh,
        x: spot.x,
        z: spot.z,
        collected: false,
        respawnTimer: 0,
      });
    });

    this.setScreen('playing');

    // Snap camera immediately behind player so first frame looks crisp
    const camDist = 4.6;
    this.camera.position.set(
      this.playerX - Math.sin(this.playerYaw) * camDist,
      2.6,
      this.playerZ - Math.cos(this.playerYaw) * camDist
    );
    this.camera.lookAt(
      this.playerX + Math.sin(this.playerYaw) * 8,
      1.3,
      this.playerZ + Math.cos(this.playerYaw) * 8
    );

    this.emitHud();
  }

  private beginWave(waveNum: number) {
    this.wave = waveNum;
    const cfg = buildWaveConfig(waveNum);
    this.pendingSpawns = [...cfg.archetypes];
    this.maxConcurrentBots = cfg.maxConcurrent;
    this.waveSpeedMul = cfg.speedMultiplier;
    this.waveHpMul = cfg.hpMultiplier;
    this.spawnTimer = 0.25;
    this.waveBreakTimer = 0;
  }

  private spawnBotPlayer(archetype: EnemyArchetype) {
    if (!this.activeMap) return;
    const spawns = this.activeMap.enemySpawns;
    // Pick a spawn point farthest from player among candidates
    let bestSpot = spawns[0] ?? { x: 10, z: -10 };
    let bestDistSq = -1;
    for (let i = 0; i < spawns.length; i++) {
      const s = spawns[(i + this.botNameCursor) % spawns.length];
      const dSq = (s.x - this.playerX) ** 2 + (s.z - this.playerZ) ** 2;
      if (dSq > bestDistSq && dSq > 49) {
        bestDistSq = dSq;
        bestSpot = s;
      }
    }

    const hat: HatId =
      archetype === 'heavy' ? 'viking' : archetype === 'sniper' ? 'tactical' : 'cap';
    const foot: FootId =
      archetype === 'heavy' ? 'gold' : archetype === 'sniper' ? 'boots' : 'sneakers';
    const gun: GunId =
      archetype === 'heavy' ? 'ak47' : archetype === 'sniper' ? 'laser' : 'pistol';

    const rig = createChickenRig({
      hat,
      foot,
      gun,
      shadowTexture: this.shadowTex,
    });
    const scale = archetype === 'heavy' ? 1.18 : 1.0;
    rig.root.scale.setScalar(scale);

    // Compact overhead HP bar above Bot Player
    const hpBg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
    );
    hpBg.position.set(0, 2.25, 0);
    const hpFill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.08),
      new THREE.MeshBasicMaterial({
        color: archetype === 'heavy' ? 0xf97316 : 0xef4444,
        side: THREE.DoubleSide,
      })
    );
    hpFill.position.set(0, 2.25, 0.01);
    rig.root.add(hpBg, hpFill);

    const sx = bestSpot.x + (Math.random() - 0.5) * 2.4;
    const sz = bestSpot.z + (Math.random() - 0.5) * 2.4;
    rig.root.position.set(sx, 0, sz);
    this.worldGroup.add(rig.root);

    const baseHp = archetype === 'heavy' ? 120 : archetype === 'sniper' ? 65 : 75;
    const maxHp = Math.round(baseHp * this.waveHpMul);
    const baseSpeed = archetype === 'rusher' ? 5.2 : archetype === 'sniper' ? 3.8 : 3.4;

    const name = BOT_PLAYER_NAMES[this.botNameCursor % BOT_PLAYER_NAMES.length];
    this.botNameCursor++;

    this.botEntities.push({
      name,
      archetype,
      rig,
      hpBarFill: hpFill,
      x: sx,
      z: sz,
      yaw: Math.atan2(this.playerX - sx, this.playerZ - sz),
      hp: maxHp,
      maxHp,
      speed: baseSpeed * this.waveSpeedMul,
      fireCooldown: 1.0 + Math.random() * 1.2,
      strafeDir: Math.random() > 0.5 ? 1 : -1,
      strafeTimer: 1.5 + Math.random() * 1.5,
      walkPhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
    });
  }

  private createPickupMesh(kind: 'coin' | 'medkit'): THREE.Group {
    const g = new THREE.Group();
    if (kind === 'coin') {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 0.14, 16),
        new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xca8a04,
          emissiveIntensity: 0.35,
          metalness: 0.85,
          roughness: 0.2,
        })
      );
      disc.rotation.x = Math.PI / 2;
      g.add(disc);
    } else {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.5, 0.65),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
      );
      const cross1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.14, 0.68),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
      );
      const cross2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.42, 0.68),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
      );
      g.add(box, cross1, cross2);
    }
    return g;
  }

  private clearMatchEntities() {
    this.projectiles.forEach((p) => {
      this.worldGroup.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
    });
    this.projectiles = [];

    this.pickups.forEach((pk) => {
      this.worldGroup.remove(pk.mesh);
      pk.mesh.traverse((n) => {
        if ((n as THREE.Mesh).isMesh) {
          (n as THREE.Mesh).geometry.dispose();
          ((n as THREE.Mesh).material as THREE.Material).dispose();
        }
      });
    });
    this.pickups = [];

    this.spawnedBlocks.forEach((obj) => {
      this.worldGroup.remove(obj);
      obj.traverse((n) => {
        if ((n as THREE.Mesh).isMesh) {
          (n as THREE.Mesh).geometry.dispose();
          ((n as THREE.Mesh).material as THREE.Material).dispose();
        }
      });
    });
    this.spawnedBlocks = [];
    this.spawnedPlatforms = [];
    this.draggableProps = [];
    this.draggingProp = null;

    this.activeBombs.forEach((b) => {
      this.worldGroup.remove(b.group);
      b.group.traverse((n) => {
        if ((n as THREE.Mesh).isMesh) {
          (n as THREE.Mesh).geometry.dispose();
          ((n as THREE.Mesh).material as THREE.Material).dispose();
        }
      });
    });
    this.activeBombs = [];

    this.botEntities.forEach((bot) => {
      this.worldGroup.remove(bot.rig.root);
      bot.rig.dispose();
    });
    this.botEntities = [];
    this.pendingSpawns = [];
    this.waveBreakTimer = 0;
  }

  private spawnParticles(x: number, y: number, z: number, count: number, color: number, speed = 5) {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.pos.set(x, y, z);
        p.vel.set(
          (Math.random() - 0.5) * speed * 2,
          Math.random() * speed * 1.4 + 1.2,
          (Math.random() - 0.5) * speed * 2
        );
        p.maxLife = 0.35 + Math.random() * 0.35;
        p.life = p.maxLife;
        p.size = 0.6 + Math.random() * 0.9;
        p.color = color;
        spawned++;
      }
    }
  }

  private firePlayerWeapon() {
    if (this.reloading || this.fireCooldown > 0) return;
    if (this.ammo <= 0) {
      this.triggerReload();
      return;
    }

    const gun = getGunById(this.loadout.gun);
    this.ammo--;
    this.fireCooldown = 1 / gun.fireRate;
    this.playerRecoil = 0.35;
    this.trauma = Math.min(0.45, this.trauma + (gun.id === 'bazooka' ? 0.25 : 0.08));
    gameAudio.playGunshot(gun.id);

    this.playerRig.muzzlePoint.getWorldPosition(_v1);
    const dirX = Math.sin(this.playerYaw) * Math.cos(this.playerPitch);
    const dirY = Math.sin(this.playerPitch);
    const dirZ = Math.cos(this.playerYaw) * Math.cos(this.playerPitch);

    this.spawnParticles(_v1.x, _v1.y, _v1.z, 4, gun.id === 'laser' ? 0x38bdf8 : 0xfde047, 3.2);

    for (let i = 0; i < gun.pellets; i++) {
      const sx = (Math.random() - 0.5) * gun.spread * 2;
      const sy = (Math.random() - 0.5) * gun.spread * 2;
      const sz = (Math.random() - 0.5) * gun.spread * 2;
      _v2.set(dirX + sx, dirY + sy, dirZ + sz).normalize();

      const projMesh = new THREE.Mesh(
        new THREE.SphereGeometry(gun.id === 'bazooka' ? 0.22 : 0.1, 8, 8),
        new THREE.MeshBasicMaterial({
          color: gun.id === 'laser' ? 0x38bdf8 : gun.id === 'bazooka' ? 0xf97316 : 0xfef08a,
        })
      );
      projMesh.position.copy(_v1);
      this.worldGroup.add(projMesh);

      this.projectiles.push({
        active: true,
        fromEnemy: false,
        damage: gun.damage,
        pos: _v1.clone(),
        vel: _v2.clone().multiplyScalar(gun.projectileSpeed),
        explosiveRadius: gun.explosiveRadius ?? 0,
        life: 1.6,
        mesh: projMesh,
      });
    }

    if (this.ammo === 0) {
      this.triggerReload();
    }
    this.emitHud();
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (
      this.screen === 'boot' ||
      this.screen === 'title' ||
      this.screen === 'store' ||
      this.screen === 'android-settings' ||
      this.screen === 'server-connecting' ||
      this.screen === 'server-browser' ||
      this.screen === 'server-error'
    ) {
      this.updateLobby(dt, now * 0.001);
    } else if (this.screen === 'playing') {
      this.updateGameplay(dt, now * 0.001);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    if (this.disposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (sync && state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateLobby(dt: number, elapsed: number) {
    const isStore = this.screen === 'store';
    // Gently turn chicken with cursor parallax or turntable
    const targetRot = isStore
      ? elapsed * 0.65 + this.lobbyPointerX * 0.45
      : 0.28 + Math.sin(elapsed * 0.8) * 0.25 + this.lobbyPointerX * 0.35;
    this.lobbyTurntableAngle = THREE.MathUtils.damp(this.lobbyTurntableAngle, targetRot, 5, dt);
    this.lobbyChicken.root.rotation.y = this.lobbyTurntableAngle;

    // Idle breathing & wing bounce
    this.lobbyChicken.bodyPivot.position.y = Math.sin(elapsed * 2.6) * 0.035;
    this.lobbyChicken.leftWingPivot.rotation.z = 0.08 + Math.sin(elapsed * 2.6) * 0.06;
    this.lobbyChicken.rightWingPivot.rotation.x = -0.15 + Math.cos(elapsed * 2.0) * 0.05;

    // Smooth camera transition between Main Menu and Store closeup (shift camera +X so chicken renders clearly on the left)
    const targetCamX = isStore ? 1.35 : 0;
    const targetCamY = isStore ? 1.24 : 1.55;
    const targetCamZ = isStore ? 3.55 : 4.7;
    const targetLookX = isStore ? 1.0 : 0;
    const targetLookY = isStore ? 0.92 : 0.85;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 6, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 6, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 6, dt);
    this.camera.lookAt(targetLookX, targetLookY, 0);
  }

  private updateGameplay(dt: number, elapsed: number) {
    if (!this.activeMap) return;

    // Real-time visual timers
    this.matchElapsed += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.8);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.6);
    if (this.killFeedTimer > 0) {
      this.killFeedTimer -= dt;
      if (this.killFeedTimer <= 0) this.killFeedText = '';
    }

    // Keyboard turn support (Q/E or Left/Right Arrows) so keyboard-only works smoothly
    if (this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyQ')) {
      this.playerYaw += dt * 2.3;
    }
    if (this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyE')) {
      this.playerYaw -= dt * 2.3;
    }

    // Player movement
    let moveFwd = 0;
    let moveRight = 0;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) moveFwd += 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) moveFwd -= 1;
    if (this.keysHeld.has('KeyD')) moveRight += 1;
    if (this.keysHeld.has('KeyA')) moveRight -= 1;

    const foot = getFootById(this.loadout.foot);
    const sprintMul = this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight') ? 1.32 : 1.0;
    const baseSpeed = 8.4 * (1 + foot.speedBonus) * sprintMul;

    const sinY = Math.sin(this.playerYaw);
    const cosY = Math.cos(this.playerYaw);
    // Forward is (sinY, cosY), Right relative to facing is (-cosY, sinY)
    let wishX = sinY * moveFwd - cosY * moveRight;
    let wishZ = cosY * moveFwd + sinY * moveRight;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 1e-4) {
      wishX /= wishLen;
      wishZ /= wishLen;
      this.playerX += wishX * baseSpeed * dt;
      this.playerZ += wishZ * baseSpeed * dt;
      this.playerWalkPhase += baseSpeed * dt * 2.2;
    }

    // Jump & Gravity
    if (this.jumpBuffered > 0) {
      this.jumpBuffered -= dt;
      if (this.playerGrounded) {
        this.playerVy = 8.6;
        this.playerGrounded = false;
        this.jumpBuffered = 0;
        this.playerSquash = 1.22;
        gameAudio.playJump();
      }
    }
    this.playerVy -= 22.0 * dt;
    this.playerY += this.playerVy * dt;
    const floorY = computeGroundHeight(
      this.playerX,
      this.playerZ,
      this.playerY,
      this.spawnedPlatforms
    );
    if (this.playerY <= floorY) {
      if (!this.playerGrounded) {
        this.playerSquash = 0.78;
      }
      this.playerY = floorY;
      this.playerVy = 0;
      this.playerGrounded = true;
    }
    this.playerSquash = THREE.MathUtils.damp(this.playerSquash, 1.0, 12, dt);

    // Resolve collisions
    const resolved = resolveCircleAabbCollisions(
      this.playerX,
      this.playerZ,
      0.65,
      this.activeMap.arenaBound,
      this.activeMap.colliders,
      this.playerY
    );
    this.playerX = resolved.x;
    this.playerZ = resolved.z;

    // Animate player chicken rig
    this.playerRig.root.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.root.rotation.y = this.playerYaw;
    const squashXZ = 1 / Math.sqrt(this.playerSquash);
    this.playerRig.bodyPivot.scale.set(squashXZ, this.playerSquash, squashXZ);
    this.playerRig.leftLegPivot.rotation.x = wishLen > 0 ? Math.sin(this.playerWalkPhase) * 0.65 : 0;
    this.playerRig.rightLegPivot.rotation.x = wishLen > 0 ? -Math.sin(this.playerWalkPhase) * 0.65 : 0;
    this.playerRecoil = THREE.MathUtils.damp(this.playerRecoil, 0, 16, dt);
    this.playerRig.rightWingPivot.rotation.x = -this.playerRecoil + this.playerPitch * 0.5;

    // Weapon cooldown & reload
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.fireBuffered > 0) this.fireBuffered -= dt;
    if (this.reloading) {
      this.reloadTimer += dt;
      if (this.reloadTimer >= this.reloadDuration) {
        this.reloading = false;
        this.ammo = this.maxAmmo;
        this.emitHud();
      }
    }
    if (
      this.mouseFireHeld ||
      this.virtualFireHeld ||
      this.keysHeld.has('KeyF') ||
      this.fireBuffered > 0
    ) {
      this.fireBuffered = 0;
      this.firePlayerWeapon();
    }

    // Update projectiles against bots, player, map geometry, and bombs
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      let hit = p.life <= 0 || p.pos.y <= 0.05;
      let hitEntity = false;
      let hitBombIdx = -1;
      let hitBotIdx = -1;
      let hitPlayer = false;

      if (p.fromEnemy) {
        if (
          !hit &&
          Math.hypot(p.pos.x - this.playerX, p.pos.z - this.playerZ) < 0.85 &&
          p.pos.y >= this.playerY &&
          p.pos.y <= this.playerY + 2.0
        ) {
          hit = true;
          hitPlayer = true;
        }
      } else {
        for (let bIdx = 0; bIdx < this.activeBombs.length; bIdx++) {
          const b = this.activeBombs[bIdx];
          if (Math.hypot(p.pos.x - b.x, p.pos.z - b.z) < 0.78 && p.pos.y <= 1.25) {
            hit = true;
            hitBombIdx = bIdx;
            break;
          }
        }

        if (!hit) {
          for (let eIdx = 0; eIdx < this.botEntities.length; eIdx++) {
            const bot = this.botEntities[eIdx];
            if (
              Math.hypot(p.pos.x - bot.x, p.pos.z - bot.z) < 0.9 &&
              p.pos.y >= 0.0 &&
              p.pos.y <= 2.2
            ) {
              hit = true;
              hitBotIdx = eIdx;
              break;
            }
          }
        }
      }

      const entity = this.activeMap.scaryEntity;
      if (
        !hit &&
        !p.fromEnemy &&
        entity &&
        Math.abs(p.pos.x - entity.position.x) < 0.72 &&
        Math.abs(p.pos.z - entity.position.z) < 0.72 &&
        p.pos.y <= 3.35
      ) {
        hit = true;
        hitEntity = true;
      }

      if (!hit) {
        for (let c = 0; c < this.activeMap.colliders.length; c++) {
          const b = this.activeMap.colliders[c];
          if (
            p.pos.x >= b.minX &&
            p.pos.x <= b.maxX &&
            p.pos.z >= b.minZ &&
            p.pos.z <= b.maxZ &&
            p.pos.y <= b.maxY
          ) {
            hit = true;
            break;
          }
        }
      }

      if (hit) {
        if (hitPlayer) {
          this.applyPlayerDamage(p.damage);
        } else if (hitBombIdx >= 0) {
          this.detonateBombAt(hitBombIdx);
        } else if (hitBotIdx >= 0) {
          this.damageBotAt(hitBotIdx, p.damage);
          if (p.explosiveRadius > 0) {
            this.applySplashDamageToBots(p.pos.x, p.pos.z, p.explosiveRadius, p.damage * 0.65);
          }
        } else if (hitEntity && entity) {
          entity.triggerAlert();
          gameAudio.playEntityScare();
          this.spawnParticles(p.pos.x, p.pos.y, p.pos.z, 10, 0x111827, 4.5);
          this.spawnParticles(p.pos.x, p.pos.y, p.pos.z, 5, 0xdc2626, 3.2);
          this.killFeedText = 'The Scary Black Entity stares back...';
          this.killFeedTimer = 2.2;
        } else if (p.explosiveRadius > 0) {
          gameAudio.playExplosion();
          this.trauma = Math.min(0.85, this.trauma + 0.35);
          this.spawnParticles(p.pos.x, p.pos.y, p.pos.z, 22, 0xf97316, 8);
          if (!p.fromEnemy) {
            this.applySplashDamageToBots(p.pos.x, p.pos.z, p.explosiveRadius, p.damage * 0.75);
          }
        } else {
          this.spawnParticles(p.pos.x, Math.max(0.1, p.pos.y), p.pos.z, 4, 0xfef08a, 3);
        }

        this.worldGroup.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }

    // Update Bot Players (only active in 'bots' mode when Wi-Fi is connected)
    if (this.matchMode === 'bots') {
      this.updateBotPlayers(dt);
    }

    // Update currently dragged block position in front of the player
    if (this.draggingProp) {
      const bound = Math.max(4, this.activeMap.arenaBound - 2);
      const dx = THREE.MathUtils.clamp(
        this.playerX + Math.sin(this.playerYaw) * 3.2,
        -bound,
        bound
      );
      const dz = THREE.MathUtils.clamp(
        this.playerZ + Math.cos(this.playerYaw) * 3.2,
        -bound,
        bound
      );
      const dy = Math.max(0.24, this.playerY + 0.35 + Math.max(-0.15, this.playerPitch) * 2.2);
      this.draggingProp.x = dx;
      this.draggingProp.y = dy;
      this.draggingProp.z = dz;
      this.draggingProp.yaw = this.playerYaw;
      this.draggingProp.group.position.set(dx, dy, dz);
      if (this.draggingProp.kind === 'flat-vertical') {
        this.draggingProp.group.rotation.y = this.playerYaw;
      }
      const bombMatch = this.activeBombs.find((ab) => ab.group === this.draggingProp?.group);
      if (bombMatch) {
        bombMatch.x = dx;
        bombMatch.z = dz;
      }
    }

    // Update active spawned Bombs (pause fuse while being dragged!)
    for (let i = this.activeBombs.length - 1; i >= 0; i--) {
      const b = this.activeBombs[i];
      if (this.draggingProp && this.draggingProp.group === b.group) continue;
      b.fuse -= dt;
      const pulse = 0.8 + Math.abs(Math.sin(elapsed * (b.fuse < 1.0 ? 22 : 9))) * 0.85;
      b.spark.scale.setScalar(pulse);
      if (b.fuse <= 0) {
        this.detonateBombAt(i);
      }
    }

    // Animate Scary Black Entity inside the middle of the Chalohouse
    if (this.activeMap.scaryEntity) {
      this.activeMap.scaryEntity.update(elapsed, this.playerX, this.playerZ, dt);
      const ex = this.activeMap.scaryEntity.position.x;
      const ez = this.activeMap.scaryEntity.position.z;
      const distSq = (ex - this.playerX) ** 2 + (ez - this.playerZ) ** 2;
      if (!this.entitySpotted && distSq < 8.5 * 8.5) {
        this.entitySpotted = true;
        this.activeMap.scaryEntity.triggerAlert();
        gameAudio.playEntityScare();
        this.killFeedText = 'Something dark is standing inside the house...';
        this.killFeedTimer = 2.6;
        this.emitHud();
      }
    }

    // Pickups rotation & collection
    for (let i = 0; i < this.pickups.length; i++) {
      const pk = this.pickups[i];
      if (pk.collected) {
        pk.respawnTimer -= dt;
        if (pk.respawnTimer <= 0) {
          pk.collected = false;
          pk.mesh.visible = true;
        }
        continue;
      }
      pk.mesh.rotation.y += dt * 2.2;
      const dSq = (pk.x - this.playerX) ** 2 + (pk.z - this.playerZ) ** 2;
      if (dSq < 1.45 * 1.45) {
        pk.collected = true;
        pk.mesh.visible = false;
        pk.respawnTimer = 14;
        if (pk.kind === 'coin') {
          this.coinsEarned += 15;
          this.score += 50;
          this.callbacks.onCoinsEarned(15);
          gameAudio.playCoin();
          this.killFeedText = 'Picked up +15 Coins';
          this.killFeedTimer = 1.8;
        } else {
          this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 30);
          gameAudio.playCoin();
          this.killFeedText = 'Medkit +30 HP';
          this.killFeedTimer = 1.8;
        }
        this.emitHud();
      }
    }

    // Update pooled particles
    let anyParticle = false;
    for (let i = 0; i < this.particleCount; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyParticle = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vel.y -= 14 * dt;
      p.pos.addScaledVector(p.vel, dt);
      if (p.pos.y < 0.08) p.pos.y = 0.08;
      const s = p.size * (p.life / p.maxLife);
      _scale.set(s, s, s);
      _quat.identity();
      _mat4.compose(p.pos, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(p.color));
    }
    if (anyParticle) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }

    this.updateCamera(dt);

    // Throttled HUD updates (<= 10Hz)
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.1) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updateCamera(dt: number) {
    const camDist = this.cameraCloseMode ? 2.95 : 4.6;
    const shoulderOffset = this.cameraCloseMode ? 0.45 : 0.65;
    const sinY = Math.sin(this.playerYaw);
    const cosY = Math.cos(this.playerYaw);

    const desiredX = this.playerX - sinY * camDist - cosY * shoulderOffset;
    const desiredZ = this.playerZ - cosY * camDist + sinY * shoulderOffset;
    const desiredY = this.playerY + (this.cameraCloseMode ? 2.15 : 2.35) - this.playerPitch * 2.2;

    const shake = this.trauma * this.trauma * 0.25;
    const sx = (Math.random() - 0.5) * shake;
    const sy = (Math.random() - 0.5) * shake;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, desiredX, 14, dt) + sx;
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredY, 14, dt) + sy;
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredZ, 14, dt);

    _v3.set(
      this.playerX + sinY * 14,
      this.playerY + 1.1 + this.playerPitch * 10,
      this.playerZ + cosY * 14
    );
    this.camera.lookAt(_v3);
  }

  private getSnapshot(): HudSnapshot {
    return {
      hp: Math.round(this.playerHp),
      maxHp: this.playerMaxHp,
      ammo: this.ammo,
      maxAmmo: this.maxAmmo,
      reloading: this.reloading,
      reloadProgress: this.reloading ? Math.min(1, this.reloadTimer / this.reloadDuration) : 0,
      matchMode: this.matchMode,
      wave: this.wave,
      enemiesAlive: this.botEntities.length + this.pendingSpawns.length,
      kills: this.kills,
      score: Math.round(this.score),
      coinsEarned: this.coinsEarned,
      damageFlash: this.damageFlash,
      killFeedText: this.killFeedText,
      pointerLocked: this.pointerLocked,
      elapsedSeconds: Math.floor(this.matchElapsed),
      draggingBlock: this.draggingProp !== null,
    };
  }

  private updateBotPlayers(dt: number) {
    if (!this.activeMap) return;

    // Spawn wave bots gradually up to maxConcurrentBots
    if (this.pendingSpawns.length > 0 && this.botEntities.length < this.maxConcurrentBots) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const nextArch = this.pendingSpawns.shift();
        if (nextArch) this.spawnBotPlayer(nextArch);
        this.spawnTimer = 0.9;
      }
    } else if (this.pendingSpawns.length === 0 && this.botEntities.length === 0) {
      if (this.waveBreakTimer <= 0) {
        this.waveBreakTimer = 2.0;
        this.killFeedText = `Wave ${this.wave} Cleared! Next Bots incoming...`;
        this.killFeedTimer = 2.0;
      } else {
        this.waveBreakTimer -= dt;
        if (this.waveBreakTimer <= 0) {
          this.beginWave(this.wave + 1);
          this.killFeedText = `Wave ${this.wave} · ${this.pendingSpawns.length} Bot Players!`;
          this.killFeedTimer = 2.4;
        }
      }
    }

    for (let i = 0; i < this.botEntities.length; i++) {
      const bot = this.botEntities[i];
      const dx = this.playerX - bot.x;
      const dz = this.playerZ - bot.z;
      const dist = Math.hypot(dx, dz) || 1;

      bot.yaw = Math.atan2(dx, dz);
      bot.strafeTimer -= dt;
      if (bot.strafeTimer <= 0) {
        bot.strafeDir *= -1;
        bot.strafeTimer = 1.4 + Math.random() * 1.4;
      }

      const preferredDist = bot.archetype === 'sniper' ? 14 : bot.archetype === 'heavy' ? 8 : 5.5;
      let moveX = 0;
      let moveZ = 0;
      if (dist > preferredDist) {
        moveX += (dx / dist) * bot.speed;
        moveZ += (dz / dist) * bot.speed;
      } else if (dist < preferredDist - 2.5) {
        moveX -= (dx / dist) * bot.speed * 0.65;
        moveZ -= (dz / dist) * bot.speed * 0.65;
      }
      // Tactical side strafe
      moveX += (-dz / dist) * bot.strafeDir * bot.speed * 0.45;
      moveZ += (dx / dist) * bot.strafeDir * bot.speed * 0.45;

      const resolved = resolveCircleAabbCollisions(
        bot.x + moveX * dt,
        bot.z + moveZ * dt,
        0.68,
        this.activeMap.arenaBound,
        this.activeMap.colliders,
        0
      );
      bot.x = resolved.x;
      bot.z = resolved.z;

      bot.walkPhase += bot.speed * dt * 2.1;
      bot.rig.root.position.set(bot.x, 0, bot.z);
      bot.rig.root.rotation.y = bot.yaw;
      bot.rig.leftLegPivot.rotation.x = Math.sin(bot.walkPhase) * 0.55;
      bot.rig.rightLegPivot.rotation.x = -Math.sin(bot.walkPhase) * 0.55;

      // Billboard overhead HP bar toward camera
      bot.hpBarFill.parent?.children.forEach((c) => {
        if ((c as THREE.Mesh).geometry?.type === 'PlaneGeometry') {
          c.lookAt(this.camera.position);
        }
      });

      if (bot.hitFlash > 0) {
        bot.hitFlash = Math.max(0, bot.hitFlash - dt);
      }

      // Fair bot shooting
      bot.fireCooldown -= dt;
      if (bot.fireCooldown <= 0 && dist < 28) {
        bot.fireCooldown =
          bot.archetype === 'heavy' ? 1.35 : bot.archetype === 'sniper' ? 2.2 : 1.7;
        bot.rig.muzzlePoint.getWorldPosition(_v1);
        const aimSpread = 0.085;
        _v2
          .set(
            dx / dist + (Math.random() - 0.5) * aimSpread,
            (this.playerY + 0.9 - _v1.y) / dist + (Math.random() - 0.5) * 0.04,
            dz / dist + (Math.random() - 0.5) * aimSpread
          )
          .normalize();
        const projMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xf43f5e })
        );
        projMesh.position.copy(_v1);
        this.worldGroup.add(projMesh);
        this.projectiles.push({
          active: true,
          fromEnemy: true,
          damage: bot.archetype === 'sniper' ? 14 : bot.archetype === 'heavy' ? 11 : 8,
          pos: _v1.clone(),
          vel: _v2.clone().multiplyScalar(bot.archetype === 'sniper' ? 30 : 23),
          explosiveRadius: 0,
          life: 1.5,
          mesh: projMesh,
        });
      }
    }
  }

  private damageBotAt(index: number, damage: number) {
    const bot = this.botEntities[index];
    if (!bot) return;
    bot.hp -= damage;
    bot.hitFlash = 0.14;
    this.spawnParticles(bot.x, 1.0, bot.z, 6, 0xf8fafc, 3.8);

    if (bot.hp <= 0) {
      const reward = computeKillReward(bot.archetype, this.wave);
      this.kills++;
      this.score += reward.score;
      this.coinsEarned += reward.coins;
      this.callbacks.onCoinsEarned(reward.coins);
      gameAudio.playCoin();
      this.spawnParticles(bot.x, 1.0, bot.z, 16, 0xfacc15, 6);
      this.killFeedText = `Eliminated ${bot.name} · +${reward.coins} Coins`;
      this.killFeedTimer = 2.2;
      this.worldGroup.remove(bot.rig.root);
      bot.rig.dispose();
      this.botEntities.splice(index, 1);
    } else {
      const ratio = Math.max(0.05, bot.hp / bot.maxHp);
      bot.hpBarFill.scale.x = ratio;
    }
    this.emitHud();
  }

  private applySplashDamageToBots(cx: number, cz: number, radius: number, damage: number) {
    for (let i = this.botEntities.length - 1; i >= 0; i--) {
      const bot = this.botEntities[i];
      if (Math.hypot(bot.x - cx, bot.z - cz) <= radius) {
        this.damageBotAt(i, damage);
      }
    }
  }

  private applyPlayerDamage(amount: number) {
    this.playerHp = Math.max(0, this.playerHp - amount);
    this.damageFlash = 0.72;
    this.trauma = Math.min(0.6, this.trauma + 0.22);
    this.emitHud();
    if (this.playerHp <= 0) {
      this.callbacks.onGameOver(this.getSnapshot());
    }
  }

  private setPropHighlight(prop: NonNullable<ChickenGameEngine['draggingProp']>, active: boolean) {
    prop.group.traverse((n) => {
      if ((n as THREE.Mesh).isMesh && n !== prop.spark) {
        const mat = (n as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat && mat.emissive) {
          mat.emissive.setHex(active ? 0x0ea5e9 : 0x000000);
          mat.emissiveIntensity = active ? 0.45 : 0;
        }
      }
    });
  }

  private startDraggingProp(prop: NonNullable<ChickenGameEngine['draggingProp']>) {
    this.draggingProp = prop;
    if (prop.collider) {
      prop.collider.maxY = -1;
    }
    this.setPropHighlight(prop, true);
    gameAudio.playClick();
    this.killFeedText = 'Dragging Block — Click again to stop dragging';
    this.killFeedTimer = 2.5;
    this.emitHud();
  }

  private stopDraggingProp() {
    const prop = this.draggingProp;
    if (!prop) return;
    const baseY = computeGroundHeight(prop.x, prop.z, prop.y + 0.5, this.spawnedPlatforms);
    prop.y = baseY;
    prop.group.position.set(prop.x, prop.y, prop.z);

    if (prop.collider) {
      if (prop.kind === 'flat-horizontal') {
        prop.collider.minX = prop.x - 1.9;
        prop.collider.maxX = prop.x + 1.9;
        prop.collider.minZ = prop.z - 1.9;
        prop.collider.maxZ = prop.z + 1.9;
        prop.collider.maxY = prop.y + 0.34;
      } else if (prop.kind === 'flat-vertical') {
        const c = Math.abs(Math.cos(prop.yaw));
        const s = Math.abs(Math.sin(prop.yaw));
        const halfW = c * 1.6 + s * 0.22;
        const halfD = s * 1.6 + c * 0.22;
        prop.collider.minX = prop.x - halfW;
        prop.collider.maxX = prop.x + halfW;
        prop.collider.minZ = prop.z - halfD;
        prop.collider.maxZ = prop.z + halfD;
        prop.collider.maxY = prop.y + 2.7;
      }
    }

    const bombMatch = this.activeBombs.find((ab) => ab.group === prop.group);
    if (bombMatch) {
      bombMatch.x = prop.x;
      bombMatch.z = prop.z;
    }

    this.setPropHighlight(prop, false);
    this.draggingProp = null;
    gameAudio.playClick();
    this.killFeedText = 'Block placed!';
    this.killFeedTimer = 1.6;
    this.emitHud();
  }

  private detonateBombAt(index: number) {
    const b = this.activeBombs[index];
    if (!b) return;
    gameAudio.playExplosion();
    this.trauma = Math.min(0.9, this.trauma + 0.55);
    this.spawnParticles(b.x, 0.55, b.z, 24, 0xf97316, 9);
    this.spawnParticles(b.x, 0.75, b.z, 12, 0xfacc15, 6);
    if (this.matchMode === 'bots') {
      this.applySplashDamageToBots(b.x, b.z, 6.5, 95);
    }
    this.draggableProps = this.draggableProps.filter((d) => d.group !== b.group);
    if (this.draggingProp?.group === b.group) {
      this.draggingProp = null;
    }
    this.worldGroup.remove(b.group);
    b.group.traverse((n) => {
      if ((n as THREE.Mesh).isMesh) {
        (n as THREE.Mesh).geometry.dispose();
        ((n as THREE.Mesh).material as THREE.Material).dispose();
      }
    });
    this.activeBombs.splice(index, 1);
    this.killFeedText = 'BOOM! Bomb exploded!';
    this.killFeedTimer = 2.0;
    this.emitHud();
  }

  private emitHud() {
    this.callbacks.onHudUpdate(this.getSnapshot());
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.clearMatchEntities();
    if (this.activeMap) this.activeMap.dispose();
    this.lobbyChicken.dispose();
    this.playerRig.dispose();
    this.shadowTex.dispose();
    this.particleMesh.geometry.dispose();
    (this.particleMesh.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
