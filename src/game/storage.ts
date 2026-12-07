import {
  DAILY_REWARD_COINS,
  MISSIONS,
  MissionProgress,
  POWER_UPS,
  PowerUpType,
  SaveData,
  WorldId,
} from './types';

const STORAGE_KEY = 'crazy_food_run_save_v1';

function createDefaultMissions(): Record<string, MissionProgress> {
  const map: Record<string, MissionProgress> = {};
  for (const m of MISSIONS) {
    map[m.id] = { progress: 0, completed: false, claimed: false };
  }
  return map;
}

export function createDefaultSave(): SaveData {
  return {
    totalCoins: 150,
    totalFoods: 0,
    bestScore: 0,
    bestDistance: 0,
    totalRuns: 0,
    selectedOutfit: 'pinkHoodie',
    unlockedOutfits: ['pinkHoodie'],
    selectedSneaker: 'classicKicks',
    unlockedSneakers: ['classicKicks'],
    selectedAccessory: 'pinkHeadphones',
    unlockedAccessories: ['pinkHeadphones'],
    selectedWorld: 'foodStreet',
    unlockedWorlds: ['foodStreet'],
    upgradeLevels: {
      foodMagnet: 1,
      coinMagnet: 1,
      superSneakers: 1,
      shield: 1,
      doubleScore: 1,
      speedBoost: 1,
    },
    missions: createDefaultMissions(),
    dailyRewards: {
      streakDay: 0,
      lastClaimDate: null,
    },
    settings: {
      musicVolume: 0.55,
      sfxVolume: 0.75,
      particlesEnabled: true,
      cameraTiltEnabled: true,
    },
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const def = createDefaultSave();
    return {
      ...def,
      ...parsed,
      upgradeLevels: { ...def.upgradeLevels, ...(parsed.upgradeLevels || {}) },
      missions: { ...def.missions, ...(parsed.missions || {}) },
      dailyRewards: { ...def.dailyRewards, ...(parsed.dailyRewards || {}) },
      settings: { ...def.settings, ...(parsed.settings || {}) },
      unlockedOutfits:
        parsed.unlockedOutfits && parsed.unlockedOutfits.length > 0
          ? parsed.unlockedOutfits
          : def.unlockedOutfits,
      unlockedSneakers:
        parsed.unlockedSneakers && parsed.unlockedSneakers.length > 0
          ? parsed.unlockedSneakers
          : def.unlockedSneakers,
      unlockedAccessories:
        parsed.unlockedAccessories && parsed.unlockedAccessories.length > 0
          ? parsed.unlockedAccessories
          : def.unlockedAccessories,
      unlockedWorlds:
        parsed.unlockedWorlds && parsed.unlockedWorlds.length > 0
          ? parsed.unlockedWorlds
          : def.unlockedWorlds,
    };
  } catch {
    return createDefaultSave();
  }
}

export function saveSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function getTodayDateStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

export function canClaimDailyReward(save: SaveData): boolean {
  return save.dailyRewards.lastClaimDate !== getTodayDateStr();
}

export function claimDailyRewardSave(save: SaveData): { next: SaveData; amount: number } {
  if (!canClaimDailyReward(save)) return { next: save, amount: 0 };
  const day = save.dailyRewards.streakDay % DAILY_REWARD_COINS.length;
  const amount = DAILY_REWARD_COINS[day];
  const next: SaveData = {
    ...save,
    totalCoins: save.totalCoins + amount,
    dailyRewards: {
      streakDay: (day + 1) % DAILY_REWARD_COINS.length,
      lastClaimDate: getTodayDateStr(),
    },
  };
  saveSaveData(next);
  return { next, amount };
}

export function getPowerUpDuration(save: SaveData, type: PowerUpType): number {
  const cfg = POWER_UPS[type];
  const level = Math.max(1, save.upgradeLevels[type] || 1);
  return cfg.baseDuration + (level - 1) * cfg.durationPerLevel;
}

export function getUpgradeCost(type: PowerUpType, currentLevel: number): number {
  const cfg = POWER_UPS[type];
  return Math.round(cfg.upgradeBaseCost * Math.pow(1.55, currentLevel - 1));
}

export function applyRunStatsToSave(
  prev: SaveData,
  stats: {
    score: number;
    foodsCollected: number;
    coinsCollected: number;
    distance: number;
    powerUpsCollected: number;
    zonesCrossed: number;
    bananaSlips: number;
    visitedWorlds: WorldId[];
  },
): { next: SaveData; newlyCompletedMissions: string[] } {
  const nextMissions: Record<string, MissionProgress> = { ...prev.missions };
  const newlyCompletedMissions: string[] = [];

  for (const m of MISSIONS) {
    const cur = nextMissions[m.id] || { progress: 0, completed: false, claimed: false };
    if (cur.completed) continue;

    let updatedProgress = cur.progress;
    switch (m.metric) {
      case 'foods':
        updatedProgress += stats.foodsCollected;
        break;
      case 'coins':
        updatedProgress += stats.coinsCollected;
        break;
      case 'distance':
        updatedProgress += Math.floor(stats.distance);
        break;
      case 'powerups':
        updatedProgress += stats.powerUpsCollected;
        break;
      case 'environments':
        updatedProgress += stats.zonesCrossed;
        break;
      case 'singleRunFood':
        updatedProgress = Math.max(updatedProgress, stats.foodsCollected);
        break;
      case 'singleRunScore':
        updatedProgress = Math.max(updatedProgress, Math.floor(stats.score));
        break;
      case 'bananaSlips':
        updatedProgress += stats.bananaSlips;
        break;
    }

    const capped = Math.min(m.target, updatedProgress);
    const completed = capped >= m.target;
    if (completed && !cur.completed) {
      newlyCompletedMissions.push(m.title);
    }
    nextMissions[m.id] = {
      progress: capped,
      completed,
      claimed: cur.claimed,
    };
  }

  const unlockedWorldSet = new Set<WorldId>(prev.unlockedWorlds);
  for (const w of stats.visitedWorlds) {
    unlockedWorldSet.add(w);
  }

  const next: SaveData = {
    ...prev,
    totalCoins: prev.totalCoins + stats.coinsCollected,
    totalFoods: prev.totalFoods + stats.foodsCollected,
    bestScore: Math.max(prev.bestScore, Math.floor(stats.score)),
    bestDistance: Math.max(prev.bestDistance, Math.floor(stats.distance)),
    totalRuns: prev.totalRuns + 1,
    unlockedWorlds: Array.from(unlockedWorldSet),
    missions: nextMissions,
  };

  saveSaveData(next);
  return { next, newlyCompletedMissions };
}
