import { GameConfig } from "../config/GameConfig.js";
import { directionBetween } from "../core/MathUtils.js";
import { wrappedDirectionBetween } from "../core/WorldWrap.js";
import { Enemy } from "../entities/Enemy.js";

function directionToPlayer(from, player) {
  return GameConfig.world.wrapWorld
    ? wrappedDirectionBetween(from, player.position)
    : directionBetween(from, player.position);
}

function stop(boss) {
  boss.velocity.x = 0;
  boss.velocity.y = 0;
}

function enterRecovery(state, time) {
  state.mode = "recover";
  state.timer = time;
}

function getWindupScale(phaseMods) {
  return 1 / (phaseMods?.attackSpeedMultiplier ?? 1);
}

/** Modular boss attack registry — add new patterns here. */
export const BOSS_ATTACK_PATTERNS = {
  dashCharge: {
    id: "dashCharge",
    begin(boss, player, game, state, phaseMods) {
      const windup = 0.7 * getWindupScale(phaseMods);
      state.mode = "windupCharge";
      state.timer = windup;
      state.dir = directionToPlayer(boss.position, player);
      boss.updateFacing(state.dir);
      boss.attackAnticipation = windup + 0.15;

      game.hazardSystem?.spawnWarningLine(
        boss.position.x,
        boss.position.y,
        state.dir,
        boss.collisionRadius + 120,
        windup,
        { color: "#ff5a4a", width: 14 },
      );

      game.hazardSystem?.spawnExplosion(boss.position.x, boss.position.y, {
        radius: boss.collisionRadius + 46,
        damage: 0,
        warnTime: windup,
        color: "#ff5a4a",
      });
    },
    update(boss, deltaTime, player, game, state, phaseMods) {
      const enrage = phaseMods.speedMultiplier ?? 1;

      if (state.mode === "windupCharge") {
        stop(boss);

        if (state.timer <= 0) {
          state.mode = "charge";
          state.timer = 0.4;
        }

        return true;
      }

      if (state.mode === "charge") {
        boss.velocity.x = state.dir.x * boss.speed * 5 * enrage;
        boss.velocity.y = state.dir.y * boss.speed * 5 * enrage;

        if (state.timer <= 0) {
          enterRecovery(state, 0.6);
        }

        return true;
      }

      return false;
    },
  },

  groundSlam: {
    id: "groundSlam",
    begin(boss, player, game, state, phaseMods) {
      const windup = (0.7 + (phaseMods.phase >= 3 ? 0.15 : 0)) * getWindupScale(phaseMods);
      state.mode = "windupSlam";
      state.timer = windup;
      state.slamPlaced = false;
      state.target = { x: player.position.x, y: player.position.y };
      boss.attackAnticipation = windup + 0.2;
    },
    update(boss, deltaTime, player, game, state, phaseMods) {
      if (state.mode !== "windupSlam") {
        return false;
      }

      stop(boss);

      if (!state.slamPlaced) {
        state.slamPlaced = true;
        const radius = phaseMods.phase >= 3 ? 170 : 150;
        const damage = Math.max(12, boss.damage * (phaseMods.phase >= 3 ? 1.2 : 1));

        game.hazardSystem?.spawnExplosion(state.target.x, state.target.y, {
          radius,
          damage,
          warnTime: state.timer > 0 ? state.timer : 0.7,
          color: "#ff8a4a",
        });
      }

      if (state.timer <= 0) {
        enterRecovery(state, 0.7);
      }

      return true;
    },
  },

  projectileBurst: {
    id: "projectileBurst",
    begin(boss, player, game, state) {
      state.mode = "spread";
      state.timer = 0.6;
      state.fired = false;
      boss.attackAnticipation = 0.5;
    },
    update(boss, deltaTime, player, game, state, phaseMods) {
      if (state.mode !== "spread") {
        return false;
      }

      stop(boss);

      if (!state.fired) {
        state.fired = true;
        fireSpread(boss, player, game, phaseMods);
      }

      if (state.timer <= 0) {
        state.mode = "chase";
        state.timer = (phaseMods.chaseInterval ?? 3.2) / (phaseMods.attackSpeedMultiplier ?? 1);
      }

      return true;
    },
  },

  summonMinions: {
    id: "summonMinions",
    begin(boss, player, game, state, phaseMods) {
      const count = phaseMods.phase >= 3 ? 4 : 3;
      state.mode = "summon";
      state.timer = 0.8;
      boss.attackAnticipation = 0.65;
      summonMinions(boss, game, count);
    },
    update(boss, deltaTime, player, game, state, phaseMods) {
      if (state.mode !== "summon") {
        return false;
      }

      stop(boss);

      if (state.timer <= 0) {
        enterRecovery(state, 0.5);
      }

      return true;
    },
  },

  coneAttack: {
    id: "coneAttack",
    begin(boss, player, game, state, phaseMods) {
      const windup = 0.65 * getWindupScale(phaseMods);
      state.mode = "windupCone";
      state.timer = windup;
      state.fired = false;
      state.dir = directionToPlayer(boss.position, player);
      boss.updateFacing(state.dir);
      boss.attackAnticipation = windup + 0.1;

      game.hazardSystem?.spawnConeWarning(
        boss.position.x,
        boss.position.y,
        state.dir,
        {
          spread: phaseMods.phase >= 3 ? 0.9 : 0.7,
          range: 220,
          warnTime: windup,
          color: "#ff6a8a",
        },
      );
    },
    update(boss, deltaTime, player, game, state, phaseMods) {
      if (state.mode !== "windupCone") {
        return false;
      }

      stop(boss);

      if (!state.fired && state.timer <= 0.12) {
        state.fired = true;
        game.hazardSystem?.spawnConeBurst(boss.position.x, boss.position.y, state.dir, {
          spread: phaseMods.phase >= 3 ? 0.9 : 0.7,
          count: phaseMods.phase >= 3 ? 7 : 5,
          speed: 280,
          damage: Math.max(10, Math.round(boss.damage * 0.85)),
          radius: 12,
          life: 3.5,
          color: "#ff6a8a",
        });
        game.feedback?.onBossAttack(boss.position.x, boss.position.y);
      }

      if (state.timer <= 0) {
        enterRecovery(state, 0.55);
      }

      return true;
    },
  },

  ringAttack: {
    id: "ringAttack",
    begin(boss, player, game, state, phaseMods) {
      const windup = 0.8 * getWindupScale(phaseMods);
      state.mode = "windupRing";
      state.timer = windup;
      state.fired = false;
      boss.attackAnticipation = windup + 0.25;

      game.hazardSystem?.spawnRingWarning(boss.position.x, boss.position.y, {
        innerRadius: 60,
        outerRadius: 200,
        warnTime: windup,
        color: "#c86cff",
      });
    },
    update(boss, deltaTime, player, game, state, phaseMods) {
      if (state.mode !== "windupRing") {
        return false;
      }

      stop(boss);

      if (!state.fired && state.timer <= 0.1) {
        state.fired = true;
        game.hazardSystem?.spawnRingBurst(boss.position.x, boss.position.y, {
          count: 10,
          radius: 180,
          damage: Math.max(11, Math.round(boss.damage * 0.75)),
          warnTime: 0.35,
          color: "#c86cff",
        });
        game.feedback?.onBossAttack(boss.position.x, boss.position.y);
      }

      if (state.timer <= 0) {
        enterRecovery(state, 0.65);
      }

      return true;
    },
  },

  hazardZone: {
    id: "hazardZone",
    begin(boss, player, game, state, phaseMods) {
      const windup = 0.55 * getWindupScale(phaseMods);
      state.mode = "hazardZone";
      state.timer = windup + 0.3;
      state.placed = false;
      boss.attackAnticipation = windup + 0.35;
      state.target = { x: player.position.x, y: player.position.y };
    },
    update(boss, deltaTime, player, game, state) {
      if (state.mode !== "hazardZone") {
        return false;
      }

      stop(boss);

      if (!state.placed) {
        state.placed = true;
        game.hazardSystem?.spawnExplosion(state.target.x, state.target.y, {
          radius: 130,
          damage: Math.max(14, boss.damage * 1.1),
          warnTime: 1.1,
          color: "#ff4a72",
        });
        game.hazardSystem?.spawnExplosion(
          boss.position.x + (Math.random() - 0.5) * 80,
          boss.position.y + (Math.random() - 0.5) * 80,
          {
            radius: 95,
            damage: Math.max(10, boss.damage * 0.8),
            warnTime: 1.4,
            color: "#ff4a72",
          },
        );
      }

      if (state.timer <= 0) {
        enterRecovery(state, 0.6);
      }

      return true;
    },
  },
};

export function pickBossAttack(attackIds) {
  if (!attackIds?.length) {
    return "groundSlam";
  }

  return attackIds[Math.floor(Math.random() * attackIds.length)];
}

export function startBossAttack(attackId, boss, player, game, state, phaseMods) {
  const pattern = BOSS_ATTACK_PATTERNS[attackId];

  if (!pattern) {
    BOSS_ATTACK_PATTERNS.groundSlam.begin(boss, player, game, state, phaseMods);
    return;
  }

  pattern.begin(boss, player, game, state, phaseMods);
}

export function updateBossAttack(boss, deltaTime, player, game, state, phaseMods) {
  const pattern = BOSS_ATTACK_PATTERNS[state.attackId];

  if (pattern?.update) {
    return pattern.update(boss, deltaTime, player, game, state, phaseMods);
  }

  return false;
}

function fireSpread(boss, player, game, phaseMods) {
  const base = directionToPlayer(boss.position, player);
  const offsets = phaseMods.phase >= 3 ? [-0.6, -0.3, 0, 0.3, 0.6, 0.9, -0.9] : [-0.5, -0.25, 0, 0.25, 0.5];
  const speed = phaseMods.phase >= 3 ? 280 : 240;

  for (const offset of offsets) {
    const cos = Math.cos(offset);
    const sin = Math.sin(offset);
    const direction = {
      x: base.x * cos - base.y * sin,
      y: base.x * sin + base.y * cos,
    };

    game.hazardSystem?.spawnProjectile(boss.position.x, boss.position.y, direction, {
      speed,
      damage: Math.max(10, Math.round(boss.damage * 0.8)),
      radius: 11,
      life: 4,
      color: "#ffae5a",
    });
  }
}

function summonMinions(boss, game, count) {
  for (let index = 0; index < count; index += 1) {
    if (game.enemies.length >= GameConfig.spawn.maxEnemies) {
      return;
    }

    const angle = (Math.PI * 2 * index) / count;
    const minion = new Enemy(
      boss.position.x + Math.cos(angle) * 70,
      boss.position.y + Math.sin(angle) * 70,
      "slime",
      {
        healthMultiplier: 0.8,
        enemyPack: boss.enemyPack,
        worldId: boss.worldId,
      },
    );

    game.enemies.push(minion);
  }
}

export { stop, enterRecovery };
