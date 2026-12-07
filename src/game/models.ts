import * as THREE from 'three';
import {
  AccessoryConfig,
  FoodKind,
  ObstacleKind,
  OutfitConfig,
  PowerUpType,
  SneakerConfig,
  WorldId,
} from './types';

export interface MiaRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  head: THREE.Group;
  ponytail: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  heldFoodSlot: THREE.Group;
  sugarTrailRing: THREE.Mesh;
  shieldMesh: THREE.Mesh;
  magnetRing: THREE.Mesh;
  sneakerGlowL: THREE.Mesh;
  sneakerGlowR: THREE.Mesh;
  shadowMesh: THREE.Mesh;
}

export interface ChefBrunoRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  shadowMesh: THREE.Mesh;
}

export interface SharedAssets {
  shadowTex: THREE.CanvasTexture;
  crateTex: THREE.CanvasTexture;
  checkeredTex: THREE.CanvasTexture;
  hazardTex: THREE.CanvasTexture;
  archTex: THREE.CanvasTexture;
}

/**
 * MIA — Cute, expressive cartoon girl with flowing ponytail, hoodie jacket, trousers, sneakers & accessory.
 */
export function createMiaRig(
  outfit: OutfitConfig,
  sneaker: SneakerConfig,
  accessory: AccessoryConfig,
  shadowTex: THREE.CanvasTexture,
): MiaRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.92;
  root.add(bodyGroup);

  const jacketMat = new THREE.MeshStandardMaterial({
    color: outfit.jacketColor,
    roughness: 0.48,
    metalness: 0.08,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: outfit.pantsColor,
    roughness: 0.65,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: outfit.accentColor,
    roughness: 0.35,
    metalness: 0.25,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: outfit.hairColor,
    roughness: 0.55,
    metalness: 0.08,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf6c9a6,
    roughness: 0.6,
    metalness: 0.02,
  });
  const sneakerMat = new THREE.MeshStandardMaterial({
    color: sneaker.color,
    roughness: 0.4,
    metalness: 0.2,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: sneaker.soleColor,
    roughness: 0.35,
  });

  // Hoodie torso + fluffy hood collar
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.31, 0.7, 12), jacketMat);
  torso.position.y = 0.32;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.09, 8, 16), jacketMat);
  hoodCollar.rotation.x = Math.PI / 2 + 0.2;
  hoodCollar.position.set(0, 0.66, 0.05);
  bodyGroup.add(hoodCollar);

  const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.6, 0.04), accentMat);
  zipper.position.set(0, 0.3, -0.27);
  bodyGroup.add(zipper);

  // Hoodie drawstrings + cozy front pocket
  const stringMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const sx of [-0.075, 0.075]) {
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 6), stringMat);
    str.position.set(sx, 0.48, -0.28);
    str.rotation.z = sx < 0 ? 0.08 : -0.08;
    bodyGroup.add(str);
  }
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.08), jacketMat);
  pocket.position.set(0, 0.12, -0.28);
  bodyGroup.add(pocket);

  // Cute backpack / snack pouch
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.16), accentMat);
  pouch.position.set(0, 0.32, 0.25);
  bodyGroup.add(pouch);

  // Held Food Slot (used when Mia eats collected treats on entering a new level!)
  const heldFoodSlot = new THREE.Group();
  heldFoodSlot.position.set(0, 0.72, -0.46);
  heldFoodSlot.visible = false;
  bodyGroup.add(heldFoodSlot);

  // Head + Expressive Cartoon Face
  const head = new THREE.Group();
  head.position.y = 0.92;
  bodyGroup.add(head);

  const faceSphere = new THREE.Mesh(new THREE.SphereGeometry(0.265, 16, 16), skinMat);
  faceSphere.castShadow = true;
  head.add(faceSphere);

  // Big bright cartoon eyes with white sparkles + rosy cheeks + cheerful smile
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
  for (const sx of [-0.095, 0.095]) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), eyeWhiteMat);
    ew.position.set(sx, 0.03, -0.23);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), pupilMat);
    pu.position.set(sx, 0.03, -0.268);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), eyeWhiteMat);
    glint.position.set(sx + 0.015, 0.05, -0.295);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), cheekMat);
    cheek.scale.set(1.25, 0.72, 0.5);
    cheek.position.set(sx * 1.45, -0.05, -0.22);
    head.add(ew, pu, glint, cheek);
  }
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.018, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xbe123c }),
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.07, -0.245);
  head.add(smile);

  // Hair cap + lush flowing curly ponytail!
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.set(0, 0.03, 0.03);
  hairCap.rotation.x = 0.25;
  head.add(hairCap);

  const ponytail = new THREE.Group();
  ponytail.position.set(0, 0.08, 0.24);
  head.add(ponytail);
  const puff1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), hairMat);
  puff1.position.set(0, -0.02, 0.08);
  const puff2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), hairMat);
  puff2.position.set(-0.04, -0.1, 0.2);
  const puff3 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 10), hairMat);
  puff3.position.set(0.02, -0.18, 0.24);
  puff3.rotation.x = 0.92;
  ponytail.add(puff1, puff2, puff3);

  // Equippable Accessory on Mia's Head
  const accMat = new THREE.MeshStandardMaterial({
    color: accessory.color,
    roughness: 0.3,
    metalness: 0.45,
  });
  if (accessory.id === 'pinkHeadphones') {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 20, Math.PI), accMat);
    band.position.y = 0.05;
    for (const sx of [-0.28, 0.28]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), accMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(sx, 0.02, 0);
      head.add(cup);
    }
    head.add(band);
  } else if (accessory.id === 'sprinkleBow') {
    const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 6), accMat);
    bowL.rotation.z = -Math.PI / 2;
    bowL.position.set(-0.11, 0.16, 0.22);
    const bowR = bowL.clone();
    bowR.rotation.z = Math.PI / 2;
    bowR.position.set(0.11, 0.16, 0.22);
    head.add(bowL, bowR);
  } else if (accessory.id === 'starShades') {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.06), accMat);
    visor.position.set(0, 0.04, -0.27);
    head.add(visor);
  } else {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.15, 6), accMat);
    crown.position.set(0, 0.31, 0);
    head.add(crown);
  }

  // Arms
  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.34, 0.54, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.44, 10), jacketMat);
    sleeve.position.y = -0.2;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat);
    hand.position.y = -0.45;
    pivot.add(sleeve, hand);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs + Colourful Sneakers
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.15, -0.06, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.54, 10), pantsMat);
    leg.position.y = -0.26;
    leg.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.34), sneakerMat);
    shoe.position.set(0, -0.58, -0.05);
    shoe.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.36), soleMat);
    sole.position.set(0, -0.66, -0.05);
    const glow = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.035, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xec4899 }),
    );
    glow.rotation.x = Math.PI / 2;
    glow.position.set(0, -0.66, -0.05);
    glow.visible = false;
    pivot.add(leg, shoe, sole, glow);
    bodyGroup.add(pivot);
    return { pivot, glow };
  };
  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  // Bubble Shield & Magnet Rings
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 16, 16),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.32,
      wireframe: true,
    }),
  );
  shieldMesh.position.y = 0.32;
  shieldMesh.visible = false;
  bodyGroup.add(shieldMesh);

  const magnetRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.045, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 }),
  );
  magnetRing.rotation.x = Math.PI / 2;
  magnetRing.position.y = 0.24;
  magnetRing.visible = false;
  bodyGroup.add(magnetRing);

  const sugarTrailRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.06, 0.05, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.9 }),
  );
  sugarTrailRing.rotation.x = Math.PI / 2;
  sugarTrailRing.position.y = 0.1;
  sugarTrailRing.visible = false;
  bodyGroup.add(sugarTrailRing);

  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.3),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    }),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  root.add(shadowMesh);

  return {
    root,
    bodyGroup,
    head,
    ponytail,
    leftArm,
    rightArm,
    leftLeg: legL.pivot,
    rightLeg: legR.pivot,
    heldFoodSlot,
    sugarTrailRing,
    shieldMesh,
    magnetRing,
    sneakerGlowL: legL.glow,
    sneakerGlowR: legR.glow,
    shadowMesh,
  };
}

/**
 * CHEF BRUNO — Funny, slightly chubby cartoon chef with tall white toque hat,
 * moustache, red tie, double-breasted uniform, and giant wooden cooking spoon!
 */
export function createChefBrunoRig(shadowTex: THREE.CanvasTexture): ChefBrunoRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 1.05;
  root.add(bodyGroup);

  const whiteCoatMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.55,
    metalness: 0.05,
  });
  const apronMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.65,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.4,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf6be98,
    roughness: 0.6,
  });
  const brownMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    roughness: 0.75,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xb4692e,
    roughness: 0.65,
  });

  // Plump rounded chef belly!
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 14), whiteCoatMat);
  belly.scale.set(1.08, 1.15, 0.96);
  belly.position.y = 0.34;
  belly.castShadow = true;
  bodyGroup.add(belly);

  // Double-breasted brown buttons
  for (let row = 0; row < 3; row++) {
    for (const sx of [-0.14, 0.14]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), brownMat);
      btn.position.set(sx, 0.56 - row * 0.18, -0.5);
      bodyGroup.add(btn);
    }
  }

  // Red chef necktie
  const tie = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 6), redMat);
  tie.rotation.x = Math.PI;
  tie.position.set(0, 0.78, -0.42);
  bodyGroup.add(tie);

  // Apron wrap
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.6, 0.42, 14), apronMat);
  apron.position.y = 0.02;
  bodyGroup.add(apron);

  // Round jolly/angry Head
  const head = new THREE.Group();
  head.position.set(0, 1.12, -0.05);
  bodyGroup.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), skinMat);
  skull.castShadow = true;
  head.add(skull);

  // Rosy nose & cheeks
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.5 }),
  );
  nose.position.set(0, 0.0, -0.36);
  head.add(nose);

  // Big bushy moustache!
  for (const sx of [-0.13, 0.13]) {
    const stache = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), brownMat);
    stache.scale.set(1.5, 0.7, 0.7);
    stache.rotation.z = sx < 0 ? 0.25 : -0.25;
    stache.position.set(sx, -0.08, -0.32);
    head.add(stache);
  }

  // Angry furrowed eyes & brows
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  for (const sx of [-0.12, 0.12]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
    eye.position.set(sx, 0.08, -0.32);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.04, 0.05), brownMat);
    brow.position.set(sx, 0.15, -0.33);
    brow.rotation.z = sx < 0 ? -0.35 : 0.35;
    head.add(eye, brow);
  }

  // Tall puffy Chef Toque Hat!
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 14), whiteCoatMat);
  hatBand.position.y = 0.34;
  const hatPuff = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), whiteCoatMat);
  hatPuff.scale.set(1.08, 0.78, 1.08);
  hatPuff.position.y = 0.62;
  hatPuff.castShadow = true;
  head.add(hatBand, hatPuff);

  // Left Arm + small wooden spatula (matching reference chef!)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.58, 0.62, 0);
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.52, 10), whiteCoatMat);
  armL.position.y = -0.24;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), skinMat);
  handL.position.y = -0.52;
  const spatGroup = new THREE.Group();
  spatGroup.position.set(-0.04, -0.52, -0.1);
  spatGroup.rotation.x = -0.7;
  const spatStick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6), woodMat);
  spatStick.position.y = 0.14;
  const spatBlade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.03), woodMat);
  spatBlade.position.y = 0.38;
  spatGroup.add(spatStick, spatBlade);
  leftArm.add(armL, handL, spatGroup);
  bodyGroup.add(leftArm);

  // Right Arm + GIANT WOODEN COOKING SPOON!
  const rightArm = new THREE.Group();
  rightArm.position.set(0.58, 0.62, 0);
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.52, 10), whiteCoatMat);
  armR.position.y = -0.24;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), skinMat);
  handR.position.y = -0.52;

  const spoonGroup = new THREE.Group();
  spoonGroup.position.set(0.05, -0.52, -0.15);
  spoonGroup.rotation.x = -0.85;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.25, 8), woodMat);
  handle.position.y = 0.45;
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), woodMat);
  bowl.scale.set(0.9, 1.35, 0.35);
  bowl.position.y = 1.18;
  spoonGroup.add(handle, bowl);
  rightArm.add(armR, handR, spoonGroup);
  bodyGroup.add(rightArm);

  // Legs
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.24, -0.18, 0);
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.13, 0.52, 10),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 }),
    );
    leg.position.y = -0.26;
    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.18, 0.38),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 }),
    );
    shoe.position.set(0, -0.56, -0.06);
    pivot.add(leg, shoe);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  const shadowMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.02;
  root.add(shadowMesh);

  return {
    root,
    bodyGroup,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    shadowMesh,
  };
}

/**
 * 10 super-glossy, colourful, chunky, irresistible 3D food collectible models!
 */
export function createFoodModel(kind: FoodKind): THREE.Group {
  const group = new THREE.Group();

  if (kind === 'pizza') {
    const cheeseMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22 });
    const crustMat = new THREE.MeshStandardMaterial({ color: 0xe69a38, roughness: 0.5 });
    const pepMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28 });
    const herbMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const slice = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.82, 3), cheeseMat);
    slice.rotation.x = Math.PI / 2;
    slice.scale.set(1, 1, 0.26);
    const crust = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.84, 10), crustMat);
    crust.rotation.z = Math.PI / 2;
    crust.position.set(0, 0.34, 0);
    // Melty cheese drips hanging off tip!
    for (const dx of [-0.08, 0.08]) {
      const drip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), cheeseMat);
      drip.scale.set(0.8, 1.5, 0.8);
      drip.position.set(dx, -0.34, 0.03);
      group.add(drip);
    }
    for (const [px, py] of [
      [-0.14, 0.13],
      [0.14, 0.07],
      [0, -0.15],
    ]) {
      const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 10), pepMat);
      pep.rotation.x = Math.PI / 2;
      pep.position.set(px, py, 0.08);
      group.add(pep);
    }
    for (const [hx, hy] of [
      [0.05, 0.18],
      [-0.08, -0.03],
      [0.09, -0.1],
    ]) {
      const herb = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), herbMat);
      herb.position.set(hx, hy, 0.09);
      group.add(herb);
    }
    group.add(slice, crust);
  } else if (kind === 'burger') {
    const bunMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 });
    const pattyMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.55 });
    const lettuceMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.35 });
    const tomatoMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 });
    const cheeseMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2 });
    const seedMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.38, 0.15, 14), bunMat);
    bot.position.y = -0.2;
    const tomato = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.06, 14), tomatoMat);
    tomato.position.y = -0.1;
    const patty = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 14), pattyMat);
    patty.position.y = -0.01;
    const cheese = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.055, 0.68), cheeseMat);
    cheese.rotation.y = 0.45;
    cheese.position.y = 0.07;
    const lettuce = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.07, 10), lettuceMat);
    lettuce.position.y = 0.12;
    const top = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      bunMat,
    );
    top.position.y = 0.15;
    for (const [sx, sz] of [
      [-0.14, -0.14],
      [0.14, -0.12],
      [0, -0.24],
      [-0.1, 0.12],
      [0.12, 0.14],
    ]) {
      const seed = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), seedMat);
      seed.position.set(sx, 0.48, sz);
      group.add(seed);
    }
    group.add(bot, tomato, patty, cheese, lettuce, top);
  } else if (kind === 'fries') {
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28 });
    const fryMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    const eyeWMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const cup = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.52, 0.26), boxMat);
    cup.position.y = -0.1;
    group.add(cup);
    // Cute kawaii eyes on fries box!
    for (const ex of [-0.11, 0.11]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), eyeWMat);
      ew.position.set(ex, -0.06, 0.14);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), pupilMat);
      ep.position.set(ex, -0.06, 0.185);
      group.add(ew, ep);
    }
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.05, 0.016, 6, 10, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.15, 0.14);
    group.add(smile);

    for (let i = -2; i <= 2; i++) {
      const fry = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.48, 0.085), fryMat);
      fry.position.set(i * 0.09, 0.24 + (Math.abs(i) % 2) * 0.06, (i % 2) * 0.04);
      fry.rotation.z = -i * 0.09;
      group.add(fry);
    }
  } else if (kind === 'donut') {
    const doughMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
    const icingMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.18 });
    const base = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.17, 12, 20), doughMat);
    const icing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.16, 12, 20), icingMat);
    icing.position.z = 0.035;
    const spColors = [0x22d3ee, 0xfacc15, 0x4ade80, 0xffffff, 0xef4444];
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.035, 0.035),
        new THREE.MeshBasicMaterial({ color: spColors[i % spColors.length] }),
      );
      const a = (i * Math.PI * 2) / 8;
      sp.position.set(Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0.19);
      sp.rotation.z = a + 0.5;
      group.add(sp);
    }
    group.add(base, icing);
  } else if (kind === 'iceCream') {
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
    const scoopMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.2 });
    const cherryMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.18 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.68, 12), coneMat);
    cone.rotation.x = Math.PI;
    cone.position.y = -0.22;
    const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 12), scoopMat);
    s1.position.y = 0.16;
    const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), scoopMat);
    s2.position.y = 0.4;
    const s3 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 10), scoopMat);
    s3.position.y = 0.58;
    const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), cherryMat);
    cherry.position.y = 0.7;
    group.add(cone, s1, s2, s3, cherry);
  } else if (kind === 'milkshake') {
    const cupMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.2 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32 });
    const strawMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const berryMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.2 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.64, 14), cupMat);
    cup.position.y = -0.1;
    const cream = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), creamMat);
    cream.position.y = 0.25;
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), berryMat);
    berry.position.set(-0.08, 0.48, 0.06);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 8), strawMat);
    straw.position.set(0.14, 0.5, 0);
    straw.rotation.z = -0.25;
    // Cute eyes on shake cup!
    const eyeM = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const ex of [-0.09, 0.09]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeM);
      e.position.set(ex, -0.04, 0.26);
      group.add(e);
    }
    group.add(cup, cream, berry, straw);
  } else if (kind === 'hotdog') {
    const bunMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.42 });
    const dogMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.28 });
    const mustardMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const bun = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.58, 6, 12), bunMat);
    bun.rotation.z = Math.PI / 2;
    const sausage = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.72, 6, 12), dogMat);
    sausage.rotation.z = Math.PI / 2;
    sausage.position.y = 0.1;
    const mustard = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.045, 0.055), mustardMat);
    mustard.position.y = 0.23;
    group.add(bun, sausage, mustard);
  } else if (kind === 'cupcake') {
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 });
    const frostMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.22 });
    const cherryMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.18 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.38, 12), wrapMat);
    base.position.y = -0.14;
    const frost = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.45, 12), frostMat);
    frost.position.y = 0.22;
    const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), cherryMat);
    cherry.position.y = 0.48;
    group.add(base, frost, cherry);
  } else if (kind === 'chocolate') {
    const foilMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 });
    const chocMat = new THREE.MeshStandardMaterial({ color: 0x5c2e14, roughness: 0.3 });
    const wrap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.15), foilMat);
    wrap.position.y = -0.18;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.12), chocMat);
    bar.position.y = 0.17;
    group.add(wrap, bar);
  } else {
    // cookie
    const doughMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 });
    const chipMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.3 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.13, 16), doughMat);
    disc.rotation.x = Math.PI / 2;
    group.add(disc);
    for (const [cx, cy] of [
      [-0.14, 0.12],
      [0.15, 0.14],
      [0, -0.02],
      [-0.12, -0.16],
      [0.14, -0.12],
    ]) {
      const chip = new THREE.Mesh(new THREE.SphereGeometry(0.068, 6, 6), chipMat);
      chip.position.set(cx, cy, 0.065);
      group.add(chip);
    }
  }

  group.scale.setScalar(1.22);
  return group;
}

/**
 * Spinning Golden Coin collectible (Shop currency).
 */
export function createCoinModel(): THREE.Group {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x92400e,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.92,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    roughness: 0.15,
    metalness: 0.95,
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.11, 18), goldMat);
  disc.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.05, 8, 22), rimMat);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), rimMat);
  star.scale.set(1, 1, 0.55);
  group.add(disc, rim, star);
  return group;
}

/**
 * Composite 3D power-up collectibles.
 */
export function createPowerUpModel(type: PowerUpType): THREE.Group {
  const group = new THREE.Group();
  const auraColor =
    type === 'foodMagnet'
      ? 0xf97316
      : type === 'coinMagnet'
        ? 0xeab308
        : type === 'superSneakers'
          ? 0xec4899
          : type === 'shield'
            ? 0x06b6d4
            : type === 'doubleScore'
              ? 0xa855f7
              : 0xef4444;

  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.045, 8, 24),
    new THREE.MeshBasicMaterial({ color: auraColor }),
  );
  group.add(aura);

  const mainMat = new THREE.MeshStandardMaterial({
    color: auraColor,
    emissive: auraColor,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.55,
  });

  if (type === 'foodMagnet' || type === 'coinMagnet') {
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.2,
      metalness: 0.85,
    });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 10, 18, Math.PI), mainMat);
    arch.position.y = 0.05;
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.3, 10), tipMat);
    armL.position.set(-0.34, -0.1, 0);
    const armR = armL.clone();
    armR.position.set(0.34, -0.1, 0);
    group.add(arch, armL, armR);
  } else if (type === 'superSneakers') {
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.65), mainMat);
    const wingL = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.12, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    wingL.position.set(-0.28, 0.12, 0.1);
    wingL.rotation.z = 0.4;
    const wingR = wingL.clone();
    wingR.position.set(0.28, 0.12, 0.1);
    wingR.rotation.z = -0.4;
    group.add(shoe, wingL, wingR);
  } else if (type === 'shield') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), mainMat);
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.05, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    band.rotation.x = Math.PI / 3;
    group.add(core, band);
  } else if (type === 'doubleScore') {
    const star1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), mainMat);
    star1.position.x = -0.16;
    const star2 = star1.clone();
    star2.position.x = 0.16;
    group.add(star1, star2);
  } else {
    // Chili speed boost
    const chili = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 10), mainMat);
    chili.rotation.z = -0.4;
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: 0x22c55e }),
    );
    stem.position.set(-0.14, 0.34, 0);
    group.add(chili, stem);
  }

  return group;
}

/**
 * 14 Food-street themed obstacles and special event rolling props grounded at y = 0.
 */
export function createObstacleModel(
  kind: ObstacleKind,
  world: WorldId,
  assets: SharedAssets,
): THREE.Group {
  const group = new THREE.Group();

  if (kind === 'table') {
    const clothMat = new THREE.MeshStandardMaterial({
      map: assets.checkeredTex,
      roughness: 0.65,
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.95, 10), woodMat);
    leg.position.y = 0.475;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.1, 12), woodMat);
    base.position.y = 0.05;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.96, 0.18, 16), clothMat);
    top.position.y = 0.98;
    top.castShadow = true;
    const ketchup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444 }),
    );
    ketchup.position.set(0.2, 1.2, 0);
    group.add(leg, base, top, ketchup);
  } else if (kind === 'chair') {
    const chairMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.95), chairMat);
    seat.position.y = 0.62;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.14), chairMat);
    back.position.set(0, 1.0, -0.4);
    for (const sx of [-0.46, 0.46]) {
      for (const sz of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 6), chairMat);
        leg.position.set(sx, 0.31, sz);
        group.add(leg);
      }
    }
    group.add(seat, back);
  } else if (kind === 'trashBin') {
    const binMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.4,
      metalness: 0.75,
    });
    const lidMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.48, 1.15, 14), binMat);
    body.position.y = 0.575;
    body.castShadow = true;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.16, 14), lidMat);
    lid.position.y = 1.22;
    group.add(body, lid);
  } else if (kind === 'deliveryBox') {
    const boxMat = new THREE.MeshStandardMaterial({ map: assets.crateTex, roughness: 0.75 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.1, 1.45), boxMat);
    b1.position.y = 0.55;
    b1.castShadow = true;
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.6, 0.95), boxMat);
    b2.position.set(0.15, 1.38, 0);
    b2.rotation.y = 0.25;
    group.add(b1, b2);
  } else if (kind === 'roadBarrier') {
    const barMat = new THREE.MeshStandardMaterial({ map: assets.hazardTex, roughness: 0.45 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.58, 0.32), barMat);
    plank.position.y = 0.96;
    plank.castShadow = true;
    group.add(plank);
    for (const sx of [-0.85, 0.85]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 0.38), legMat);
      post.position.set(sx, 0.625, 0);
      group.add(post);
    }
  } else if (kind === 'streetSign') {
    // Low hanging street sign to SLIDE underneath
    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 });
    const signMat = new THREE.MeshStandardMaterial({
      color: world === 'candyTown' ? 0xec4899 : 0xf97316,
      roughness: 0.35,
    });
    for (const sx of [-1.05, 1.05]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.1, 10), postMat);
      col.position.set(sx, 1.55, 0);
      group.add(col);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.35, 0.24), signMat);
    board.position.y = 2.04;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.16, 0.28), new THREE.MeshStandardMaterial({ map: assets.hazardTex }));
    stripe.position.y = 1.36;
    group.add(board, stripe);
  } else if (kind === 'scooter') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, metalness: 0.4 });
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 1.85), bodyMat);
    chassis.position.y = 0.55;
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.68, 0.75), boxMat);
    cargo.position.set(0, 1.12, -0.55);
    const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.1), wheelMat);
    handlebar.position.set(0, 1.25, 0.65);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.75, 8), bodyMat);
    stem.position.set(0, 0.9, 0.65);
    for (const sz of [-0.65, 0.65]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 12), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(0, 0.28, sz);
      group.add(w);
    }
    group.add(chassis, cargo, handlebar, stem);
  } else if (kind === 'foodCart') {
    const cartMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 });
    const roofMat = new THREE.MeshStandardMaterial({ map: assets.checkeredTex, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.25, 2.5), cartMat);
    body.position.y = 0.85;
    body.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.26, 2.75), roofMat);
    roof.position.y = 2.45;
    for (const sx of [-0.85, 0.85]) {
      for (const sz of [-1.1, 1.1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 6), cartMat);
        pole.position.set(sx, 1.9, sz);
        group.add(pole);
      }
    }
    group.add(body, roof);
  } else if (kind === 'parkedCar') {
    const carMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.28, metalness: 0.6 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, metalness: 0.8 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.82, 3.6), carMat);
    body.position.y = 0.66;
    body.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 1.9), glassMat);
    cabin.position.set(0, 1.36, 0);
    for (const sx of [-0.95, 0.95]) {
      for (const sz of [-1.1, 1.1]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12), wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(sx, 0.36, sz);
        group.add(w);
      }
    }
    group.add(body, cabin);
  } else if (kind === 'rollingBarrel') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.5, 14), woodMat);
    cyl.rotation.z = Math.PI / 2;
    cyl.position.y = 0.75;
    for (const sx of [-0.45, 0.45]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.05, 6, 16), bandMat);
      band.rotation.y = Math.PI / 2;
      band.position.set(sx, 0.75, 0);
      group.add(band);
    }
    group.add(cyl);
  } else if (kind === 'pizzaDough') {
    const doughMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.7 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.25, 16), doughMat);
    disc.rotation.z = Math.PI / 2;
    disc.position.y = 0.9;
    group.add(disc);
  } else if (kind === 'giantBurger') {
    const burger = createFoodModel('burger');
    burger.scale.setScalar(2.65);
    burger.position.y = 1.15;
    group.add(burger);
  } else if (kind === 'cheeseWheel') {
    const cheeseMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.75, 18), cheeseMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.y = 1.15;
    group.add(wheel);
  } else {
    // counterSlide: Long glossy counter arch to slide underneath or past!
    const counterMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
    const topMat = new THREE.MeshStandardMaterial({ map: assets.checkeredTex, roughness: 0.5 });
    for (const sx of [-1.05, 1.05]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, 3.8), counterMat);
      leg.position.set(sx, 1.1, 0);
      group.add(leg);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 4.0), topMat);
    bridge.position.y = 1.62;
    group.add(bridge);
  }

  return group;
}

/**
 * Colourful side storefronts & environment props for each of the 5 worlds.
 */
export function createSceneryProp(world: WorldId, variant: number): THREE.Group {
  const group = new THREE.Group();

  if (world === 'foodStreet' || world === 'cityMarket') {
    const palette = [0xef4444, 0xf59e0b, 0x3b82f6, 0x10b981, 0xec4899];
    const h = 6.5 + (variant % 3) * 2.2;
    const bColor = palette[variant % palette.length];
    const bMat = new THREE.MeshStandardMaterial({ color: bColor, roughness: 0.65 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
    const awningMat = new THREE.MeshStandardMaterial({
      color: variant % 2 === 0 ? 0xffffff : 0xfacc15,
      roughness: 0.45,
    });
    const building = new THREE.Mesh(new THREE.BoxGeometry(3.6, h, 4.2), bMat);
    building.position.y = h / 2;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.45, 3.6), awningMat);
    awning.position.set(0, 2.5, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.4, 4.4), trimMat);
    roof.position.y = h + 0.2;
    group.add(building, awning, roof);

    // Giant rooftop food sign prop!
    const roofSigns: FoodKind[] = ['donut', 'pizza', 'burger', 'iceCream', 'cupcake'];
    const rooftopSign = createFoodModel(roofSigns[variant % roofSigns.length]);
    rooftopSign.scale.setScalar(2.2);
    rooftopSign.position.set(0, h + 1.5, 0);
    group.add(rooftopSign);
  } else if (world === 'beachside') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.4, 5.4, 8), trunkMat);
    trunk.position.y = 2.7;
    trunk.rotation.z = 0.08;
    group.add(trunk);
    for (let i = 0; i < 5; i++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.0, 5), leafMat);
      const a = (i * Math.PI * 2) / 5;
      frond.position.set(Math.cos(a) * 1.0, 5.2, Math.sin(a) * 1.0);
      frond.rotation.z = -Math.cos(a) * 1.1;
      frond.rotation.x = Math.sin(a) * 1.1;
      group.add(frond);
    }
  } else if (world === 'candyTown') {
    const stickMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    const candyColor = variant % 2 === 0 ? 0xf472b6 : 0x38bdf8;
    const candyMat = new THREE.MeshStandardMaterial({ color: candyColor, roughness: 0.25 });
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.8, 10), stickMat);
    stick.position.y = 2.4;
    const swirl = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.45, 18), candyMat);
    swirl.rotation.x = Math.PI / 2;
    swirl.position.y = 5.2;
    group.add(stick, swirl);
  } else {
    // Night Food Festival neon stalls & lanterns
    const boothMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });
    const glowMat = new THREE.MeshBasicMaterial({
      color: variant % 2 === 0 ? 0xfacc15 : 0xf43f5e,
    });
    const booth = new THREE.Mesh(new THREE.BoxGeometry(3.5, 4.4, 3.8), boothMat);
    booth.position.y = 2.2;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.6, 3.9), glowMat);
    sign.position.y = 4.5;
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), glowMat);
    lantern.position.y = 6.2;
    group.add(booth, sign, lantern);
  }

  return group;
}

/**
 * Festive street archway separating City Zones seamlessly.
 */
export function createZoneArchModel(archTex: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.6,
  });

  for (const sx of [-4.2, 4.2]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 5.6, 12), postMat);
    pillar.position.set(sx, 2.8, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 12), glowMat);
    bulb.position.set(sx, 5.9, 0);
    group.add(pillar, bulb);
  }

  const banner = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.1, 0.6), glowMat);
  banner.position.y = 5.4;
  banner.name = 'zoneBanner';

  const curtain = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 4.8),
    new THREE.MeshBasicMaterial({
      map: archTex,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  curtain.position.set(0, 2.6, 0);

  group.add(banner, curtain);
  return group;
}
