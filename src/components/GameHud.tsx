import React from 'react';
import {
  ChefHat,
  Coins,
  Flame,
  Footprints,
  Magnet,
  Pause,
  Pizza,
  Shield,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { FOOD_LABELS, POWER_UPS, PowerUpType, RunHudState, WORLDS } from '../game/types';

interface GameHudProps {
  hud: RunHudState;
  zoneBanner: string | null;
  onPause: () => void;
}

function PowerUpIcon({ type }: { type: PowerUpType }) {
  switch (type) {
    case 'foodMagnet':
      return <Utensils className="w-4 h-4 text-orange-400" />;
    case 'coinMagnet':
      return <Magnet className="w-4 h-4 text-amber-400" />;
    case 'superSneakers':
      return <Footprints className="w-4 h-4 text-pink-400" />;
    case 'shield':
      return <Shield className="w-4 h-4 text-cyan-400" />;
    case 'doubleScore':
      return <Sparkles className="w-4 h-4 text-purple-400" />;
    case 'speedBoost':
      return <Flame className="w-4 h-4 text-red-400" />;
  }
}

export const GameHud: React.FC<GameHudProps> = ({ hud, zoneBanner, onPause }) => {
  const world = WORLDS[hud.worldId];
  const dangerClose = !hud.chefSlipping && hud.chefProximity > 0.58;
  const eatingLabel = hud.feastSummary?.currentEatingFood
    ? FOOD_LABELS[hud.feastSummary.currentEatingFood].label
    : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      {/* Danger Vignette when Chef Bruno closes in */}
      {dangerClose && (
        <div
          className="pointer-events-none fixed inset-0 z-0 border-[6px] border-red-500/70"
          style={{
            boxShadow: 'inset 0 0 85px rgba(239, 68, 68, 0.45)',
          }}
        />
      )}

      {/* New Level Food Feast Banner — Mia eats her collected food! */}
      {(hud.feastSummary || zoneBanner) && (
        <div className="pointer-events-none fixed inset-x-0 top-24 z-20 flex justify-center px-4">
          <div className="rounded-2xl border border-pink-400/60 bg-slate-950/92 px-7 py-4 text-center shadow-2xl">
            <div className="text-xs font-extrabold tracking-wider text-pink-300 uppercase">
              Entering {hud.feastSummary?.worldName || zoneBanner} · Yummy Feast!
            </div>
            <div
              className="mt-1 text-xl sm:text-2xl font-extrabold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {eatingLabel
                ? `Nom Nom! Eating ${eatingLabel}!`
                : `Welcome to ${hud.feastSummary?.worldName || zoneBanner}!`}
            </div>
            {hud.feastSummary && (
              <div className="mt-1 flex items-center justify-center gap-3 text-xs font-semibold text-amber-300 tabular-nums">
                <span>Feasting on {hud.feastSummary.count} Collected Snacks</span>
                <span aria-hidden="true">·</span>
                <span>+{hud.feastSummary.bonusPoints} Feast Bonus!</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top HUD Bar */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        {/* Left: Score, Distance, World + Chef Bruno Proximity + Yum Combo */}
        <div className="flex flex-col gap-2">
          <div className="rounded-xl border border-white/15 bg-slate-950/88 px-4 py-2.5 shadow-lg">
            <div className="flex items-baseline gap-3">
              <span
                className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white tabular-nums"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {hud.score.toLocaleString()}
              </span>
              <span className="font-mono text-xs sm:text-sm text-slate-300 tabular-nums">
                {hud.distance} m
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-300">
              <span className="font-semibold" style={{ color: world.accentHex }}>
                {world.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-slate-400">
                Next Zone {hud.nextZoneMeters} m
              </span>
            </div>
          </div>

          {/* Chef Bruno Chase Meter */}
          <div
            className={`w-56 rounded-xl border px-3.5 py-2 shadow-lg ${
              hud.chefSlipping
                ? 'border-amber-400/70 bg-amber-950/90'
                : dangerClose
                  ? 'border-red-400/80 bg-red-950/90'
                  : 'border-white/15 bg-slate-950/85'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-white">
                <ChefHat
                  className={`w-4 h-4 shrink-0 ${
                    hud.chefSlipping
                      ? 'text-amber-300'
                      : dangerClose
                        ? 'text-red-400'
                        : 'text-orange-300'
                  }`}
                />
                <span>Chef Bruno</span>
              </div>
              <span
                className={`font-mono text-[11px] font-bold tabular-nums ${
                  hud.chefSlipping
                    ? 'text-amber-300'
                    : dangerClose
                      ? 'text-red-300'
                      : 'text-slate-300'
                }`}
              >
                {hud.chefSlipping
                  ? 'SLIPPED!'
                  : dangerClose
                    ? 'RIGHT BEHIND!'
                    : `${Math.round(hud.chefProximity * 100)}%`}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full transition-[width] duration-75"
                style={{
                  width: `${Math.round(hud.chefProximity * 100)}%`,
                  backgroundColor: hud.chefSlipping
                    ? '#facc15'
                    : dangerClose
                      ? '#ef4444'
                      : '#f97316',
                }}
              />
            </div>
          </div>

          {/* Live Yum Combo & Sugar Rush Indicator */}
          {(hud.yumCombo >= 2 || hud.sugarRushActive) && (
            <div
              className={`w-56 rounded-xl border px-3.5 py-2 text-xs font-extrabold shadow-lg ${
                hud.sugarRushActive
                  ? 'border-pink-400 bg-pink-950/90 text-pink-200'
                  : 'border-orange-400/60 bg-slate-950/88 text-amber-300'
              }`}
            >
              <div className="flex items-center justify-between tabular-nums">
                <span>{hud.sugarRushActive ? 'SUGAR RUSH 2X!' : 'YUM STREAK'}</span>
                <span>{hud.yumCombo}x</span>
              </div>
            </div>
          )}
        </div>

        {/* Right: Foods, Coins & Pause */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-slate-950/88 px-3.5 py-2.5 shadow-lg">
            <div className="flex items-center gap-1.5">
              <Pizza className="w-4 h-4 text-orange-400 shrink-0" />
              <span className="font-mono text-sm sm:text-base font-bold text-orange-300 tabular-nums">
                {hud.foods.toLocaleString()}
              </span>
            </div>
            <span className="text-slate-600" aria-hidden="true">
              |
            </span>
            <div className="flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-mono text-sm sm:text-base font-bold text-amber-300 tabular-nums">
                {hud.coins.toLocaleString()}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause Game"
            className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-slate-950/88 text-white transition-colors hover:bg-slate-800 active:scale-95 cursor-pointer"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Funny Special Event Banner */}
      {hud.activeEventLabel && (
        <div className="pointer-events-none self-center rounded-xl border border-amber-400/50 bg-slate-950/92 px-5 py-2 text-xs sm:text-sm font-bold text-amber-200 shadow-xl">
          {hud.activeEventLabel}
        </div>
      )}

      {/* Left-Middle Active Power-Ups Stack */}
      {hud.activePowerUps.length > 0 && (
        <div className="mt-2 flex flex-col gap-2 self-start">
          {hud.activePowerUps.map((p) => {
            const cfg = POWER_UPS[p.type];
            const pct = Math.max(0, Math.min(100, (p.remaining / p.duration) * 100));
            return (
              <div
                key={p.type}
                className="w-48 rounded-lg border border-white/15 bg-slate-950/88 px-3 py-2 shadow-md"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <PowerUpIcon type={p.type} />
                    <span>{cfg.name}</span>
                  </div>
                  <span className="font-mono text-slate-300 tabular-nums">
                    {p.remaining.toFixed(1)}s
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full transition-[width] duration-75"
                    style={{ width: `${pct}%`, backgroundColor: cfg.colorHex }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Controls Hint */}
      <div className="relative z-10 hidden sm:flex justify-start">
        {hud.distance < 110 && (
          <div className="rounded-lg border border-white/10 bg-slate-950/85 px-4 py-1.5 text-xs text-slate-300">
            Swipe or Arrow Keys / WASD · Jump over boxes &amp; Slide under street signs
          </div>
        )}
      </div>
    </div>
  );
};
