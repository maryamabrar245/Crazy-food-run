export type WorldId =
  | 'foodStreet'
  | 'cityMarket'
  | 'beachside'
  | 'candyTown'
  | 'nightFestival';

export type OutfitId =
  | 'pinkHoodie'
  | 'neonRoller'
  | 'candyBaker'
  | 'beachSurfer'
  | 'festivalStar';

export type SneakerId = 'classicKicks' | 'turboSprings' | 'candySkates' | 'goldenRunners';

export type AccessoryId = 'pinkHeadphones' | 'sprinkleBow' | 'starShades' | 'chefCrown';

export type FoodKind =
  | 'pizza'
  | 'burger'
  | 'fries'
  | 'donut'
  | 'iceCream'
  | 'milkshake'
  | 'hotdog'
  | 'cupcake'
  | 'chocolate'
  | 'cookie';

export type PowerUpType =
  | 'foodMagnet'
  | 'coinMagnet'
  | 'superSneakers'
  | 'shield'
  | 'doubleScore'
  | 'speedBoost';

export type ObstacleKind =
  | 'table'
  | 'chair'
  | 'scooter'
  | 'foodCart'
  | 'trashBin'
  | 'roadBarrier'
  | 'deliveryBox'
  | 'rollingBarrel'
  | 'streetSign'
  | 'parkedCar'
  | 'pizzaDough'
  | 'giantBurger'
  | 'cheeseWheel'
  | 'counterSlide';

export type FunnyEventKind =
  | 'pizzaDoughThrow'
  | 'giantBurgerRoll'
  | 'foodTruckCross'
  | 'coinDonutShower'
  | 'counterSlide'
  | 'giantCheeseWheel'
  | 'feastTrail'
  | 'bananaSlip';

export type GamePhase = 'menu' | 'playing' | 'paused' | 'catching' | 'gameover';

export type MenuTab =
  | 'none'
  | 'outfits'
  | 'worlds'
  | 'shop'
  | 'missions'
  | 'daily'
  | 'settings';

export interface WorldConfig {
  id: WorldId;
  name: string;
  subtitle: string;
  unlockCost: number;
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  groundColor: number;
  sunColor: number;
  hemiSky: number;
  hemiGround: number;
  accentHex: string;
  gateColor: number;
}

export interface OutfitConfig {
  id: OutfitId;
  name: string;
  description: string;
  cost: number;
  jacketColor: number;
  pantsColor: number;
  hairColor: number;
  accentColor: number;
  accentHex: string;
}

export interface SneakerConfig {
  id: SneakerId;
  name: string;
  description: string;
  cost: number;
  color: number;
  soleColor: number;
  jumpBonus: number;
  accentHex: string;
}

export interface AccessoryConfig {
  id: AccessoryId;
  name: string;
  description: string;
  cost: number;
  color: number;
  accentHex: string;
}

export interface PowerUpConfig {
  type: PowerUpType;
  name: string;
  description: string;
  baseDuration: number;
  durationPerLevel: number;
  upgradeBaseCost: number;
  colorHex: string;
  colorNum: number;
}

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  kind: 'daily' | 'achievement';
  metric:
    | 'foods'
    | 'coins'
    | 'distance'
    | 'powerups'
    | 'environments'
    | 'singleRunFood'
    | 'singleRunScore'
    | 'bananaSlips';
  target: number;
  rewardCoins: number;
}

export interface MissionProgress {
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export interface DailyRewardState {
  streakDay: number; // 0..6
  lastClaimDate: string | null; // YYYY-MM-DD
}

export interface GameSettings {
  musicVolume: number;
  sfxVolume: number;
  particlesEnabled: boolean;
  cameraTiltEnabled: boolean;
}

export interface SaveData {
  totalCoins: number;
  totalFoods: number;
  bestScore: number;
  bestDistance: number;
  totalRuns: number;
  selectedOutfit: OutfitId;
  unlockedOutfits: OutfitId[];
  selectedSneaker: SneakerId;
  unlockedSneakers: SneakerId[];
  selectedAccessory: AccessoryId;
  unlockedAccessories: AccessoryId[];
  selectedWorld: WorldId;
  unlockedWorlds: WorldId[];
  upgradeLevels: Record<PowerUpType, number>;
  missions: Record<string, MissionProgress>;
  dailyRewards: DailyRewardState;
  settings: GameSettings;
}

export interface ActivePowerUpState {
  type: PowerUpType;
  remaining: number;
  duration: number;
}

export interface FeastSummaryState {
  worldName: string;
  count: number;
  bonusPoints: number;
  currentEatingFood: FoodKind | null;
}

export interface RunHudState {
  score: number;
  foods: number;
  coins: number;
  distance: number;
  speed: number;
  worldId: WorldId;
  chefProximity: number; // 0 = far, 1 = caught
  chefSlipping: boolean;
  activePowerUps: ActivePowerUpState[];
  nextZoneMeters: number;
  activeEventLabel: string | null;
  yumCombo: number;
  sugarRushActive: boolean;
  feastSummary: FeastSummaryState | null;
}

export interface RunSummary {
  score: number;
  foodsCollected: number;
  coinsCollected: number;
  distance: number;
  isNewBest: boolean;
  zonesCrossed: number;
  powerUpsCollected: number;
  newlyCompletedMissions: string[];
  bonusClaimed: boolean;
}

export const WORLD_ORDER: WorldId[] = [
  'foodStreet',
  'cityMarket',
  'beachside',
  'candyTown',
  'nightFestival',
];

export const WORLDS: Record<WorldId, WorldConfig> = {
  foodStreet: {
    id: 'foodStreet',
    name: 'Food Street',
    subtitle: 'Sunny pizza shops, burger stalls & patio tables',
    unlockCost: 0,
    skyColor: 0x60a5fa,
    fogColor: 0xbae6fd,
    fogDensity: 0.0095,
    groundColor: 0x4ade80,
    sunColor: 0xfff7ed,
    hemiSky: 0x93c5fd,
    hemiGround: 0xfde68a,
    accentHex: '#f97316',
    gateColor: 0xf97316,
  },
  cityMarket: {
    id: 'cityMarket',
    name: 'City Market',
    subtitle: 'Bustling market lanes, delivery scooters & snack carts',
    unlockCost: 250,
    skyColor: 0x38bdf8,
    fogColor: 0xe0f2fe,
    fogDensity: 0.0095,
    groundColor: 0x94a3b8,
    sunColor: 0xfef3c7,
    hemiSky: 0x7dd3fc,
    hemiGround: 0xfca5a5,
    accentHex: '#ef4444',
    gateColor: 0xef4444,
  },
  beachside: {
    id: 'beachside',
    name: 'Beachside',
    subtitle: 'Palm boardwalks, ice cream stands & sunny ocean breeze',
    unlockCost: 500,
    skyColor: 0x0ea5e9,
    fogColor: 0x7dd3fc,
    fogDensity: 0.0085,
    groundColor: 0xfde047,
    sunColor: 0xfffbeb,
    hemiSky: 0x38bdf8,
    hemiGround: 0xfef08a,
    accentHex: '#06b6d4',
    gateColor: 0x06b6d4,
  },
  candyTown: {
    id: 'candyTown',
    name: 'Candy Town',
    subtitle: 'Giant frosted donuts, dessert shops & pastel avenues',
    unlockCost: 850,
    skyColor: 0xf472b6,
    fogColor: 0xfbcfe8,
    fogDensity: 0.009,
    groundColor: 0xf9a8d4,
    sunColor: 0xfff1f2,
    hemiSky: 0xf9a8d4,
    hemiGround: 0xa7f3d0,
    accentHex: '#ec4899',
    gateColor: 0xec4899,
  },
  nightFestival: {
    id: 'nightFestival',
    name: 'Night Food Festival',
    subtitle: 'Glowing food trucks, festival lanterns & neon stalls',
    unlockCost: 1200,
    skyColor: 0x1e1b4b,
    fogColor: 0x312e81,
    fogDensity: 0.0105,
    groundColor: 0x1e293b,
    sunColor: 0xfde047,
    hemiSky: 0x818cf8,
    hemiGround: 0xf43f5e,
    accentHex: '#eab308',
    gateColor: 0xfacc15,
  },
};

export const OUTFITS: OutfitConfig[] = [
  {
    id: 'pinkHoodie',
    name: 'Pink Street Hoodie',
    description: "Mia's signature cozy pink hoodie and comfy joggers.",
    cost: 0,
    jacketColor: 0xf472b6,
    pantsColor: 0xec4899,
    hairColor: 0x3b2314,
    accentColor: 0xffffff,
    accentHex: '#f472b6',
  },
  {
    id: 'neonRoller',
    name: 'Coral Dash Jacket',
    description: 'Vibrant coral-red windbreaker with sleek midnight leggings.',
    cost: 220,
    jacketColor: 0xf97316,
    pantsColor: 0x1e293b,
    hairColor: 0x27170e,
    accentColor: 0x22d3ee,
    accentHex: '#f97316',
  },
  {
    id: 'candyBaker',
    name: 'Candy Apron Fit',
    description: 'Sweet strawberry-cream pastry outfit built for Candy Town.',
    cost: 480,
    jacketColor: 0x38bdf8,
    pantsColor: 0xfbcfe8,
    hairColor: 0x7c2d12,
    accentColor: 0xf43f5e,
    accentHex: '#38bdf8',
  },
  {
    id: 'beachSurfer',
    name: 'Boardwalk Breeze',
    description: 'Breezy turquoise zip-top and sunny coral shorts.',
    cost: 800,
    jacketColor: 0x14b8a6,
    pantsColor: 0xfb7185,
    hairColor: 0x451a03,
    accentColor: 0xfef08a,
    accentHex: '#14b8a6',
  },
  {
    id: 'festivalStar',
    name: 'Festival Neon Fit',
    description: 'Night-market violet hoodie trimmed with glowing festival gold.',
    cost: 1200,
    jacketColor: 0x7c3aed,
    pantsColor: 0x0f172a,
    hairColor: 0x1e1b4b,
    accentColor: 0xfacc15,
    accentHex: '#a855f7',
  },
];

export const SNEAKERS: SneakerConfig[] = [
  {
    id: 'classicKicks',
    name: 'Rainbow Street Kicks',
    description: 'Light, bouncy everyday running sneakers.',
    cost: 0,
    color: 0x1e293b,
    soleColor: 0xffffff,
    jumpBonus: 0,
    accentHex: '#94a3b8',
  },
  {
    id: 'turboSprings',
    name: 'Turbo Springs',
    description: 'Bright orange cushioned soles with +8% jump lift.',
    cost: 300,
    color: 0xf97316,
    soleColor: 0xfef08a,
    jumpBonus: 0.9,
    accentHex: '#f97316',
  },
  {
    id: 'candySkates',
    name: 'Bubblegum High-Tops',
    description: 'Peppermint-pink high-tops with +12% jump lift.',
    cost: 650,
    color: 0xec4899,
    soleColor: 0x67e8f9,
    jumpBonus: 1.4,
    accentHex: '#ec4899',
  },
  {
    id: 'goldenRunners',
    name: 'Golden Chef-Dodgers',
    description: 'Gleaming gold-plated sneakers with +16% jump lift.',
    cost: 1100,
    color: 0xfacc15,
    soleColor: 0xffffff,
    jumpBonus: 1.9,
    accentHex: '#facc15',
  },
];

export const ACCESSORIES: AccessoryConfig[] = [
  {
    id: 'pinkHeadphones',
    name: 'Pink Beat Headphones',
    description: "Mia's iconic bright pink wireless headphones.",
    cost: 0,
    color: 0xf43f5e,
    accentHex: '#f43f5e',
  },
  {
    id: 'sprinkleBow',
    name: 'Donut Ribbon Bow',
    description: 'Cute oversized pastel ribbon clip for her ponytail.',
    cost: 240,
    color: 0x38bdf8,
    accentHex: '#38bdf8',
  },
  {
    id: 'starShades',
    name: 'Festival Star Shades',
    description: 'Cool neon-gold visors for night market dashes.',
    cost: 520,
    color: 0xfacc15,
    accentHex: '#facc15',
  },
  {
    id: 'chefCrown',
    name: 'Mini Foodie Crown',
    description: 'Playful golden crown celebrating peak snack banditry.',
    cost: 950,
    color: 0xfbbf24,
    accentHex: '#fbbf24',
  },
];

export const POWER_UPS: Record<PowerUpType, PowerUpConfig> = {
  foodMagnet: {
    type: 'foodMagnet',
    name: 'Food Magnet',
    description: 'Pulls all floating food snacks straight into Mia.',
    baseDuration: 8,
    durationPerLevel: 2,
    upgradeBaseCost: 140,
    colorHex: '#f97316',
    colorNum: 0xf97316,
  },
  coinMagnet: {
    type: 'coinMagnet',
    name: 'Coin Magnet',
    description: 'Pulls nearby golden coins across all three lanes.',
    baseDuration: 9,
    durationPerLevel: 2,
    upgradeBaseCost: 140,
    colorHex: '#eab308',
    colorNum: 0xeab308,
  },
  superSneakers: {
    type: 'superSneakers',
    name: 'Super Sneakers',
    description: 'Spring-loaded leaps to clear tall carts & boxes effortlessly.',
    baseDuration: 10,
    durationPerLevel: 2,
    upgradeBaseCost: 160,
    colorHex: '#ec4899',
    colorNum: 0xec4899,
  },
  shield: {
    type: 'shield',
    name: 'Bubble Shield',
    description: 'Protects Mia from one collision and pushes Chef Bruno back.',
    baseDuration: 12,
    durationPerLevel: 2.5,
    upgradeBaseCost: 180,
    colorHex: '#06b6d4',
    colorNum: 0x06b6d4,
  },
  doubleScore: {
    type: 'doubleScore',
    name: 'Double Score',
    description: 'Doubles points earned from every collected food item.',
    baseDuration: 10,
    durationPerLevel: 2.5,
    upgradeBaseCost: 190,
    colorHex: '#a855f7',
    colorNum: 0xa855f7,
  },
  speedBoost: {
    type: 'speedBoost',
    name: 'Chili Speed Boost',
    description: 'Fiery turbo dash that smashes obstacles and leaves Bruno in dust.',
    baseDuration: 5.5,
    durationPerLevel: 1.1,
    upgradeBaseCost: 210,
    colorHex: '#ef4444',
    colorNum: 0xef4444,
  },
};

export const FOOD_LABELS: Record<FoodKind, { label: string; points: number }> = {
  pizza: { label: 'Pizza Slice', points: 30 },
  burger: { label: 'Cheeseburger', points: 35 },
  fries: { label: 'French Fries', points: 25 },
  donut: { label: 'Frosted Donut', points: 30 },
  iceCream: { label: 'Ice Cream Cone', points: 30 },
  milkshake: { label: 'Strawberry Shake', points: 45 },
  hotdog: { label: 'Hot Dog', points: 25 },
  cupcake: { label: 'Cupcake', points: 40 },
  chocolate: { label: 'Chocolate Bar', points: 30 },
  cookie: { label: 'Choco Cookie', points: 20 },
};

export const MISSIONS: MissionDef[] = [
  {
    id: 'snack_50',
    title: 'Midnight Snacker',
    description: 'Collect 50 delicious food items.',
    kind: 'daily',
    metric: 'foods',
    target: 50,
    rewardCoins: 150,
  },
  {
    id: 'coins_120',
    title: 'Tip Jar Raider',
    description: 'Collect 120 golden coins.',
    kind: 'daily',
    metric: 'coins',
    target: 120,
    rewardCoins: 160,
  },
  {
    id: 'run_1000m',
    title: 'City Sprinter',
    description: 'Run a total of 1,000 metres from Chef Bruno.',
    kind: 'achievement',
    metric: 'distance',
    target: 1000,
    rewardCoins: 240,
  },
  {
    id: 'powerups_5',
    title: 'Kitchen Gadgets',
    description: 'Grab 5 power-ups during runs.',
    kind: 'daily',
    metric: 'powerups',
    target: 5,
    rewardCoins: 140,
  },
  {
    id: 'single_food_35',
    title: 'Full Course Thief',
    description: 'Collect 35 food items in a single run.',
    kind: 'achievement',
    metric: 'singleRunFood',
    target: 35,
    rewardCoins: 280,
  },
  {
    id: 'zones_3',
    title: 'Street Explorer',
    description: 'Cross 3 environment archways.',
    kind: 'achievement',
    metric: 'environments',
    target: 3,
    rewardCoins: 250,
  },
  {
    id: 'banana_2',
    title: 'Slippery Chef',
    description: 'Witness Chef Bruno slip on a banana peel twice.',
    kind: 'achievement',
    metric: 'bananaSlips',
    target: 2,
    rewardCoins: 220,
  },
  {
    id: 'score_3500',
    title: 'Gourmet Legend',
    description: 'Reach a score of 3,500 in one run.',
    kind: 'achievement',
    metric: 'singleRunScore',
    target: 3500,
    rewardCoins: 400,
  },
];

export const DAILY_REWARD_COINS = [75, 100, 150, 200, 275, 350, 500];
