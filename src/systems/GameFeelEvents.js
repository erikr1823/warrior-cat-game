/** Lightweight event bus for game-feel hooks (audio, VFX plugins, etc.). */

export const FeelEvent = {
  Hit: "onHit",
  Crit: "onCrit",
  Death: "onDeath",
  BossSpawn: "onBossSpawn",
  BossAttack: "onBossAttack",
  ChestOpen: "onChestOpen",
  LevelUp: "onLevelUp",
  Pickup: "onPickup",
  CoinPickup: "onCoinPickup",
  MagnetSpawn: "onMagnetSpawn",
  MagnetPickup: "onMagnetPickup",
  MagnetCollecting: "onMagnetCollecting",
  Shoot: "onShoot",
  PlayerDamage: "onPlayerDamage",
  Evolution: "onEvolution",
  BiomeTransition: "onBiomeTransition",
};

const listeners = new Map();

function getSet(event) {
  if (!listeners.has(event)) {
    listeners.set(event, new Set());
  }

  return listeners.get(event);
}

export const GameFeelEvents = {
  on(event, handler) {
    getSet(event).add(handler);
    return () => GameFeelEvents.off(event, handler);
  },

  off(event, handler) {
    getSet(event).delete(handler);
  },

  emit(event, payload = {}) {
    for (const handler of getSet(event)) {
      handler(payload);
    }
  },

  clear() {
    listeners.clear();
  },
};
