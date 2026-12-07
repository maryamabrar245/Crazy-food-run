import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { audioEngine } from './audio';
import {
  ChefBrunoRig,
  MiaRig,
  SharedAssets,
  createChefBrunoRig,
  createCoinModel,
  createFoodModel,
  createMiaRig,
  createObstacleModel,
  createPowerUpModel,
  createSceneryProp,
  createZoneArchModel,
} from './models';
import { getPowerUpDuration } from './storage';
import {
  createCheckeredTexture,
  createContactShadowTexture,
  createCrateTexture,
  createFestiveArchTexture,
  createHazardStripeTexture,
  createTrackTexture,
} from './textures';
import {
  ACCESSORIES,
  ActivePowerUpState,
  FOOD_LABELS,
  FoodKind,
  FunnyEventKind,
  GamePhase,
  OUTFITS,
  ObstacleKind,
  POWER_UPS,
  PowerUpType,
  RunHudState,
  SNEAKERS,
  SaveData,
  WORLD_ORDER,
  WORLDS,
  WorldId,
} from './types';

const LANE_X = [-2.5, 0, 2.5];
const TRACK_SEG_LEN = 24;
const TRACK_SEG_COUNT = 7;
const ZONE_INTERVAL_METERS = 220;

const ALL_FOOD_KINDS: FoodKind[] = [
  'pizza',
  'burger',
  'fries',
  'donut',
  'iceCream',
  'milkshake',
  'hotdog',
  'cupcake',
  'chocolate',
  'cookie',
];

const _targetSky = new THREE.Color();
const _targetFog = new THREE.Color();
const _targetGround = new THREE.Color();

interface FoodEntity {
  active: boolean;
  kind: FoodKind;
  mesh: THREE.Group;
  lane: number;
  x: number;
  y: number;
  z: number;
  phase: number;
}

interface CoinEntity {
  active: boolean;
  mesh: THREE.Group;
  lane: number;
  x: number;
  y: number;
  z: number;
  phase: number;
}

interface ObstacleEntity {
  active: boolean;
  kind: ObstacleKind;
  world: WorldId;
  mesh: THREE.Group;
  lane: number;
  x: number;
  z: number;
  extraSpeed: number;
  hitProcessed: boolean;
}

interface PowerUpEntity {
  active: boolean;
  type: PowerUpType;
  mesh: THREE.Group;
  lane: number;
  x: number;
  y: number;
  z: number;
}

interface BurstParticle {
  active: boolean;
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface SceneryEntity {
  mesh: THREE.Group;
  side: -1 | 1;
  variant: number;
  z: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: RunHudState) => void;
  onGameOver: (result: {
    score: number;
    foodsCollected: number;
    coinsCollected: number;
    distance: number;
    powerUpsCollected: number;
    zonesCrossed: number;
    bananaSlips: number;
    visitedWorlds: WorldId[];
  }) => void;
  onZoneBanner: (worldName: string | null) => void;
  onContextLost: (lost: boolean) => void;
}

export class CrazyFoodRunEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private saveData: SaveData;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;

  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;

  private assets!: SharedAssets;
  private trackTextures: Partial<Record<WorldId, THREE.CanvasTexture>> = {};
  private trackSegments: THREE.Mesh[] = [];
  private groundPlane!: THREE.Mesh;
  private cloudsGroup!: THREE.Group;

  private miaRig!: MiaRig;
  private heldFoodMeshes: Partial<Record<FoodKind, THREE.Group>> = {};
  private loadedOutfit = '';
  private loadedSneaker = '';
  private loadedAccessory = '';
  private brunoRig!: ChefBrunoRig;

  private foodsPool: FoodEntity[] = [];
  private coinsPool: CoinEntity[] = [];
  private obstaclesPool: ObstacleEntity[] = [];
  private powerUpsPool: PowerUpEntity[] = [];
  private particlesPool: BurstParticle[] = [];
  private sceneryProps: SceneryEntity[] = [];
  private archGroup!: THREE.Group;
  private archActive = false;
  private archZ = -120;

  // Run state
  private phase: GamePhase = 'menu';
  private currentWorld: WorldId = 'foodStreet';
  private visitedWorlds = new Set<WorldId>(['foodStreet']);
  private targetLane = 1;
  private playerX = 0;
  private playerY = 0;
  private verticalVel = 0;
  private isGrounded = true;
  private slideTimer = 0;
  private invulnTimer = 0;
  private stumbleTimer = 0;
  private catchTimer = 0;

  // Chef Bruno chase state (1.0 = far back, 0.0 = right behind Mia!)
  private chefGap = 0.72;
  private chefX = 0;
  private chefY = 0;
  private chefSlippingTimer = 0;
  private shoutCooldown = 0;

  private speed = 17.5;
  private distance = 0;
  private score = 0;
  private foodsCollected = 0;
  private coinsCollected = 0;
  private zonesCrossed = 0;
  private powerUpsCollected = 0;
  private bananaSlips = 0;
  private nextZoneAt = ZONE_INTERVAL_METERS;

  // Yum Combo, Sugar Rush & New-Level Food Eating Feast state
  private yumCombo = 0;
  private yumComboTimer = 0;
  private sugarRushTimer = 0;
  private collectedFoodsSinceZone: FoodKind[] = [];
  private foodsSinceLastZoneCount = 0;
  private feastTimer = 0;
  private feastBiteTimer = 0;
  private feastQueue: FoodKind[] = [];
  private feastQueueIdx = 0;
  private feastWorldName = '';
  private feastBonusPoints = 0;
  private currentEatingFood: FoodKind | null = null;

  private spawnDistanceAccum = 0;
  private nextSpawnGap = 20;
  private nextEventAt = 95;
  private activeEventLabel: string | null = null;
  private eventBannerTimer = 0;

  private activeTimers: Record<PowerUpType, number> = {
    foodMagnet: 0,
    coinMagnet: 0,
    superSneakers: 0,
    shield: 0,
    doubleScore: 0,
    speedBoost: 0,
  };
  private activeDurations: Record<PowerUpType, number> = {
    foodMagnet: 8,
    coinMagnet: 9,
    superSneakers: 10,
    shield: 12,
    doubleScore: 10,
    speedBoost: 5.5,
  };

  // Camera dynamics
  private camShake = 0;
  private camTilt = 0;
  private zoneBannerTimer = 0;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private lastHudEmit = 0;
  private cleanupListeners: Array<() => void> = [];

  constructor(container: HTMLElement, saveData: SaveData, callbacks: EngineCallbacks) {
    this.container = container;
    this.saveData = saveData;
    this.callbacks = callbacks;
    this.currentWorld = saveData.selectedWorld;

    this.initRendererAndScene();
    this.initEnvironmentAndLights();
    this.initSharedAssetsAndPools();
    this.rebuildMiaRig();
    this.applyWorldVisuals(this.currentWorld, true);
    this.bindInputs();

    this.clock.start();
    this.tick();
  }

  public updateSaveData(save: SaveData): void {
    this.saveData = save;
    audioEngine.setVolumes(save.settings.musicVolume, save.settings.sfxVolume);
    if (this.phase === 'menu') {
      if (
        this.loadedOutfit !== save.selectedOutfit ||
        this.loadedSneaker !== save.selectedSneaker ||
        this.loadedAccessory !== save.selectedAccessory
      ) {
        this.rebuildMiaRig();
      }
      if (this.currentWorld !== save.selectedWorld) {
        this.currentWorld = save.selectedWorld;
        this.applyWorldVisuals(this.currentWorld, true);
        this.rebuildSceneryForWorld(this.currentWorld);
      }
    }
  }

  private initRendererAndScene(): void {
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(WORLDS[this.currentWorld].skyColor);
    this.scene.fog = new THREE.FogExp2(
      WORLDS[this.currentWorld].fogColor,
      WORLDS[this.currentWorld].fogDensity,
    );

    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.1, 180);
    this.camera.position.set(0, 4.9, 9.8);
    this.camera.lookAt(0, 1.4, -8);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost(true);
    };
    const onContextRestored = () => {
      this.callbacks.onContextLost(false);
    };
    this.renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (this.disposed) return;
      const nw = this.container.clientWidth || window.innerWidth;
      const nh = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = nw / nh;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    this.cleanupListeners.push(() => {
      this.renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('resize', onResize);
    });
  }

  private initEnvironmentAndLights(): void {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight(0x93c5fd, 0xfde68a, 0.9);
    this.hemiLight.position.set(0, 40, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff7ed, 1.5);
    this.sunLight.position.set(14, 26, 12);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 65;
    this.sunLight.shadow.camera.left = -16;
    this.sunLight.shadow.camera.right = 16;
    this.sunLight.shadow.camera.top = 18;
    this.sunLight.shadow.camera.bottom = -18;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xf97316, 0.55);
    this.rimLight.position.set(-10, 8, -18);
    this.scene.add(this.rimLight);
  }

  private initSharedAssetsAndPools(): void {
    const aniso = this.renderer.capabilities.getMaxAnisotropy();
    this.assets = {
      shadowTex: createContactShadowTexture(),
      crateTex: createCrateTexture(aniso),
      checkeredTex: createCheckeredTexture(aniso),
      hazardTex: createHazardStripeTexture(aniso),
      archTex: createFestiveArchTexture(),
    };

    for (const w of WORLD_ORDER) {
      this.trackTextures[w] = createTrackTexture(w, aniso);
    }

    const groundGeo = new THREE.PlaneGeometry(280, 280);
    const groundMat = new THREE.MeshStandardMaterial({
      color: WORLDS[this.currentWorld].groundColor,
      roughness: 0.92,
      metalness: 0.04,
    });
    this.groundPlane = new THREE.Mesh(groundGeo, groundMat);
    this.groundPlane.rotation.x = -Math.PI / 2;
    this.groundPlane.position.set(0, -0.35, -50);
    this.groundPlane.receiveShadow = true;
    this.scene.add(this.groundPlane);

    const segGeo = new THREE.BoxGeometry(8.2, 0.35, TRACK_SEG_LEN);
    const segMat = new THREE.MeshStandardMaterial({
      map: this.trackTextures[this.currentWorld],
      roughness: 0.72,
      metalness: 0.08,
    });
    for (let i = 0; i < TRACK_SEG_COUNT; i++) {
      const seg = new THREE.Mesh(segGeo, segMat);
      seg.position.set(0, -0.175, 24 - i * TRACK_SEG_LEN);
      seg.receiveShadow = true;
      this.scene.add(seg);
      this.trackSegments.push(seg);
    }

    // Fluffy stylized cartoon clouds
    this.cloudsGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    for (let i = 0; i < 14; i++) {
      const cluster = new THREE.Group();
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 8), cloudMat);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 8), cloudMat);
      s2.position.set(1.8, -0.3, 0);
      const s3 = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 8), cloudMat);
      s3.position.set(-1.7, -0.35, 0);
      cluster.add(s1, s2, s3);
      cluster.position.set(
        (Math.random() - 0.5) * 90,
        18 + Math.random() * 14,
        -25 - Math.random() * 110,
      );
      this.cloudsGroup.add(cluster);
    }
    this.scene.add(this.cloudsGroup);

    // Chef Bruno — always present on track behind Mia!
    this.brunoRig = createChefBrunoRig(this.assets.shadowTex);
    this.brunoRig.root.position.set(0, 0, 3.2);
    this.scene.add(this.brunoRig.root);

    // 10 Floating 3D Food Collectibles Pool (60 items total)
    for (let i = 0; i < 60; i++) {
      const kind = ALL_FOOD_KINDS[i % ALL_FOOD_KINDS.length];
      const mesh = createFoodModel(kind);
      mesh.visible = false;
      this.scene.add(mesh);
      this.foodsPool.push({
        active: false,
        kind,
        mesh,
        lane: 1,
        x: 0,
        y: 0.95,
        z: -200,
        phase: i * 0.45,
      });
    }

    // Golden Coins Pool (70 items)
    for (let i = 0; i < 70; i++) {
      const mesh = createCoinModel();
      mesh.visible = false;
      this.scene.add(mesh);
      this.coinsPool.push({
        active: false,
        mesh,
        lane: 1,
        x: 0,
        y: 0.78,
        z: -200,
        phase: i * 0.38,
      });
    }

    // 6 Power-Ups Pool (12 items)
    const pTypes: PowerUpType[] = [
      'foodMagnet',
      'coinMagnet',
      'superSneakers',
      'shield',
      'doubleScore',
      'speedBoost',
    ];
    for (let r = 0; r < 2; r++) {
      for (const t of pTypes) {
        const mesh = createPowerUpModel(t);
        mesh.visible = false;
        this.scene.add(mesh);
        this.powerUpsPool.push({
          active: false,
          type: t,
          mesh,
          lane: 1,
          x: 0,
          y: 1.05,
          z: -200,
        });
      }
    }

    // 14 Obstacle Types Pool (34 items)
    const obsKinds: ObstacleKind[] = [
      'table',
      'chair',
      'trashBin',
      'roadBarrier',
      'deliveryBox',
      'streetSign',
      'scooter',
      'foodCart',
      'parkedCar',
      'rollingBarrel',
      'pizzaDough',
      'giantBurger',
      'cheeseWheel',
      'counterSlide',
    ];
    for (let i = 0; i < 34; i++) {
      const kind = obsKinds[i % obsKinds.length];
      const mesh = createObstacleModel(kind, this.currentWorld, this.assets);
      mesh.visible = false;
      this.scene.add(mesh);
      this.obstaclesPool.push({
        active: false,
        kind,
        world: this.currentWorld,
        mesh,
        lane: 1,
        x: 0,
        z: -200,
        extraSpeed: 0,
        hitProcessed: false,
      });
    }

    // Burst Particles Pool (48)
    const partGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    for (let i = 0; i < 48; i++) {
      const mesh = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      mesh.visible = false;
      this.scene.add(mesh);
      this.particlesPool.push({
        active: false,
        mesh,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.4,
      });
    }

    // Zone Transition Archway
    this.archGroup = createZoneArchModel(this.assets.archTex);
    this.archGroup.visible = false;
    this.scene.add(this.archGroup);

    this.rebuildSceneryForWorld(this.currentWorld);
  }

  private rebuildMiaRig(): void {
    if (this.miaRig) {
      this.scene.remove(this.miaRig.root);
      this.disposeObject(this.miaRig.root);
    }
    const outfit = OUTFITS.find((o) => o.id === this.saveData.selectedOutfit) || OUTFITS[0];
    const sneaker =
      SNEAKERS.find((s) => s.id === this.saveData.selectedSneaker) || SNEAKERS[0];
    const accessory =
      ACCESSORIES.find((a) => a.id === this.saveData.selectedAccessory) || ACCESSORIES[0];

    this.miaRig = createMiaRig(outfit, sneaker, accessory, this.assets.shadowTex);
    this.miaRig.root.position.set(this.playerX, this.playerY, 0);
    this.scene.add(this.miaRig.root);

    // Pre-build held food meshes inside Mia's heldFoodSlot for zero-GC level-entry eating!
    this.heldFoodMeshes = {};
    for (const kind of ALL_FOOD_KINDS) {
      const m = createFoodModel(kind);
      m.scale.setScalar(0.68);
      m.visible = false;
      this.miaRig.heldFoodSlot.add(m);
      this.heldFoodMeshes[kind] = m;
    }

    this.loadedOutfit = outfit.id;
    this.loadedSneaker = sneaker.id;
    this.loadedAccessory = accessory.id;
  }

  private rebuildSceneryForWorld(world: WorldId): void {
    for (const s of this.sceneryProps) {
      this.scene.remove(s.mesh);
      this.disposeObject(s.mesh);
    }
    this.sceneryProps = [];

    for (let i = 0; i < 16; i++) {
      const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
      const variant = i % 5;
      const mesh = createSceneryProp(world, variant);
      const z = 14 - Math.floor(i / 2) * 18;
      mesh.position.set(side * (7.8 + (variant % 2) * 1.4), 0, z);
      this.scene.add(mesh);
      this.sceneryProps.push({ mesh, side, variant, z });
    }
  }

  private applyWorldVisuals(world: WorldId, immediate: boolean): void {
    const cfg = WORLDS[world];
    const trackTex = this.trackTextures[world];
    if (trackTex) {
      const mat = this.trackSegments[0].material as THREE.MeshStandardMaterial;
      mat.map = trackTex;
      mat.needsUpdate = true;
    }

    const banner = this.archGroup.getObjectByName('zoneBanner') as THREE.Mesh | undefined;
    if (banner) {
      const m = banner.material as THREE.MeshStandardMaterial;
      m.color.setHex(cfg.gateColor);
      m.emissive.setHex(cfg.gateColor);
    }

    if (immediate) {
      (this.scene.background as THREE.Color).setHex(cfg.skyColor);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(cfg.fogColor);
        this.scene.fog.density = cfg.fogDensity;
      }
      (this.groundPlane.material as THREE.MeshStandardMaterial).color.setHex(cfg.groundColor);
      this.sunLight.color.setHex(cfg.sunColor);
      this.hemiLight.color.setHex(cfg.hemiSky);
      this.hemiLight.groundColor.setHex(cfg.hemiGround);
    }
  }

  private bindInputs(): void {
    let pointerDown = false;
    let startX = 0;
    let startY = 0;
    let gestureHandled = false;

    const onKeyDown = (e: KeyboardEvent) => {
      if (this.phase !== 'playing') return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        this.moveLane(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        this.moveLane(1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') {
        e.preventDefault();
        this.jump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        this.slide();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (this.phase !== 'playing') return;
      if ((e.target as HTMLElement)?.closest('button')) return;
      audioEngine.unlock();
      pointerDown = true;
      startX = e.clientX;
      startY = e.clientY;
      gestureHandled = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDown || gestureHandled || this.phase !== 'playing') return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const threshold = 24;
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
      gestureHandled = true;
      if (Math.abs(dx) > Math.abs(dy)) {
        this.moveLane(dx > 0 ? 1 : -1);
      } else if (dy < 0) {
        this.jump();
      } else {
        this.slide();
      }
    };

    const onPointerUp = () => {
      pointerDown = false;
    };

    let touchStartX = 0;
    let touchStartY = 0;
    let touchConsumed = false;

    const onTouchStart = (e: TouchEvent) => {
      if (this.phase !== 'playing') return;
      if ((e.target as HTMLElement)?.closest('button')) return;
      audioEngine.unlock();
      const t = e.touches[0];
      if (!t) return;
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchConsumed = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (touchConsumed || this.phase !== 'playing') return;
      const t = e.touches[0];
      if (!t) return;
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;
      const threshold = 24;
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
      touchConsumed = true;
      if (Math.abs(dx) > Math.abs(dy)) {
        this.moveLane(dx > 0 ? 1 : -1);
      } else if (dy < 0) {
        this.jump();
      } else {
        this.slide();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    this.container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    this.container.addEventListener('touchstart', onTouchStart, { passive: true });
    this.container.addEventListener('touchmove', onTouchMove, { passive: true });

    this.cleanupListeners.push(() => {
      window.removeEventListener('keydown', onKeyDown);
      this.container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      this.container.removeEventListener('touchstart', onTouchStart);
      this.container.removeEventListener('touchmove', onTouchMove);
    });
  }

  public startRun(startWorld: WorldId): void {
    audioEngine.unlock();
    this.rebuildMiaRig();

    this.currentWorld = startWorld;
    this.visitedWorlds = new Set([startWorld]);
    this.applyWorldVisuals(startWorld, true);
    this.rebuildSceneryForWorld(startWorld);

    this.targetLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.verticalVel = 0;
    this.isGrounded = true;
    this.slideTimer = 0;
    this.invulnTimer = 0;
    this.stumbleTimer = 0;
    this.catchTimer = 0;

    this.chefGap = 0.72;
    this.chefX = 0;
    this.chefY = 0;
    this.chefSlippingTimer = 0;
    this.shoutCooldown = 2.0;

    this.speed = 17.5;
    this.distance = 0;
    this.score = 0;
    this.foodsCollected = 0;
    this.coinsCollected = 0;
    this.zonesCrossed = 0;
    this.powerUpsCollected = 0;
    this.bananaSlips = 0;
    this.nextZoneAt = ZONE_INTERVAL_METERS;

    this.yumCombo = 0;
    this.yumComboTimer = 0;
    this.sugarRushTimer = 0;
    this.collectedFoodsSinceZone = [];
    this.foodsSinceLastZoneCount = 0;
    this.feastTimer = 0;
    this.feastBiteTimer = 0;
    this.feastQueue = [];
    this.feastQueueIdx = 0;
    this.feastWorldName = '';
    this.feastBonusPoints = 0;
    this.currentEatingFood = null;

    this.spawnDistanceAccum = 0;
    this.nextSpawnGap = 18;
    this.nextEventAt = 95;
    this.activeEventLabel = null;
    this.eventBannerTimer = 0;

    (Object.keys(this.activeTimers) as PowerUpType[]).forEach((k) => {
      this.activeTimers[k] = 0;
    });

    this.clearEntities();
    this.archActive = false;
    this.archGroup.visible = false;

    // Seed initial appetizing food trail right ahead!
    this.spawnFoodTrail(1, -24, 6, 0.95);
    this.spawnCoinTrail(0, -34, 4, 0.8);

    this.phase = 'playing';
    this.callbacks.onZoneBanner(null);
    audioEngine.startMusic(startWorld);
    this.emitHud();
  }

  public pauseRun(): void {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      audioEngine.stopMusic();
    }
  }

  public resumeRun(): void {
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.clock.getDelta();
      audioEngine.startMusic(this.currentWorld);
    }
  }

  public returnToMenu(): void {
    this.phase = 'menu';
    audioEngine.stopMusic();
    this.clearEntities();
    this.archActive = false;
    this.archGroup.visible = false;
    this.currentWorld = this.saveData.selectedWorld;
    this.rebuildMiaRig();
    this.applyWorldVisuals(this.currentWorld, true);
    this.rebuildSceneryForWorld(this.currentWorld);
    this.playerX = 0;
    this.playerY = 0;
    this.miaRig.root.position.set(0, 0, 0);
    this.miaRig.root.rotation.set(0, 0, 0);
    this.miaRig.bodyGroup.position.y = 0.92;
    this.miaRig.bodyGroup.scale.set(1, 1, 1);
    this.miaRig.shieldMesh.visible = false;
    this.miaRig.magnetRing.visible = false;
    this.miaRig.sneakerGlowL.visible = false;
    this.miaRig.sneakerGlowR.visible = false;

    this.brunoRig.root.position.set(0, 0, 3.2);
    this.brunoRig.root.rotation.set(0, 0, 0);
    this.brunoRig.bodyGroup.position.y = 1.05;
    this.brunoRig.bodyGroup.rotation.set(0, 0, 0);
    this.callbacks.onZoneBanner(null);
  }

  private clearEntities(): void {
    for (const f of this.foodsPool) {
      f.active = false;
      f.mesh.visible = false;
    }
    for (const c of this.coinsPool) {
      c.active = false;
      c.mesh.visible = false;
    }
    for (const o of this.obstaclesPool) {
      o.active = false;
      o.mesh.visible = false;
    }
    for (const p of this.powerUpsPool) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const pt of this.particlesPool) {
      pt.active = false;
      pt.mesh.visible = false;
    }
  }

  private moveLane(dir: -1 | 1): void {
    const next = Math.max(0, Math.min(2, this.targetLane + dir));
    if (next !== this.targetLane) {
      this.targetLane = next;
      audioEngine.playLaneSwitch();
    }
  }

  private jump(): void {
    if (this.isGrounded) {
      const sneakerCfg =
        SNEAKERS.find((s) => s.id === this.saveData.selectedSneaker) || SNEAKERS[0];
      const superBonus = this.activeTimers.superSneakers > 0 ? 3.8 : 0;
      this.verticalVel = 15.6 + sneakerCfg.jumpBonus + superBonus;
      this.isGrounded = false;
      this.slideTimer = 0;
      audioEngine.playJump();
      this.spawnBurst(this.playerX, 0.3, 0, 0xf472b6, 7);
    }
  }

  private slide(): void {
    if (this.isGrounded) {
      if (this.slideTimer <= 0.1) {
        audioEngine.playSlide();
      }
      this.slideTimer = 0.68;
    } else {
      // Fast drop!
      this.verticalVel = -25;
      this.slideTimer = 0.58;
      audioEngine.playSlide();
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    if (this.phase === 'menu') {
      this.updateMenuAnimation(elapsed);
    } else if (this.phase === 'playing') {
      this.updateGameplay(dt, elapsed);
    } else if (this.phase === 'catching') {
      this.updateCatchSequence(dt, elapsed);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) {
          this.frameId = window.requestAnimationFrame(this.tick);
        }
      });
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        gl.flush();
        const check = () => {
          if (this.disposed) return;
          const status = gl.clientWaitSync(sync, 0, 0);
          if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
            gl.deleteSync(sync);
            window.setTimeout(cb, 75);
          } else {
            window.setTimeout(check, 8);
          }
        };
        window.setTimeout(check, 0);
        return;
      }
    }
    window.setTimeout(cb, 80);
  }

  private updateMenuAnimation(t: number): void {
    // Mia smiling & bouncing excitedly in foreground
    this.miaRig.root.position.set(0, 0, 0);
    this.miaRig.root.rotation.y = Math.sin(t * 0.65) * 0.28;
    this.miaRig.bodyGroup.position.y = 0.92 + Math.sin(t * 3.8) * 0.06;
    this.miaRig.ponytail.rotation.x = Math.sin(t * 4.5) * 0.15;
    this.miaRig.leftArm.rotation.x = Math.sin(t * 3.2) * 0.35;
    this.miaRig.rightArm.rotation.x = -Math.sin(t * 3.2) * 0.35;
    this.miaRig.leftLeg.rotation.x = 0;
    this.miaRig.rightLeg.rotation.x = 0;

    // Chef Bruno angrily shaking his wooden spoon right behind her!
    this.brunoRig.root.position.set(Math.sin(t * 0.9) * 0.6, 0, 3.0);
    this.brunoRig.root.rotation.y = Math.sin(t * 1.1) * 0.15;
    this.brunoRig.bodyGroup.position.y = 1.05 + Math.abs(Math.sin(t * 6)) * 0.08;
    this.brunoRig.rightArm.rotation.x = -0.9 + Math.sin(t * 7.5) * 0.55;
    this.brunoRig.leftArm.rotation.x = Math.sin(t * 5) * 0.35;
    this.brunoRig.leftLeg.rotation.x = Math.sin(t * 5) * 0.3;
    this.brunoRig.rightLeg.rotation.x = -Math.sin(t * 5) * 0.3;

    // Gentle idle drift on camera showing both characters
    this.camera.position.set(Math.sin(t * 0.4) * 0.55, 3.85, 8.6);
    this.camera.lookAt(0, 1.45, -1.5);
  }

  private updateGameplay(dt: number, elapsed: number): void {
    // Tick power-up timers
    (Object.keys(this.activeTimers) as PowerUpType[]).forEach((k) => {
      if (this.activeTimers[k] > 0) {
        this.activeTimers[k] = Math.max(0, this.activeTimers[k] - dt);
      }
    });

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.stumbleTimer > 0) this.stumbleTimer -= dt;
    if (this.shoutCooldown > 0) this.shoutCooldown -= dt;
    if (this.chefSlippingTimer > 0) this.chefSlippingTimer -= dt;
    if (this.yumComboTimer > 0) {
      this.yumComboTimer -= dt;
      if (this.yumComboTimer <= 0) this.yumCombo = 0;
    }
    if (this.sugarRushTimer > 0) {
      this.sugarRushTimer = Math.max(0, this.sugarRushTimer - dt);
    }
    if (this.feastTimer > 0) {
      this.feastTimer = Math.max(0, this.feastTimer - dt);
      this.feastBiteTimer -= dt;
      if (this.feastBiteTimer <= 0 && this.feastQueueIdx < this.feastQueue.length) {
        this.feastBiteTimer = 0.27;
        const foodKind = this.feastQueue[this.feastQueueIdx];
        this.feastQueueIdx += 1;
        this.showHeldEatingFood(foodKind);
        audioEngine.playEatCrunch();
        this.spawnBurst(this.playerX, this.playerY + 1.55, -0.35, 0xf472b6, 7);
        this.spawnBurst(this.playerX, this.playerY + 1.55, -0.35, 0xfacc15, 5);
      }
      if (this.feastTimer <= 0) {
        this.hideHeldEatingFood();
      }
    }
    if (this.eventBannerTimer > 0) {
      this.eventBannerTimer -= dt;
      if (this.eventBannerTimer <= 0) this.activeEventLabel = null;
    }
    if (this.zoneBannerTimer > 0) {
      this.zoneBannerTimer -= dt;
      if (this.zoneBannerTimer <= 0) this.callbacks.onZoneBanner(null);
    }

    // Gradual speed progression (cruises smoothly while feasting on new level entry)
    const baseSpeed = Math.min(35, 17.5 + this.distance * 0.0085);
    const boostMult = this.activeTimers.speedBoost > 0 || this.sugarRushTimer > 0 ? 1.4 : 1.0;
    const stumbleMult = this.stumbleTimer > 0 ? 0.72 : 1.0;
    const feastMult = this.feastTimer > 0 ? 0.65 : 1.0;
    this.speed = baseSpeed * boostMult * stumbleMult * feastMult;

    const dz = this.speed * dt;
    this.distance += dz;
    this.score += dz * (this.activeTimers.doubleScore > 0 ? 2.4 : 1.2);

    // Smooth sky/fog transition across zones
    const worldCfg = WORLDS[this.currentWorld];
    _targetSky.setHex(worldCfg.skyColor);
    _targetFog.setHex(worldCfg.fogColor);
    _targetGround.setHex(worldCfg.groundColor);
    (this.scene.background as THREE.Color).lerp(_targetSky, dt * 2.5);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(_targetFog, dt * 2.5);
    }
    (this.groundPlane.material as THREE.MeshStandardMaterial).color.lerp(_targetGround, dt * 2.5);

    // Scroll track & scenery
    this.scrollTrackAndScenery(dz);

    // Mia lateral & vertical movement
    const targetX = LANE_X[this.targetLane];
    const prevX = this.playerX;
    this.playerX += (targetX - this.playerX) * Math.min(1, dt * 16);
    const lateralVel = (this.playerX - prevX) / Math.max(dt, 0.001);

    if (!this.isGrounded) {
      this.verticalVel -= 41 * dt;
      this.playerY += this.verticalVel * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.verticalVel = 0;
        this.isGrounded = true;
      }
    }

    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
    }

    this.animateMia(elapsed, lateralVel);

    // Chef Bruno chase updates
    if (this.chefSlippingTimer > 0) {
      // Recovery while slipping on banana peel
      this.chefGap = Math.min(1.0, this.chefGap + dt * 0.25);
    } else if (this.stumbleTimer <= 0) {
      // Clean running slowly builds lead
      this.chefGap = Math.min(0.88, this.chefGap + dt * 0.022);
    }

    if (this.chefGap < 0.35 && this.shoutCooldown <= 0 && this.chefSlippingTimer <= 0) {
      this.shoutCooldown = 3.2;
      audioEngine.playChefShout();
    }

    this.animateChefBruno(dt, elapsed);

    // Spawning & Special Events
    this.spawnDistanceAccum += dz;
    if (this.spawnDistanceAccum >= this.nextSpawnGap && !this.archActive) {
      this.spawnDistanceAccum = 0;
      this.spawnFairSegment();
    }

    if (this.distance >= this.nextEventAt && !this.archActive) {
      this.nextEventAt += 90 + Math.random() * 40;
      this.triggerFunnyEvent();
    }

    if (this.distance >= this.nextZoneAt && !this.archActive) {
      this.nextZoneAt += ZONE_INTERVAL_METERS;
      this.spawnZoneArch();
    }

    // Update entities & check collisions
    this.updateZoneArch(dz, elapsed);
    this.updateFoods(dt, dz, elapsed);
    this.updateCoins(dt, dz, elapsed);
    this.updatePowerUps(dz, elapsed);
    this.updateObstacles(dz, elapsed);
    this.updateParticles(dt);

    // Camera follow + subtle shake + lean
    const targetTilt = this.saveData.settings.cameraTiltEnabled
      ? THREE.MathUtils.clamp(-lateralVel * 0.009, -0.09, 0.09)
      : 0;
    this.camTilt += (targetTilt - this.camTilt) * Math.min(1, dt * 8);

    let shakeX = 0;
    let shakeY = 0;
    if (this.camShake > 0) {
      this.camShake = Math.max(0, this.camShake - dt * 3.2);
      shakeX = (Math.random() - 0.5) * this.camShake * 0.6;
      shakeY = (Math.random() - 0.5) * this.camShake * 0.5;
    }

    const boostPull = this.activeTimers.speedBoost > 0 ? 1.15 : 0;
    this.camera.position.set(
      this.playerX * 0.45 + shakeX,
      4.95 + this.playerY * 0.38 + shakeY,
      9.9 + boostPull,
    );
    this.camera.lookAt(this.playerX * 0.25, 1.35 + this.playerY * 0.25, -8.5);
    this.camera.rotation.z = this.camTilt;

    if (elapsed - this.lastHudEmit > 0.06) {
      this.lastHudEmit = elapsed;
      this.emitHud();
    }
  }

  private animateMia(t: number, lateralVel: number): void {
    const runFreq = this.speed * 0.72;
    const sliding = this.slideTimer > 0 && this.isGrounded;
    const feasting = this.feastTimer > 0;

    this.miaRig.root.position.set(this.playerX, this.playerY, 0);
    this.miaRig.root.rotation.z = THREE.MathUtils.clamp(-lateralVel * 0.02, -0.24, 0.24);
    this.miaRig.head.rotation.x = 0;

    if (sliding) {
      this.miaRig.bodyGroup.position.y = 0.46;
      this.miaRig.bodyGroup.rotation.x = -0.68;
      this.miaRig.leftLeg.rotation.x = -0.7;
      this.miaRig.rightLeg.rotation.x = -0.35;
      this.miaRig.leftArm.rotation.x = 0.6;
      this.miaRig.rightArm.rotation.x = -0.5;
    } else if (!this.isGrounded) {
      this.miaRig.bodyGroup.position.y = 0.96;
      this.miaRig.bodyGroup.rotation.x = 0.14;
      this.miaRig.leftLeg.rotation.x = -0.55;
      this.miaRig.rightLeg.rotation.x = 0.45;
      this.miaRig.leftArm.rotation.x = -0.9;
      this.miaRig.rightArm.rotation.x = -0.9;
      this.miaRig.ponytail.rotation.x = 0.55;
    } else {
      const bob = Math.abs(Math.sin(t * runFreq)) * 0.11;
      this.miaRig.bodyGroup.position.y = 0.92 + bob;
      this.miaRig.bodyGroup.rotation.x = feasting ? 0.05 : 0.16;
      const swing = Math.sin(t * runFreq) * 0.85;
      this.miaRig.leftLeg.rotation.x = swing;
      this.miaRig.rightLeg.rotation.x = -swing;
      if (feasting) {
        // Mia holds snacks up to her mouth and munches happily!
        const munch = Math.sin(t * 24) * 0.28;
        this.miaRig.head.rotation.x = munch;
        this.miaRig.leftArm.rotation.x = -1.6 + Math.sin(t * 16) * 0.25;
        this.miaRig.rightArm.rotation.x = -1.8 + Math.cos(t * 16) * 0.25;
        const bitePhase = Math.max(0.25, (this.feastBiteTimer / 0.27));
        this.miaRig.heldFoodSlot.position.set(0, 0.78 + (1 - bitePhase) * 0.16, -0.44 + (1 - bitePhase) * 0.18);
        this.miaRig.heldFoodSlot.scale.setScalar(0.55 + bitePhase * 0.75);
        this.miaRig.heldFoodSlot.rotation.y = t * 5;
      } else {
        this.miaRig.leftArm.rotation.x = -swing * 0.8;
        this.miaRig.rightArm.rotation.x = swing * 0.8;
      }
      this.miaRig.ponytail.rotation.x = 0.25 + Math.sin(t * runFreq * 2) * 0.25;
    }

    // Invulnerability blink after stumbling
    this.miaRig.bodyGroup.visible =
      this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;

    // Power-up visual auras & Sugar Rush ring
    this.miaRig.sugarTrailRing.visible = this.sugarRushTimer > 0 || feasting;
    if (this.miaRig.sugarTrailRing.visible) {
      this.miaRig.sugarTrailRing.rotation.z = t * 4.5;
      this.miaRig.sugarTrailRing.scale.setScalar(1 + Math.sin(t * 8) * 0.08);
    }

    this.miaRig.shieldMesh.visible = this.activeTimers.shield > 0;
    this.miaRig.shieldMesh.rotation.y = t * 1.8;

    const magActive = this.activeTimers.foodMagnet > 0 || this.activeTimers.coinMagnet > 0;
    this.miaRig.magnetRing.visible = magActive;
    if (magActive) {
      this.miaRig.magnetRing.rotation.z = t * 3.5;
      const mat = this.miaRig.magnetRing.material as THREE.MeshBasicMaterial;
      mat.color.setHex(this.activeTimers.foodMagnet > 0 ? 0xf97316 : 0xfacc15);
    }

    const sneakersOn = this.activeTimers.superSneakers > 0;
    this.miaRig.sneakerGlowL.visible = sneakersOn;
    this.miaRig.sneakerGlowR.visible = sneakersOn;

    // Ground shadow
    const shadowScale = Math.max(0.45, 1 - this.playerY * 0.16);
    this.miaRig.shadowMesh.position.y = -this.playerY + 0.02;
    this.miaRig.shadowMesh.scale.setScalar(shadowScale);
  }

  private animateChefBruno(dt: number, t: number): void {
    // Bruno stays visibly behind Mia! gap 0 => z = 1.65, gap 1 => z = 7.4
    const targetZ = 1.65 + this.chefGap * 5.75;
    this.chefX += (this.playerX - this.chefX) * Math.min(1, dt * 5.5);

    if (this.chefSlippingTimer > 0) {
      // Hilarious banana slip animation!
      this.brunoRig.root.position.set(this.chefX, 0.3, targetZ);
      this.brunoRig.bodyGroup.rotation.x = -Math.PI / 2;
      this.brunoRig.bodyGroup.rotation.z = Math.sin(t * 14) * 0.35;
      this.brunoRig.leftLeg.rotation.x = Math.sin(t * 20) * 0.8;
      this.brunoRig.rightLeg.rotation.x = -Math.sin(t * 20) * 0.8;
      this.brunoRig.rightArm.rotation.x = -1.2 + Math.sin(t * 16) * 0.6;
      return;
    }

    // Chef Bruno hops over nearby boxes/tables so he looks lively
    let needHop = false;
    for (const o of this.obstaclesPool) {
      if (!o.active) continue;
      if (Math.abs(o.x - this.chefX) < 1.3 && o.z > 0.5 && o.z < targetZ + 1.8) {
        needHop = true;
        break;
      }
    }
    const targetY = needHop ? 1.15 : 0;
    this.chefY += (targetY - this.chefY) * Math.min(1, dt * 11);

    const runFreq = this.speed * 0.78;
    const bob = Math.abs(Math.sin(t * runFreq)) * 0.14;
    this.brunoRig.root.position.set(this.chefX, this.chefY, targetZ);
    this.brunoRig.bodyGroup.position.y = 1.05 + bob;
    this.brunoRig.bodyGroup.rotation.set(0.2, 0, Math.sin(t * runFreq) * 0.08);
    const swing = Math.sin(t * runFreq) * 0.9;
    this.brunoRig.leftLeg.rotation.x = swing;
    this.brunoRig.rightLeg.rotation.x = -swing;
    this.brunoRig.leftArm.rotation.x = -swing * 0.85;
    // Giant wooden spoon waving overhead angrily!
    this.brunoRig.rightArm.rotation.x = -1.15 + Math.sin(t * 9) * 0.45;
    this.brunoRig.shadowMesh.position.y = -this.chefY + 0.02;
  }

  private updateCatchSequence(dt: number, t: number): void {
    this.catchTimer -= dt;
    // Chef Bruno charges right up and swings his spoon while Mia sits comically!
    this.brunoRig.root.position.z += (1.35 - this.brunoRig.root.position.z) * Math.min(1, dt * 8);
    this.brunoRig.root.position.x += (this.playerX - this.brunoRig.root.position.x) * Math.min(1, dt * 8);
    this.brunoRig.bodyGroup.rotation.set(0.05, 0, 0);
    this.brunoRig.rightArm.rotation.x = -0.6 + Math.sin(t * 15) * 0.8;

    this.miaRig.bodyGroup.position.y = 0.5;
    this.miaRig.bodyGroup.rotation.x = -0.35;
    this.miaRig.leftArm.rotation.x = -2.2;
    this.miaRig.rightArm.rotation.x = -2.2;

    this.camera.position.set(
      this.playerX + Math.sin(t * 3) * 0.8,
      3.5,
      6.6,
    );
    this.camera.lookAt(this.playerX, 1.3, 0.5);

    if (this.catchTimer <= 0) {
      this.finishGameOver();
    }
  }

  private scrollTrackAndScenery(dz: number): void {
    const totalLen = TRACK_SEG_LEN * TRACK_SEG_COUNT;
    for (const seg of this.trackSegments) {
      seg.position.z += dz;
      if (seg.position.z > 28) {
        seg.position.z -= totalLen;
      }
    }

    for (const s of this.sceneryProps) {
      s.z += dz;
      if (s.z > 22) {
        s.z -= 144;
      }
      s.mesh.position.z = s.z;
    }

    for (const cloud of this.cloudsGroup.children) {
      cloud.position.z += dz * 0.12;
      if (cloud.position.z > 20) {
        cloud.position.z = -125;
      }
    }
  }

  private spawnFairSegment(): void {
    const zBase = -112;
    const lane = Math.floor(Math.random() * 3);
    const otherLane = (lane + 1 + Math.floor(Math.random() * 2)) % 3;
    const thirdLane = 3 - lane - otherLane;

    const pattern = Math.random();

    if (pattern < 0.28) {
      // Jumpable low obstacles with food arc right above!
      const lowKinds: ObstacleKind[] = ['table', 'chair', 'trashBin', 'roadBarrier', 'deliveryBox'];
      const kind = lowKinds[Math.floor(Math.random() * lowKinds.length)];
      this.spawnObstacle(kind, lane, zBase, 0);
      this.spawnFoodArc(lane, zBase, 5, 2.25);
      this.spawnCoinTrail(otherLane, zBase - 4, 5, 0.8);
      this.nextSpawnGap = 19;
    } else if (pattern < 0.5) {
      // Low sign / counter to slide under + food underneath
      const slideKind: ObstacleKind = Math.random() < 0.6 ? 'streetSign' : 'counterSlide';
      this.spawnObstacle(slideKind, lane, zBase, 0);
      this.spawnFoodTrail(lane, zBase + 3, 4, 0.55);
      this.spawnObstacle('table', otherLane, zBase - 6, 0);
      this.nextSpawnGap = 21;
    } else if (pattern < 0.74) {
      // Tall/moving vehicles with clear dodge lane filled with food & coins
      const tallKinds: ObstacleKind[] = ['scooter', 'foodCart', 'parkedCar'];
      const kindA = tallKinds[Math.floor(Math.random() * tallKinds.length)];
      const extraA = kindA === 'scooter' ? 6.5 : 0;
      this.spawnObstacle(kindA, lane, zBase, extraA);
      this.spawnObstacle('chair', otherLane, zBase - 3, 0);
      this.spawnFoodCurve(thirdLane, otherLane, zBase + 2, 6);
      this.nextSpawnGap = 22;
    } else {
      // Rolling kitchen barrels + S-curve food trail
      this.spawnObstacle('rollingBarrel', lane, zBase, 3.8);
      this.spawnFoodTrail(otherLane, zBase + 4, 5, 0.95);
      this.spawnCoinTrail(thirdLane, zBase - 4, 5, 0.8);
      this.nextSpawnGap = 20;
    }

    // Periodic power-up spawn
    if (Math.random() < 0.24) {
      const pLane = Math.floor(Math.random() * 3);
      this.spawnPowerUp(pLane, zBase - 11);
    }
  }

  private triggerFunnyEvent(): void {
    const events: FunnyEventKind[] = [
      'pizzaDoughThrow',
      'giantBurgerRoll',
      'foodTruckCross',
      'coinDonutShower',
      'counterSlide',
      'giantCheeseWheel',
      'feastTrail',
      'bananaSlip',
    ];
    const evt = events[Math.floor(Math.random() * events.length)];
    const zBase = -114;

    switch (evt) {
      case 'pizzaDoughThrow':
        this.activeEventLabel = 'Chef threw spinning Pizza Dough!';
        this.spawnObstacle('pizzaDough', 0, zBase, 6.5);
        this.spawnObstacle('pizzaDough', 2, zBase - 8, 6.5);
        this.spawnFoodTrail(1, zBase + 2, 6, 1.0, 'pizza');
        break;
      case 'giantBurgerRoll':
        this.activeEventLabel = 'Watch out! Giant Cheeseburger rolling!';
        this.spawnObstacle('giantBurger', 1, zBase, 5.5);
        this.spawnFoodTrail(0, zBase, 6, 1.0, 'burger');
        this.spawnCoinTrail(2, zBase, 6, 0.8);
        break;
      case 'foodTruckCross':
        this.activeEventLabel = 'Delivery Rush! Dodge the scooters!';
        this.spawnObstacle('scooter', 0, zBase, 7.5);
        this.spawnObstacle('scooter', 1, zBase - 10, 7.5);
        this.spawnCoinTrail(2, zBase, 7, 0.85);
        break;
      case 'coinDonutShower':
        this.activeEventLabel = 'Donut & Golden Coin Shower!';
        this.spawnFoodTrail(0, zBase, 5, 1.0, 'donut');
        this.spawnCoinTrail(1, zBase, 6, 0.85);
        this.spawnFoodTrail(2, zBase, 5, 1.0, 'donut');
        break;
      case 'counterSlide':
        this.activeEventLabel = 'Slide across the Restaurant Counter!';
        this.spawnObstacle('counterSlide', 1, zBase, 0);
        this.spawnFoodTrail(1, zBase + 4, 5, 0.55, 'milkshake');
        break;
      case 'giantCheeseWheel':
        this.activeEventLabel = 'Runaway Giant Cheese Wheel!';
        this.spawnObstacle('cheeseWheel', 2, zBase, 6.2);
        this.spawnFoodTrail(1, zBase, 6, 1.0, 'fries');
        break;
      case 'feastTrail':
        this.activeEventLabel = 'Gourmet Feast Trail Ahead!';
        this.spawnFoodTrail(0, zBase, 5, 1.0, 'cupcake');
        this.spawnFoodTrail(1, zBase - 6, 5, 1.0, 'iceCream');
        this.spawnFoodTrail(2, zBase - 12, 5, 1.0, 'chocolate');
        break;
      case 'bananaSlip':
        this.activeEventLabel = 'WHOOPS! Chef Bruno slipped on a banana peel!';
        this.chefSlippingTimer = 2.6;
        this.chefGap = 1.0;
        this.bananaSlips += 1;
        audioEngine.playBananaSlip();
        this.spawnBurst(this.brunoRig.root.position.x, 1.0, this.brunoRig.root.position.z, 0xfacc15, 14);
        break;
    }

    this.eventBannerTimer = 3.2;
  }

  private spawnFoodTrail(
    lane: number,
    startZ: number,
    count: number,
    y: number,
    forcedKind?: FoodKind,
  ): void {
    const kind = forcedKind || ALL_FOOD_KINDS[Math.floor(Math.random() * ALL_FOOD_KINDS.length)];
    for (let i = 0; i < count; i++) {
      this.activateFood(kind, lane, LANE_X[lane], y, startZ - i * 3.1);
    }
  }

  private spawnFoodArc(
    lane: number,
    centerZ: number,
    count: number,
    peakY: number,
  ): void {
    const kind = ALL_FOOD_KINDS[Math.floor(Math.random() * ALL_FOOD_KINDS.length)];
    const half = (count - 1) / 2;
    for (let i = 0; i < count; i++) {
      const t = (i - half) / Math.max(1, half);
      const y = 0.9 + (1 - t * t) * (peakY - 0.9);
      this.activateFood(kind, lane, LANE_X[lane], y, centerZ + 4 - i * 2.1);
    }
  }

  private spawnFoodCurve(
    fromLane: number,
    toLane: number,
    startZ: number,
    count: number,
  ): void {
    const kind = ALL_FOOD_KINDS[Math.floor(Math.random() * ALL_FOOD_KINDS.length)];
    for (let i = 0; i < count; i++) {
      const alpha = i / Math.max(1, count - 1);
      const x = THREE.MathUtils.lerp(LANE_X[fromLane], LANE_X[toLane], alpha);
      this.activateFood(kind, toLane, x, 0.95, startZ - i * 3.0);
    }
  }

  private activateFood(kind: FoodKind, lane: number, x: number, y: number, z: number): void {
    // Prefer matching food model from pool
    let f = this.foodsPool.find((item) => !item.active && item.kind === kind);
    if (!f) f = this.foodsPool.find((item) => !item.active);
    if (!f) return;
    f.active = true;
    f.lane = lane;
    f.x = x;
    f.y = y;
    f.z = z;
    f.mesh.position.set(x, y, z);
    f.mesh.visible = true;
  }

  private spawnCoinTrail(lane: number, startZ: number, count: number, y: number): void {
    for (let i = 0; i < count; i++) {
      const c = this.coinsPool.find((item) => !item.active);
      if (!c) return;
      c.active = true;
      c.lane = lane;
      c.x = LANE_X[lane];
      c.y = y;
      c.z = startZ - i * 2.8;
      c.mesh.position.set(c.x, y, c.z);
      c.mesh.visible = true;
    }
  }

  private spawnPowerUp(lane: number, z: number): void {
    const avail = this.powerUpsPool.filter((p) => !p.active);
    if (avail.length === 0) return;
    const p = avail[Math.floor(Math.random() * avail.length)];
    p.active = true;
    p.lane = lane;
    p.x = LANE_X[lane];
    p.y = 1.05;
    p.z = z;
    p.mesh.position.set(p.x, p.y, z);
    p.mesh.visible = true;
  }

  private spawnObstacle(kind: ObstacleKind, lane: number, z: number, extraSpeed: number): void {
    let obs = this.obstaclesPool.find((o) => !o.active && o.kind === kind);
    if (!obs) obs = this.obstaclesPool.find((o) => !o.active);
    if (!obs) return;

    if (obs.world !== this.currentWorld || obs.kind !== kind) {
      this.scene.remove(obs.mesh);
      this.disposeObject(obs.mesh);
      obs.kind = kind;
      obs.world = this.currentWorld;
      obs.mesh = createObstacleModel(kind, this.currentWorld, this.assets);
      this.scene.add(obs.mesh);
    }

    obs.active = true;
    obs.lane = lane;
    obs.x = LANE_X[lane];
    obs.z = z;
    obs.extraSpeed = extraSpeed;
    obs.hitProcessed = false;
    obs.mesh.position.set(obs.x, 0, z);
    obs.mesh.rotation.set(0, 0, 0);
    obs.mesh.visible = true;
  }

  private spawnZoneArch(): void {
    this.archActive = true;
    this.archZ = -124;
    this.archGroup.position.set(0, 0, this.archZ);
    this.archGroup.visible = true;
  }

  private showHeldEatingFood(kind: FoodKind): void {
    this.currentEatingFood = kind;
    this.miaRig.heldFoodSlot.visible = true;
    for (const k of ALL_FOOD_KINDS) {
      const m = this.heldFoodMeshes[k];
      if (m) m.visible = k === kind;
    }
  }

  private hideHeldEatingFood(): void {
    this.currentEatingFood = null;
    this.miaRig.heldFoodSlot.visible = false;
    for (const k of ALL_FOOD_KINDS) {
      const m = this.heldFoodMeshes[k];
      if (m) m.visible = false;
    }
  }

  private updateZoneArch(dz: number, t: number): void {
    if (!this.archActive) return;
    this.archZ += dz;
    this.archGroup.position.z = this.archZ;

    if (this.archZ >= 0) {
      this.archActive = false;
      this.archGroup.visible = false;

      const idx = WORLD_ORDER.indexOf(this.currentWorld);
      const nextWorld = WORLD_ORDER[(idx + 1) % WORLD_ORDER.length];
      this.currentWorld = nextWorld;
      this.visitedWorlds.add(nextWorld);
      this.zonesCrossed += 1;

      this.applyWorldVisuals(nextWorld, false);
      this.rebuildSceneryForWorld(nextWorld);
      audioEngine.switchWorldMusic(nextWorld);
      audioEngine.playLevelFeast();

      // Clear any immediate obstacles right inside the feast celebration zone
      for (const o of this.obstaclesPool) {
        if (o.active && o.z > -48 && o.z < 6) {
          o.active = false;
          o.mesh.visible = false;
        }
      }

      // Mia celebrates entering the new level by EATING the food she collected!
      const snackCount = this.foodsSinceLastZoneCount;
      const bonus = snackCount * 35 + 150;
      this.score += bonus;
      this.chefGap = Math.min(0.95, this.chefGap + 0.16);
      this.invulnTimer = Math.max(this.invulnTimer, 2.5);

      this.feastWorldName = WORLDS[nextWorld].name;
      this.feastBonusPoints = bonus;
      this.feastQueue =
        this.collectedFoodsSinceZone.length > 0
          ? this.collectedFoodsSinceZone.slice(-8)
          : ['pizza', 'donut', 'burger', 'fries', 'iceCream'];
      this.feastQueueIdx = 0;
      this.feastBiteTimer = 0.02;
      this.feastTimer = 2.35;

      // Reset zone collection tracker for the next level stretch
      this.collectedFoodsSinceZone = [];
      this.foodsSinceLastZoneCount = 0;

      this.zoneBannerTimer = 2.4;
      this.callbacks.onZoneBanner(WORLDS[nextWorld].name);
      this.spawnBurst(this.playerX, 1.5, 0, WORLDS[nextWorld].gateColor, 20);
    } else {
      this.archGroup.rotation.z = Math.sin(t * 2) * 0.015;
    }
  }

  private updateFoods(dt: number, dz: number, t: number): void {
    const magnetOn = this.activeTimers.foodMagnet > 0;
    const scoreMult =
      (this.activeTimers.doubleScore > 0 ? 2 : 1) * (this.sugarRushTimer > 0 ? 2 : 1);

    for (const f of this.foodsPool) {
      if (!f.active) continue;
      f.z += dz;

      if (magnetOn && f.z > -20 && f.z < 3) {
        f.x += (this.playerX - f.x) * Math.min(1, dt * 13);
        f.y += (this.playerY + 1.0 - f.y) * Math.min(1, dt * 13);
        f.z += (0 - f.z) * Math.min(1, dt * 8);
      }

      f.mesh.position.set(f.x, f.y + Math.sin(t * 4.5 + f.phase) * 0.16, f.z);
      f.mesh.rotation.y = t * 2.8 + f.phase;

      const dx = Math.abs(f.x - this.playerX);
      const dy = Math.abs(f.y - (this.playerY + 0.95));
      if (dx < 1.15 && Math.abs(f.z) < 1.35 && dy < 1.35) {
        f.active = false;
        f.mesh.visible = false;
        this.foodsCollected += 1;
        this.foodsSinceLastZoneCount += 1;
        this.collectedFoodsSinceZone.push(f.kind);
        if (this.collectedFoodsSinceZone.length > 24) {
          this.collectedFoodsSinceZone.shift();
        }

        this.yumCombo += 1;
        this.yumComboTimer = 2.6;
        if (this.yumCombo > 0 && this.yumCombo % 10 === 0) {
          this.sugarRushTimer = 6.0;
          this.activeEventLabel = 'SUGAR RUSH! 2x Yummy Food Score!';
          this.eventBannerTimer = 2.5;
          audioEngine.playPowerUp();
        }

        const comboMult = 1 + Math.min(4, Math.floor(this.yumCombo / 5)) * 0.25;
        this.score += Math.round(FOOD_LABELS[f.kind].points * scoreMult * comboMult);
        this.chefGap = Math.min(0.95, this.chefGap + 0.014);
        audioEngine.playFoodCollect();
        this.spawnBurst(f.x, f.y, 0, 0xf97316, 6);
        continue;
      }

      if (f.z > 14) {
        f.active = false;
        f.mesh.visible = false;
      }
    }
  }

  private updateCoins(dt: number, dz: number, t: number): void {
    const magnetOn = this.activeTimers.coinMagnet > 0;
    for (const c of this.coinsPool) {
      if (!c.active) continue;
      c.z += dz;

      if (magnetOn && c.z > -20 && c.z < 3) {
        c.x += (this.playerX - c.x) * Math.min(1, dt * 13);
        c.y += (this.playerY + 1.0 - c.y) * Math.min(1, dt * 13);
        c.z += (0 - c.z) * Math.min(1, dt * 8);
      }

      c.mesh.position.set(c.x, c.y + Math.sin(t * 4 + c.phase) * 0.12, c.z);
      c.mesh.rotation.y = t * 4.2 + c.phase;

      const dx = Math.abs(c.x - this.playerX);
      const dy = Math.abs(c.y - (this.playerY + 0.95));
      if (dx < 1.15 && Math.abs(c.z) < 1.35 && dy < 1.3) {
        c.active = false;
        c.mesh.visible = false;
        this.coinsCollected += 1;
        this.score += 15;
        audioEngine.playCoin();
        this.spawnBurst(c.x, c.y, 0, 0xfacc15, 5);
        continue;
      }

      if (c.z > 14) {
        c.active = false;
        c.mesh.visible = false;
      }
    }
  }

  private updatePowerUps(dz: number, t: number): void {
    for (const p of this.powerUpsPool) {
      if (!p.active) continue;
      p.z += dz;
      p.mesh.position.set(p.x, p.y + Math.sin(t * 4.2) * 0.18, p.z);
      p.mesh.rotation.y = t * 2.5;

      if (
        Math.abs(p.x - this.playerX) < 1.2 &&
        Math.abs(p.z) < 1.35 &&
        Math.abs(p.y - (this.playerY + 1.0)) < 1.4
      ) {
        p.active = false;
        p.mesh.visible = false;
        const dur = getPowerUpDuration(this.saveData, p.type);
        this.activeTimers[p.type] = dur;
        this.activeDurations[p.type] = dur;
        this.powerUpsCollected += 1;
        this.activeEventLabel = `${POWER_UPS[p.type].name} Activated!`;
        this.eventBannerTimer = 2.1;
        audioEngine.playPowerUp();
        this.spawnBurst(p.x, p.y, 0, POWER_UPS[p.type].colorNum, 12);
        continue;
      }

      if (p.z > 14) {
        p.active = false;
        p.mesh.visible = false;
      }
    }
  }

  private updateObstacles(dz: number, t: number): void {
    const sliding = this.slideTimer > 0 && this.isGrounded;

    for (const o of this.obstaclesPool) {
      if (!o.active) continue;
      o.z += dz + (o.extraSpeed * dz) / Math.max(10, this.speed);
      o.mesh.position.set(o.x, 0, o.z);

      if (o.kind === 'rollingBarrel' || o.kind === 'cheeseWheel' || o.kind === 'giantBurger') {
        o.mesh.rotation.x += dz * 0.55;
      } else if (o.kind === 'pizzaDough') {
        o.mesh.rotation.y = t * 9;
      }

      if (!o.hitProcessed && Math.abs(o.z) < 1.15 && Math.abs(o.x - this.playerX) < 1.05) {
        let hit = false;
        let heavy = false;

        switch (o.kind) {
          case 'table':
          case 'chair':
          case 'trashBin':
          case 'roadBarrier':
          case 'deliveryBox':
          case 'rollingBarrel':
          case 'pizzaDough':
            hit = this.playerY < 1.05;
            break;
          case 'streetSign':
          case 'counterSlide':
            hit = !sliding && this.playerY < 2.25;
            break;
          case 'scooter':
          case 'foodCart':
          case 'parkedCar':
          case 'giantBurger':
          case 'cheeseWheel':
            hit = this.playerY < 2.15;
            heavy = true;
            break;
        }

        if (hit) {
          o.hitProcessed = true;
          this.handleObstacleHit(o, heavy);
        }
      }

      if (o.z > 14) {
        o.active = false;
        o.mesh.visible = false;
      }
    }
  }

  private handleObstacleHit(obs: ObstacleEntity, heavy: boolean): void {
    // Speed boost smashes right through!
    if (this.activeTimers.speedBoost > 0) {
      obs.active = false;
      obs.mesh.visible = false;
      this.spawnBurst(obs.x, 1.0, 0, 0xef4444, 14);
      this.camShake = 0.45;
      audioEngine.playCrash();
      return;
    }

    if (this.invulnTimer > 0) return;

    // Bubble Shield absorbs hit & shoves Chef Bruno back!
    if (this.activeTimers.shield > 0) {
      this.activeTimers.shield = 0;
      this.invulnTimer = 1.2;
      this.chefGap = Math.min(1.0, this.chefGap + 0.35);
      obs.active = false;
      obs.mesh.visible = false;
      this.camShake = 0.55;
      audioEngine.playShieldBreak();
      this.spawnBurst(this.playerX, 1.1, 0, 0x22d3ee, 16);
      return;
    }

    this.camShake = 0.85;

    // Heavy collision or Chef Bruno right behind Mia => Catch Sequence!
    if (heavy || this.chefGap <= 0.34) {
      audioEngine.playCrash();
      audioEngine.playChefShout();
      this.spawnBurst(this.playerX, 1.0, 0, 0xef4444, 18);
      this.phase = 'catching';
      this.catchTimer = 1.25;
      audioEngine.stopMusic();
      return;
    }

    // Mia stumbles — Chef Bruno surges dangerously close!
    this.chefGap = Math.max(0.18, this.chefGap - 0.42);
    this.stumbleTimer = 0.75;
    this.invulnTimer = 1.0;
    audioEngine.playCrash();
    audioEngine.playChefShout();
    this.spawnBurst(this.playerX, 0.9, 0, 0xf97316, 10);
  }

  private finishGameOver(): void {
    this.phase = 'gameover';
    this.callbacks.onZoneBanner(null);
    this.callbacks.onGameOver({
      score: Math.floor(this.score),
      foodsCollected: this.foodsCollected,
      coinsCollected: this.coinsCollected,
      distance: Math.floor(this.distance),
      powerUpsCollected: this.powerUpsCollected,
      zonesCrossed: this.zonesCrossed,
      bananaSlips: this.bananaSlips,
      visitedWorlds: Array.from(this.visitedWorlds),
    });
  }

  private spawnBurst(x: number, y: number, z: number, color: number, count: number): void {
    if (!this.saveData.settings.particlesEnabled) return;
    let spawned = 0;
    for (const p of this.particlesPool) {
      if (p.active) continue;
      p.active = true;
      p.life = 0.42;
      p.maxLife = 0.42;
      p.vx = (Math.random() - 0.5) * 7.5;
      p.vy = 2 + Math.random() * 5;
      p.vz = (Math.random() - 0.5) * 6;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(1);
      (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(color);
      p.mesh.visible = true;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particlesPool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 14 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(Math.max(0.1, p.life / p.maxLife));
    }
  }

  private emitHud(): void {
    const activePowerUps: ActivePowerUpState[] = [];
    (Object.keys(this.activeTimers) as PowerUpType[]).forEach((t) => {
      if (this.activeTimers[t] > 0) {
        activePowerUps.push({
          type: t,
          remaining: this.activeTimers[t],
          duration: this.activeDurations[t],
        });
      }
    });

    this.callbacks.onHudUpdate({
      score: Math.floor(this.score),
      foods: this.foodsCollected,
      coins: this.coinsCollected,
      distance: Math.floor(this.distance),
      speed: Math.round(this.speed),
      worldId: this.currentWorld,
      chefProximity: Math.max(0, Math.min(1, 1 - this.chefGap)),
      chefSlipping: this.chefSlippingTimer > 0,
      activePowerUps,
      nextZoneMeters: Math.max(0, Math.ceil(this.nextZoneAt - this.distance)),
      activeEventLabel: this.activeEventLabel,
      yumCombo: this.yumCombo,
      sugarRushActive: this.sugarRushTimer > 0,
      feastSummary:
        this.feastTimer > 0
          ? {
              worldName: this.feastWorldName,
              count: this.feastQueue.length,
              bonusPoints: this.feastBonusPoints,
              currentEatingFood: this.currentEatingFood,
            }
          : null,
    });
  }

  private disposeObject(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry?.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material?.dispose();
        }
      }
    });
  }

  public dispose(): void {
    this.disposed = true;
    if (this.frameId) window.cancelAnimationFrame(this.frameId);
    audioEngine.stopMusic();
    this.cleanupListeners.forEach((fn) => fn());
    this.cleanupListeners = [];

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });

    Object.values(this.trackTextures).forEach((t) => t?.dispose());
    this.assets?.shadowTex.dispose();
    this.assets?.crateTex.dispose();
    this.assets?.checkeredTex.dispose();
    this.assets?.hazardTex.dispose();
    this.assets?.archTex.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
