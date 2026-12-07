import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Coins,
  Gift,
  Globe,
  Home,
  Pizza,
  Play,
  RotateCcw,
  Settings,
  Shirt,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameHud } from './components/GameHud';
import { MenuPanels } from './components/MenuPanels';
import { CrazyFoodRunEngine } from './game/CrazyFoodRunEngine';
import { audioEngine } from './game/audio';
import {
  applyRunStatsToSave,
  canClaimDailyReward,
  claimDailyRewardSave,
  createDefaultSave,
  getUpgradeCost,
  loadSaveData,
  saveSaveData,
} from './game/storage';
import {
  ACCESSORIES,
  AccessoryId,
  GamePhase,
  MISSIONS,
  MenuTab,
  OUTFITS,
  OutfitId,
  PowerUpType,
  RunHudState,
  RunSummary,
  SNEAKERS,
  SaveData,
  SneakerId,
  WORLDS,
  WorldId,
} from './game/types';

const INITIAL_HUD: RunHudState = {
  score: 0,
  foods: 0,
  coins: 0,
  distance: 0,
  speed: 18,
  worldId: 'foodStreet',
  chefProximity: 0.28,
  chefSlipping: false,
  activePowerUps: [],
  nextZoneMeters: 220,
  activeEventLabel: null,
  yumCombo: 0,
  sugarRushActive: false,
  feastSummary: null,
};

export default function App() {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CrazyFoodRunEngine | null>(null);

  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const saveDataRef = useRef(saveData);
  saveDataRef.current = saveData;

  const [phase, setPhase] = useState<GamePhase>('menu');
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const [menuTab, setMenuTab] = useState<MenuTab>('none');
  const [hud, setHud] = useState<RunHudState>(INITIAL_HUD);
  const [zoneBanner, setZoneBanner] = useState<string | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const claimableMissionsCount = useMemo(
    () =>
      MISSIONS.filter((m) => {
        const st = saveData.missions[m.id];
        return st && st.completed && !st.claimed;
      }).length,
    [saveData.missions],
  );

  const dailyReady = canClaimDailyReward(saveData);

  useEffect(() => {
    const container = canvasRef.current;
    if (!container) return;

    const engine = new CrazyFoodRunEngine(container, saveDataRef.current, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onZoneBanner: (worldName) => setZoneBanner(worldName),
      onContextLost: (lost) => setContextLost(lost),
      onGameOver: (result) => {
        const prev = saveDataRef.current;
        const isNewBest = result.score > prev.bestScore;
        const { next, newlyCompletedMissions } = applyRunStatsToSave(prev, result);
        setSaveData(next);
        setRunSummary({
          score: result.score,
          foodsCollected: result.foodsCollected,
          coinsCollected: result.coinsCollected,
          distance: result.distance,
          isNewBest,
          zonesCrossed: result.zonesCrossed,
          powerUpsCollected: result.powerUpsCollected,
          newlyCompletedMissions,
          bonusClaimed: false,
        });
        setPhase('gameover');
      },
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    saveSaveData(saveData);
    engineRef.current?.updateSaveData(saveData);
  }, [saveData]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (phaseRef.current === 'playing') {
          engineRef.current?.pauseRun();
          setPhase('paused');
        } else if (phaseRef.current === 'paused') {
          engineRef.current?.resumeRun();
          setPhase('playing');
        } else if (menuTab !== 'none') {
          setMenuTab('none');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuTab]);

  const handlePlay = useCallback(() => {
    audioEngine.playUiClick();
    setMenuTab('none');
    setRunSummary(null);
    setZoneBanner(null);
    setPhase('playing');
    engineRef.current?.startRun(saveDataRef.current.selectedWorld);
  }, []);

  const handlePause = useCallback(() => {
    audioEngine.playUiClick();
    engineRef.current?.pauseRun();
    setPhase('paused');
  }, []);

  const handleResume = useCallback(() => {
    audioEngine.playUiClick();
    engineRef.current?.resumeRun();
    setPhase('playing');
  }, []);

  const handleRestart = useCallback(() => {
    audioEngine.playUiClick();
    setRunSummary(null);
    setZoneBanner(null);
    setPhase('playing');
    engineRef.current?.startRun(saveDataRef.current.selectedWorld);
  }, []);

  const handleGoHome = useCallback(() => {
    audioEngine.playUiClick();
    engineRef.current?.returnToMenu();
    setRunSummary(null);
    setZoneBanner(null);
    setPhase('menu');
  }, []);

  const handleSelectOutfit = useCallback((id: OutfitId) => {
    audioEngine.playUiClick();
    setSaveData((prev) => ({ ...prev, selectedOutfit: id }));
  }, []);

  const handleUnlockOutfit = useCallback((id: OutfitId) => {
    const cfg = OUTFITS.find((o) => o.id === id);
    if (!cfg) return;
    setSaveData((prev) => {
      if (prev.totalCoins < cfg.cost || prev.unlockedOutfits.includes(id)) return prev;
      audioEngine.playPowerUp();
      return {
        ...prev,
        totalCoins: prev.totalCoins - cfg.cost,
        unlockedOutfits: [...prev.unlockedOutfits, id],
        selectedOutfit: id,
      };
    });
  }, []);

  const handleSelectSneaker = useCallback((id: SneakerId) => {
    audioEngine.playUiClick();
    setSaveData((prev) => ({ ...prev, selectedSneaker: id }));
  }, []);

  const handleUnlockSneaker = useCallback((id: SneakerId) => {
    const cfg = SNEAKERS.find((s) => s.id === id);
    if (!cfg) return;
    setSaveData((prev) => {
      if (prev.totalCoins < cfg.cost || prev.unlockedSneakers.includes(id)) return prev;
      audioEngine.playPowerUp();
      return {
        ...prev,
        totalCoins: prev.totalCoins - cfg.cost,
        unlockedSneakers: [...prev.unlockedSneakers, id],
        selectedSneaker: id,
      };
    });
  }, []);

  const handleSelectAccessory = useCallback((id: AccessoryId) => {
    audioEngine.playUiClick();
    setSaveData((prev) => ({ ...prev, selectedAccessory: id }));
  }, []);

  const handleUnlockAccessory = useCallback((id: AccessoryId) => {
    const cfg = ACCESSORIES.find((a) => a.id === id);
    if (!cfg) return;
    setSaveData((prev) => {
      if (prev.totalCoins < cfg.cost || prev.unlockedAccessories.includes(id)) return prev;
      audioEngine.playPowerUp();
      return {
        ...prev,
        totalCoins: prev.totalCoins - cfg.cost,
        unlockedAccessories: [...prev.unlockedAccessories, id],
        selectedAccessory: id,
      };
    });
  }, []);

  const handleSelectWorld = useCallback((id: WorldId) => {
    audioEngine.playUiClick();
    setSaveData((prev) => ({ ...prev, selectedWorld: id }));
  }, []);

  const handleUnlockWorld = useCallback((id: WorldId) => {
    const cfg = WORLDS[id];
    setSaveData((prev) => {
      if (prev.unlockedWorlds.includes(id) || prev.totalCoins < cfg.unlockCost) return prev;
      audioEngine.playPowerUp();
      return {
        ...prev,
        totalCoins: prev.totalCoins - cfg.unlockCost,
        unlockedWorlds: [...prev.unlockedWorlds, id],
        selectedWorld: id,
      };
    });
  }, []);

  const handleUpgradePowerUp = useCallback((type: PowerUpType) => {
    setSaveData((prev) => {
      const level = prev.upgradeLevels[type] || 1;
      if (level >= 5) return prev;
      const cost = getUpgradeCost(type, level);
      if (prev.totalCoins < cost) return prev;
      audioEngine.playPowerUp();
      return {
        ...prev,
        totalCoins: prev.totalCoins - cost,
        upgradeLevels: {
          ...prev.upgradeLevels,
          [type]: level + 1,
        },
      };
    });
  }, []);

  const handleClaimMission = useCallback((missionId: string) => {
    const def = MISSIONS.find((m) => m.id === missionId);
    if (!def) return;
    setSaveData((prev) => {
      const st = prev.missions[missionId];
      if (!st || !st.completed || st.claimed) return prev;
      audioEngine.playPowerUp();
      return {
        ...prev,
        totalCoins: prev.totalCoins + def.rewardCoins,
        missions: {
          ...prev.missions,
          [missionId]: { ...st, claimed: true },
        },
      };
    });
  }, []);

  const handleClaimDailyReward = useCallback(() => {
    setSaveData((prev) => {
      const { next, amount } = claimDailyRewardSave(prev);
      if (amount > 0) audioEngine.playPowerUp();
      return next;
    });
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<SaveData['settings']>) => {
    setSaveData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleResetProgress = useCallback(() => {
    audioEngine.playUiClick();
    setSaveData(createDefaultSave());
  }, []);

  const handleClaimBonusCache = useCallback(() => {
    if (!runSummary || runSummary.bonusClaimed) return;
    audioEngine.playPowerUp();
    setRunSummary((prev) => (prev ? { ...prev, bonusClaimed: true } : prev));
    setSaveData((prev) => ({ ...prev, totalCoins: prev.totalCoins + 50 }));
  }, [runSummary]);

  const toggleQuickMute = useCallback(() => {
    setSaveData((prev) => {
      const muted = prev.settings.musicVolume === 0 && prev.settings.sfxVolume === 0;
      return {
        ...prev,
        settings: {
          ...prev.settings,
          musicVolume: muted ? 0.55 : 0,
          sfxVolume: muted ? 0.75 : 0,
        },
      };
    });
  }, []);

  const selectedOutfit = useMemo(
    () => OUTFITS.find((o) => o.id === saveData.selectedOutfit) || OUTFITS[0],
    [saveData.selectedOutfit],
  );
  const selectedWorld = WORLDS[saveData.selectedWorld];
  const isMuted = saveData.settings.musicVolume === 0 && saveData.settings.sfxVolume === 0;

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      <div ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 text-center">
          <div className="max-w-md rounded-2xl border border-white/15 bg-slate-900 p-6">
            <h2
              className="text-xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Graphics Context Paused
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Your browser temporarily suspended WebGL rendering. Reload the page if graphics do
              not resume automatically.
            </p>
          </div>
        </div>
      )}

      {/* ==================== MAIN MENU OVERLAY ==================== */}
      {phase === 'menu' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-8">
          <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-4">
            <div className="rounded-xl border border-white/15 bg-slate-950/88 px-5 py-3 shadow-xl">
              <div className="text-[11px] font-bold tracking-wider text-pink-300 uppercase">
                Mia vs Chef Bruno
              </div>
              <h1
                className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                CRAZY FOOD RUN
              </h1>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-300">
                <span style={{ color: selectedWorld.accentHex }}>{selectedWorld.name}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedOutfit.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Best {saveData.bestScore.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-slate-950/88 px-4 py-2.5 shadow-xl">
                <span className="flex items-center gap-1.5 font-mono text-sm sm:text-base font-bold text-orange-300 tabular-nums">
                  <Pizza className="w-4 h-4 text-orange-400 shrink-0" />
                  {saveData.totalFoods.toLocaleString()}
                </span>
                <span className="text-slate-700" aria-hidden="true">
                  |
                </span>
                <span className="flex items-center gap-1.5 font-mono text-sm sm:text-base font-bold text-amber-300 tabular-nums">
                  <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                  {saveData.totalCoins.toLocaleString()}
                </span>
              </div>

              <button
                type="button"
                onClick={toggleQuickMute}
                aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/88 text-slate-200 transition-colors hover:bg-slate-800 cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
            </div>
          </header>

          {/* Bottom Unified Dock */}
          <div className="pointer-events-auto mx-auto flex w-full max-w-4xl flex-col items-center gap-3">
            <button
              type="button"
              onClick={handlePlay}
              className="flex w-full max-w-xs items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-pink-500 to-orange-500 px-8 py-4 text-lg font-extrabold tracking-wide text-white shadow-2xl transition-transform hover:brightness-110 active:scale-[0.98] cursor-pointer"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Play className="w-5 h-5 fill-white" />
              <span>RUN NOW!</span>
            </button>

            <nav className="grid w-full grid-cols-3 sm:grid-cols-6 gap-2 rounded-xl border border-white/15 bg-slate-950/88 p-2 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setMenuTab('outfits');
                }}
                className="flex flex-col items-center justify-center gap-1 rounded-lg px-2 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <Shirt className="w-4 h-4 text-pink-400" />
                <span>Wardrobe</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setMenuTab('worlds');
                }}
                className="flex flex-col items-center justify-center gap-1 rounded-lg px-2 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <Globe className="w-4 h-4 text-orange-400" />
                <span>Zones</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setMenuTab('shop');
                }}
                className="flex flex-col items-center justify-center gap-1 rounded-lg px-2 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-amber-400" />
                <span>Shop</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setMenuTab('missions');
                }}
                className="flex flex-col items-center justify-center gap-1 rounded-lg px-2 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <Award className="w-4 h-4 text-emerald-400" />
                <span>
                  Missions{claimableMissionsCount > 0 ? ` (${claimableMissionsCount})` : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setMenuTab('daily');
                }}
                className="flex flex-col items-center justify-center gap-1 rounded-lg px-2 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <Gift className={`w-4 h-4 ${dailyReady ? 'text-amber-300' : 'text-cyan-400'}`} />
                <span>{dailyReady ? 'Daily!' : 'Daily'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setMenuTab('settings');
                }}
                className="flex flex-col items-center justify-center gap-1 rounded-lg px-2 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <Settings className="w-4 h-4 text-slate-300" />
                <span>Settings</span>
              </button>
            </nav>
          </div>
        </div>
      )}

      {/* ==================== IN-GAME HUD ==================== */}
      {phase === 'playing' && (
        <GameHud hud={hud} zoneBanner={zoneBanner} onPause={handlePause} />
      )}

      {/* ==================== CATCH SEQUENCE BANNER ==================== */}
      {phase === 'catching' && (
        <div className="pointer-events-none fixed inset-x-0 top-10 z-20 flex justify-center px-4">
          <div className="rounded-xl border border-red-400/60 bg-slate-950/92 px-7 py-3 text-center shadow-2xl">
            <div
              className="text-xl sm:text-2xl font-extrabold text-amber-300"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              CHEF BRUNO CAUGHT MIA!
            </div>
          </div>
        </div>
      )}

      {/* ==================== PAUSE MODAL ==================== */}
      {phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-slate-900 p-6 shadow-2xl">
            <h2
              className="text-center text-2xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Kitchen Timeout
            </h2>
            <div className="mt-1 text-center font-mono text-xs text-slate-400 tabular-nums">
              {hud.score.toLocaleString()} pts · {hud.foods} foods · {hud.coins} coins
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleResume}
                className="flex items-center justify-center gap-2 rounded-xl bg-pink-500 px-5 py-3 text-sm font-bold text-white hover:bg-pink-400 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Resume Chase</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-800 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Run</span>
              </button>

              <button
                type="button"
                onClick={toggleQuickMute}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-800 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700 cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{isMuted ? 'Unmute Audio' : 'Mute Audio'}</span>
              </button>

              <button
                type="button"
                onClick={handleGoHome}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-slate-950 px-5 py-3 text-sm font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== GAME OVER MODAL ==================== */}
      {phase === 'gameover' && runSummary && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/84 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-900 p-6 shadow-2xl">
            <div className="text-center">
              {runSummary.isNewBest && (
                <div className="mb-1 text-xs font-bold tracking-wider text-amber-400 uppercase">
                  New High Score
                </div>
              )}
              <h2
                className="text-2xl sm:text-3xl font-extrabold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Caught by Chef Bruno!
              </h2>
              <p className="mt-1 text-xs text-orange-300">
                Bruno waved his giant wooden spoon — upgrade power-ups or equip spring sneakers!
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/10 bg-slate-800/70 p-3.5">
                <div className="text-xs text-slate-400">Final Score</div>
                <div
                  className="mt-1 text-2xl font-bold text-white tabular-nums"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {runSummary.score.toLocaleString()}
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-slate-800/70 p-3.5">
                <div className="text-xs text-slate-400">Food Collected</div>
                <div className="mt-1 flex items-center gap-1.5 font-mono text-2xl font-bold text-orange-300 tabular-nums">
                  <Pizza className="w-5 h-5 text-orange-400" />
                  <span>{runSummary.foodsCollected.toLocaleString()}</span>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-slate-800/70 p-3.5">
                <div className="text-xs text-slate-400">Coins Earned</div>
                <div className="mt-1 flex items-center gap-1.5 font-mono text-xl font-bold text-amber-300 tabular-nums">
                  <Coins className="w-5 h-5 text-amber-400" />
                  <span>+{runSummary.coinsCollected.toLocaleString()}</span>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-slate-800/70 p-3.5">
                <div className="text-xs text-slate-400">Distance</div>
                <div className="mt-1 font-mono text-xl font-bold text-cyan-300 tabular-nums">
                  {runSummary.distance.toLocaleString()} m
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300">
              <span className="tabular-nums">Best {saveData.bestScore.toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{runSummary.zonesCrossed} Zones Crossed</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{runSummary.powerUpsCollected} Power-Ups</span>
            </div>

            {runSummary.newlyCompletedMissions.length > 0 && (
              <div className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
                <span className="font-semibold">Missions Completed: </span>
                {runSummary.newlyCompletedMissions.join(', ')} — claim coins in Missions.
              </div>
            )}

            {!runSummary.bonusClaimed && (
              <button
                type="button"
                onClick={handleClaimBonusCache}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/15 px-4 py-2.5 text-sm font-semibold text-amber-300 transition-colors hover:bg-amber-400/25 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Claim Snack Jar Bonus (+50 Coins)</span>
              </button>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleGoHome}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-slate-800 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-700 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Home</span>
              </button>

              <button
                type="button"
                onClick={handleRestart}
                className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 to-orange-500 px-4 py-3 text-sm font-bold text-white hover:brightness-110 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MENU SUB-PANELS ==================== */}
      <MenuPanels
        tab={menuTab}
        saveData={saveData}
        onClose={() => {
          audioEngine.playUiClick();
          setMenuTab('none');
        }}
        onSelectOutfit={handleSelectOutfit}
        onUnlockOutfit={handleUnlockOutfit}
        onSelectSneaker={handleSelectSneaker}
        onUnlockSneaker={handleUnlockSneaker}
        onSelectAccessory={handleSelectAccessory}
        onUnlockAccessory={handleUnlockAccessory}
        onSelectWorld={handleSelectWorld}
        onUnlockWorld={handleUnlockWorld}
        onUpgradePowerUp={handleUpgradePowerUp}
        onClaimMission={handleClaimMission}
        onClaimDailyReward={handleClaimDailyReward}
        onUpdateSettings={handleUpdateSettings}
        onResetProgress={handleResetProgress}
      />
    </div>
  );
}
