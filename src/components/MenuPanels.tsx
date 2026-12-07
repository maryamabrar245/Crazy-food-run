import React, { useState } from 'react';
import {
  Check,
  Coins,
  Gift,
  Lock,
  Pizza,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  canClaimDailyReward,
  getPowerUpDuration,
  getUpgradeCost,
} from '../game/storage';
import {
  ACCESSORIES,
  AccessoryId,
  DAILY_REWARD_COINS,
  MISSIONS,
  MenuTab,
  OUTFITS,
  OutfitId,
  POWER_UPS,
  PowerUpType,
  SNEAKERS,
  SaveData,
  SneakerId,
  WORLD_ORDER,
  WORLDS,
  WorldId,
} from '../game/types';

interface MenuPanelsProps {
  tab: MenuTab;
  saveData: SaveData;
  onClose: () => void;
  onSelectOutfit: (id: OutfitId) => void;
  onUnlockOutfit: (id: OutfitId) => void;
  onSelectSneaker: (id: SneakerId) => void;
  onUnlockSneaker: (id: SneakerId) => void;
  onSelectAccessory: (id: AccessoryId) => void;
  onUnlockAccessory: (id: AccessoryId) => void;
  onSelectWorld: (id: WorldId) => void;
  onUnlockWorld: (id: WorldId) => void;
  onUpgradePowerUp: (type: PowerUpType) => void;
  onClaimMission: (missionId: string) => void;
  onClaimDailyReward: () => void;
  onUpdateSettings: (patch: Partial<SaveData['settings']>) => void;
  onResetProgress: () => void;
}

export const MenuPanels: React.FC<MenuPanelsProps> = ({
  tab,
  saveData,
  onClose,
  onSelectOutfit,
  onUnlockOutfit,
  onSelectSneaker,
  onUnlockSneaker,
  onSelectAccessory,
  onUnlockAccessory,
  onSelectWorld,
  onUnlockWorld,
  onUpgradePowerUp,
  onClaimMission,
  onClaimDailyReward,
  onUpdateSettings,
  onResetProgress,
}) => {
  const [wardrobeSubTab, setWardrobeSubTab] = useState<'outfits' | 'sneakers' | 'accessories'>(
    'outfits',
  );
  const [confirmReset, setConfirmReset] = useState(false);

  if (tab === 'none') return null;

  const titles: Record<Exclude<MenuTab, 'none'>, string> = {
    outfits: "Mia's Wardrobe & Gear",
    worlds: 'Food Street Zones',
    shop: 'Power-Up Shop',
    missions: 'Missions & Goals',
    daily: 'Daily Rewards',
    settings: 'Settings',
  };

  const dailyClaimable = canClaimDailyReward(saveData);
  const currentDayIdx = saveData.dailyRewards.streakDay % DAILY_REWARD_COINS.length;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2
            className="text-xl sm:text-2xl font-extrabold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {titles[tab]}
          </h2>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-4 text-sm font-mono font-bold tabular-nums">
              <span className="flex items-center gap-1.5 text-orange-300">
                <Pizza className="w-4 h-4 text-orange-400" />
                {saveData.totalFoods.toLocaleString()}
              </span>
              <span className="flex items-center gap-1.5 text-amber-300">
                <Coins className="w-4 h-4 text-amber-400" />
                {saveData.totalCoins.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-slate-800 text-slate-200 transition-colors hover:bg-slate-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="custom-scroll flex-1 overflow-y-auto p-6">
          {/* ==================== WARDROBE TAB ==================== */}
          {tab === 'outfits' && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'outfits', label: 'Outfits' },
                    { id: 'sneakers', label: 'Sneakers (+Jump)' },
                    { id: 'accessories', label: 'Head Accessories' },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setWardrobeSubTab(sub.id)}
                    className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      wardrobeSubTab === sub.id
                        ? 'bg-pink-500 text-white'
                        : 'border border-white/10 bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {wardrobeSubTab === 'outfits' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {OUTFITS.map((item) => {
                    const unlocked = saveData.unlockedOutfits.includes(item.id);
                    const selected = saveData.selectedOutfit === item.id;
                    const canAfford = saveData.totalCoins >= item.cost;

                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col justify-between rounded-xl border p-4 ${
                          selected
                            ? 'border-pink-400 bg-slate-800/95'
                            : 'border-white/10 bg-slate-800/55'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3
                              className="text-base font-bold text-white"
                              style={{ fontFamily: 'var(--font-display)' }}
                            >
                              {item.name}
                            </h3>
                            <span
                              className="h-3.5 w-3.5 rounded-sm shrink-0"
                              style={{ backgroundColor: item.accentHex }}
                            />
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-slate-300">
                            {item.description}
                          </p>
                        </div>

                        <div className="mt-4">
                          {unlocked ? (
                            <button
                              type="button"
                              onClick={() => onSelectOutfit(item.id)}
                              disabled={selected}
                              className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                                selected
                                  ? 'bg-pink-500 text-white cursor-default'
                                  : 'bg-slate-700 text-white hover:bg-slate-600 cursor-pointer'
                              }`}
                            >
                              {selected && <Check className="w-4 h-4" />}
                              <span>{selected ? 'Equipped' : 'Equip Outfit'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onUnlockOutfit(item.id)}
                              disabled={!canAfford}
                              className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                                canAfford
                                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                                  : 'bg-slate-800 text-slate-500 border border-white/10 cursor-not-allowed'
                              }`}
                            >
                              <Lock className="w-4 h-4" />
                              <span className="tabular-nums">
                                Unlock · {item.cost.toLocaleString()} Coins
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {wardrobeSubTab === 'sneakers' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {SNEAKERS.map((item) => {
                    const unlocked = saveData.unlockedSneakers.includes(item.id);
                    const selected = saveData.selectedSneaker === item.id;
                    const canAfford = saveData.totalCoins >= item.cost;

                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col justify-between rounded-xl border p-4 ${
                          selected
                            ? 'border-pink-400 bg-slate-800/95'
                            : 'border-white/10 bg-slate-800/55'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3
                              className="text-base font-bold text-white"
                              style={{ fontFamily: 'var(--font-display)' }}
                            >
                              {item.name}
                            </h3>
                            <span
                              className="h-3.5 w-3.5 rounded-sm shrink-0"
                              style={{ backgroundColor: item.accentHex }}
                            />
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-slate-300">
                            {item.description}
                          </p>
                        </div>

                        <div className="mt-4">
                          {unlocked ? (
                            <button
                              type="button"
                              onClick={() => onSelectSneaker(item.id)}
                              disabled={selected}
                              className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                                selected
                                  ? 'bg-pink-500 text-white cursor-default'
                                  : 'bg-slate-700 text-white hover:bg-slate-600 cursor-pointer'
                              }`}
                            >
                              {selected && <Check className="w-4 h-4" />}
                              <span>{selected ? 'Equipped' : 'Equip Sneakers'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onUnlockSneaker(item.id)}
                              disabled={!canAfford}
                              className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                                canAfford
                                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                                  : 'bg-slate-800 text-slate-500 border border-white/10 cursor-not-allowed'
                              }`}
                            >
                              <Lock className="w-4 h-4" />
                              <span className="tabular-nums">
                                Unlock · {item.cost.toLocaleString()} Coins
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {wardrobeSubTab === 'accessories' && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {ACCESSORIES.map((item) => {
                    const unlocked = saveData.unlockedAccessories.includes(item.id);
                    const selected = saveData.selectedAccessory === item.id;
                    const canAfford = saveData.totalCoins >= item.cost;

                    return (
                      <div
                        key={item.id}
                        className={`flex flex-col justify-between rounded-xl border p-4 ${
                          selected
                            ? 'border-pink-400 bg-slate-800/95'
                            : 'border-white/10 bg-slate-800/55'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3
                              className="text-base font-bold text-white"
                              style={{ fontFamily: 'var(--font-display)' }}
                            >
                              {item.name}
                            </h3>
                            <span
                              className="h-3.5 w-3.5 rounded-sm shrink-0"
                              style={{ backgroundColor: item.accentHex }}
                            />
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-slate-300">
                            {item.description}
                          </p>
                        </div>

                        <div className="mt-4">
                          {unlocked ? (
                            <button
                              type="button"
                              onClick={() => onSelectAccessory(item.id)}
                              disabled={selected}
                              className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                                selected
                                  ? 'bg-pink-500 text-white cursor-default'
                                  : 'bg-slate-700 text-white hover:bg-slate-600 cursor-pointer'
                              }`}
                            >
                              {selected && <Check className="w-4 h-4" />}
                              <span>{selected ? 'Equipped' : 'Equip Accessory'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onUnlockAccessory(item.id)}
                              disabled={!canAfford}
                              className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors ${
                                canAfford
                                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                                  : 'bg-slate-800 text-slate-500 border border-white/10 cursor-not-allowed'
                              }`}
                            >
                              <Lock className="w-4 h-4" />
                              <span className="tabular-nums">
                                Unlock · {item.cost.toLocaleString()} Coins
                              </span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== WORLDS TAB ==================== */}
          {tab === 'worlds' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {WORLD_ORDER.map((worldId, idx) => {
                const world = WORLDS[worldId];
                const unlocked = saveData.unlockedWorlds.includes(worldId);
                const selected = saveData.selectedWorld === worldId;
                const canAfford = saveData.totalCoins >= world.unlockCost;

                return (
                  <div
                    key={worldId}
                    className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                      selected
                        ? 'border-orange-400 bg-slate-800/90'
                        : 'border-white/10 bg-slate-800/50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Zone {idx + 1}</span>
                        <span className="font-semibold" style={{ color: world.accentHex }}>
                          {unlocked ? 'Unlocked' : 'Locked'}
                        </span>
                      </div>
                      <h3
                        className="mt-1 text-lg font-bold text-white"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {world.name}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-300">{world.subtitle}</p>
                    </div>

                    <div className="mt-5">
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectWorld(worldId)}
                          disabled={selected}
                          className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                            selected
                              ? 'bg-orange-500 text-white cursor-default'
                              : 'bg-slate-700 text-white hover:bg-slate-600 cursor-pointer'
                          }`}
                        >
                          {selected && <Check className="w-4 h-4" />}
                          <span>{selected ? 'Starting Zone' : 'Set Starting Zone'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUnlockWorld(worldId)}
                          disabled={!canAfford}
                          className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                            canAfford
                              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 border border-white/10 cursor-not-allowed'
                          }`}
                        >
                          <Coins className="w-4 h-4" />
                          <span className="tabular-nums">
                            Unlock · {world.unlockCost.toLocaleString()} Coins
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ==================== SHOP TAB ==================== */}
          {tab === 'shop' && (
            <div className="space-y-3">
              {(Object.keys(POWER_UPS) as PowerUpType[]).map((type) => {
                const cfg = POWER_UPS[type];
                const level = saveData.upgradeLevels[type] || 1;
                const maxLevel = 5;
                const isMax = level >= maxLevel;
                const cost = getUpgradeCost(type, level);
                const canAfford = saveData.totalCoins >= cost;
                const currentDur = getPowerUpDuration(saveData, type);

                return (
                  <div
                    key={type}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-slate-800/60 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3 w-3 rounded-sm shrink-0"
                          style={{ backgroundColor: cfg.colorHex }}
                        />
                        <h3
                          className="text-base font-bold text-white"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          {cfg.name}
                        </h3>
                        <span className="text-xs font-mono text-slate-400 tabular-nums">
                          Lv. {level} / {maxLevel}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-300">{cfg.description}</p>
                      <div className="mt-2 flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((lv) => (
                          <span
                            key={lv}
                            className={`h-1.5 w-7 rounded-sm ${
                              lv <= level ? 'bg-amber-400' : 'bg-slate-700'
                            }`}
                          />
                        ))}
                        <span className="ml-2 font-mono text-xs text-slate-400 tabular-nums">
                          {currentDur.toFixed(1)}s duration
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isMax || !canAfford}
                      onClick={() => onUpgradePowerUp(type)}
                      className={`shrink-0 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                        isMax
                          ? 'bg-slate-700 text-slate-300 cursor-default'
                          : canAfford
                            ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 border border-white/10 cursor-not-allowed'
                      }`}
                    >
                      {isMax ? 'Max Level' : `Upgrade · ${cost} Coins`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* ==================== MISSIONS TAB ==================== */}
          {tab === 'missions' && (
            <div className="space-y-3">
              {MISSIONS.map((m) => {
                const st = saveData.missions[m.id] || {
                  progress: 0,
                  completed: false,
                  claimed: false,
                };
                const pct = Math.min(100, Math.round((st.progress / m.target) * 100));

                return (
                  <div
                    key={m.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-slate-800/60 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span>{m.kind === 'daily' ? 'Daily Mission' : 'Achievement'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-300 font-mono tabular-nums">
                          +{m.rewardCoins} Coins
                        </span>
                      </div>
                      <h3
                        className="mt-1 text-base font-bold text-white"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {m.title}
                      </h3>
                      <p className="mt-0.5 text-sm text-slate-300">{m.description}</p>
                      <div className="mt-2.5 flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-700">
                          <div
                            className="h-full bg-emerald-400 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs text-slate-300 tabular-nums">
                          {st.progress} / {m.target}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {st.claimed ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-400">
                          <Check className="w-4 h-4 text-emerald-400" />
                          Claimed
                        </span>
                      ) : st.completed ? (
                        <button
                          type="button"
                          onClick={() => onClaimMission(m.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-300 cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>Claim Reward</span>
                        </button>
                      ) : (
                        <span className="inline-block rounded-lg border border-white/10 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-400">
                          In Progress
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ==================== DAILY REWARDS TAB ==================== */}
          {tab === 'daily' && (
            <div className="space-y-6">
              <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-4 text-sm text-amber-200">
                Come back every day to build a 7-day coin streak and unlock Mia&apos;s outfits and
                power-up upgrades faster!
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                {DAILY_REWARD_COINS.map((coins, idx) => {
                  const claimedPast = idx < currentDayIdx;
                  const isCurrent = idx === currentDayIdx;

                  return (
                    <div
                      key={idx}
                      className={`flex flex-col items-center justify-between rounded-xl border p-4 text-center ${
                        isCurrent && dailyClaimable
                          ? 'border-amber-400 bg-amber-500/20'
                          : claimedPast
                            ? 'border-emerald-500/30 bg-emerald-500/10'
                            : 'border-white/10 bg-slate-800/60'
                      }`}
                    >
                      <span className="text-xs font-semibold text-slate-300">Day {idx + 1}</span>
                      <div className="my-3 flex flex-col items-center gap-1">
                        <Gift
                          className={`w-6 h-6 ${
                            isCurrent && dailyClaimable
                              ? 'text-amber-300'
                              : claimedPast
                                ? 'text-emerald-400'
                                : 'text-slate-400'
                          }`}
                        />
                        <span className="font-mono text-base font-bold text-amber-300 tabular-nums">
                          +{coins}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-slate-400">
                        {claimedPast
                          ? 'Claimed'
                          : isCurrent && dailyClaimable
                            ? 'Ready!'
                            : isCurrent
                              ? 'Next'
                              : 'Locked'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  disabled={!dailyClaimable}
                  onClick={onClaimDailyReward}
                  className={`flex items-center gap-2 rounded-xl px-8 py-3.5 text-sm font-bold transition-colors ${
                    dailyClaimable
                      ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                      : 'bg-slate-800 text-slate-400 border border-white/10 cursor-not-allowed'
                  }`}
                >
                  <Gift className="w-4 h-4" />
                  <span>
                    {dailyClaimable
                      ? `Claim Day ${currentDayIdx + 1} Reward (+${DAILY_REWARD_COINS[currentDayIdx]} Coins)`
                      : "Today's Reward Already Claimed"}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* ==================== SETTINGS TAB ==================== */}
          {tab === 'settings' && (
            <div className="space-y-6">
              <div className="space-y-4 rounded-xl border border-white/10 bg-slate-800/50 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Volume2 className="w-4 h-4 text-orange-400" />
                  <span>Audio</span>
                </div>

                <div>
                  <div className="flex justify-between text-sm text-slate-300">
                    <span>Music Volume</span>
                    <span className="font-mono tabular-nums">
                      {Math.round(saveData.settings.musicVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={saveData.settings.musicVolume}
                    onChange={(e) =>
                      onUpdateSettings({ musicVolume: parseFloat(e.target.value) })
                    }
                    className="mt-2 w-full accent-orange-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-sm text-slate-300">
                    <span>Sound Effects Volume</span>
                    <span className="font-mono tabular-nums">
                      {Math.round(saveData.settings.sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={saveData.settings.sfxVolume}
                    onChange={(e) =>
                      onUpdateSettings({ sfxVolume: parseFloat(e.target.value) })
                    }
                    className="mt-2 w-full accent-orange-400 cursor-pointer"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-white/10 bg-slate-800/50 p-5">
                <label className="flex items-center justify-between text-sm text-slate-200 cursor-pointer">
                  <span>Particle Burst Effects</span>
                  <input
                    type="checkbox"
                    checked={saveData.settings.particlesEnabled}
                    onChange={(e) =>
                      onUpdateSettings({ particlesEnabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-pink-400"
                  />
                </label>

                <label className="flex items-center justify-between text-sm text-slate-200 cursor-pointer">
                  <span>Dynamic Camera Lean</span>
                  <input
                    type="checkbox"
                    checked={saveData.settings.cameraTiltEnabled}
                    onChange={(e) =>
                      onUpdateSettings({ cameraTiltEnabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-pink-400"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-red-500/20 bg-red-950/20 p-5">
                <div>
                  <div className="text-sm font-semibold text-white">Reset Local Progress</div>
                  <div className="text-xs text-slate-400">
                    Clears coins, foods, outfits, sneakers, accessories, zones, and missions.
                  </div>
                </div>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="rounded-lg border border-red-400/40 bg-red-500/15 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/25 cursor-pointer"
                  >
                    Reset Data
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetProgress();
                        setConfirmReset(false);
                      }}
                      className="rounded-lg bg-red-500 px-3 py-2 text-xs font-bold text-white hover:bg-red-400 cursor-pointer"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded-lg bg-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
