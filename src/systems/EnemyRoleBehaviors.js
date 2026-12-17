import { GameConfig } from "../config/GameConfig.js";
import {
  directionBetween,
  distanceBetween,
  normalizeVector,
} from "../core/MathUtils.js";
import {
  wrappedDirectionBetween,
  wrappedDistanceBetween,
} from "../core/WorldWrap.js";
import { Enemy } from "../entities/Enemy.js";
import {
  getEnemyRoleDefinition,
  getRoleFloorScale,
} from "../config/EnemyRoleDefinitions.js";

function directionToPlayer(from, player) {
  return GameConfig.world.wrapWorld
    ? wrappedDirectionBetween(from, player.position)
    : directionBetween(from, player.position);
}

function distanceToPlayer(from, player) {
  return GameConfig.world.wrapWorld
    ? wrappedDistanceBetween(from, player.position)
    : distanceBetween(from, player.position);
}

function createRoleState(roleId) {
  switch (roleId) {
    case "charger":
      return { chargeTimer: 1.8 + Math.random(), bursting: 0, burstDir: { x: 0, y: 1 }, windup: 0 };
    case "archer":
      return { fireTimer: 1.2 + Math.random(), pendingShot: null };
    case "bomber":
      return { fuseTimer: 0, armed: false };
    case "healer":
      return { healTimer: 1.4 + Math.random() * 0.8, pulseTime: 0 };
    case "summoner":
      return { summonTimer: 3 + Math.random() * 2, pendingSummon: 0 };
    default:
      return {};
  }
}

export function applyEnemyRole(enemy, roleId, context = {}) {
  const definition = getEnemyRoleDefinition(roleId);
  const floor = context.floor ?? 1;
  const floorScale = getRoleFloorScale(floor);

  enemy.role = definition.id;
  enemy.roleColor = definition.color;
  enemy.roleLabel = definition.name;
  enemy.maxHealth = Math.max(1, Math.round(enemy.maxHealth * definition.health * floorScale));
  enemy.health = enemy.maxHealth;
  enemy.speed *= definition.speed;
  enemy.damage = Math.max(1, Math.round(enemy.damage * definition.damage * floorScale));
  enemy.renderSize = Math.max(12, Math.round(enemy.renderSize * definition.size));
  enemy.collisionRadius = Math.max(8, Math.round(enemy.collisionRadius * definition.size));
  enemy.radius = enemy.collisionRadius;
  enemy.roleState = createRoleState(definition.id);

  if (definition.hasController) {
    enemy.controller = getRoleController(definition.id);
  }
}

const ROLE_CONTROLLERS = {
  charger: updateCharger,
  archer: updateArcher,
  bomber: updateBomber,
  healer: updateHealer,
  summoner: updateSummoner,
};

export function getRoleController(roleId) {
  return ROLE_CONTROLLERS[roleId] ?? null;
}

function updateCharger(enemy, deltaTime, player) {
  const state = enemy.roleState;

  if (state.bursting > 0) {
    state.bursting -= deltaTime;
    enemy.velocity.x = state.burstDir.x * enemy.speed * 4.4;
    enemy.velocity.y = state.burstDir.y * enemy.speed * 4.4;
    enemy.updateFacing(state.burstDir);
    return true;
  }

  if (state.windup > 0) {
    state.windup -= deltaTime;
    enemy.velocity.x = 0;
    enemy.velocity.y = 0;
    enemy.attackAnticipation = Math.max(enemy.attackAnticipation, state.windup);

    if (state.windup <= 0) {
      state.bursting = 0.48;
      state.burstDir = directionToPlayer(enemy.position, player);
    }

    return true;
  }

  state.chargeTimer -= deltaTime;

  if (state.chargeTimer <= 0 && distanceToPlayer(enemy.position, player) < 520) {
    state.chargeTimer = 2.7 + Math.random() * 0.8;
    state.windup = 0.42;
    enemy.attackAnticipation = 0.42;
    state.burstDir = directionToPlayer(enemy.position, player);
  }

  return false;
}

function updateArcher(enemy, deltaTime, player, game) {
  const state = enemy.roleState;
  const toPlayer = directionToPlayer(enemy.position, player);
  const dist = distanceToPlayer(enemy.position, player);
  const desired = 340;
  let moveDir = { x: 0, y: 0 };

  if (dist < desired - 50) {
    moveDir = { x: -toPlayer.x, y: -toPlayer.y };
  } else if (dist > desired + 50) {
    moveDir = toPlayer;
  }

  enemy.velocity.x = moveDir.x * enemy.speed;
  enemy.velocity.y = moveDir.y * enemy.speed;
  enemy.updateFacing(toPlayer);

  if (state.pendingShot) {
    state.pendingShot.time -= deltaTime;
    enemy.attackAnticipation = Math.max(enemy.attackAnticipation, state.pendingShot.time);

    if (state.pendingShot.time <= 0) {
      game.hazardSystem?.spawnProjectile(
        enemy.position.x,
        enemy.position.y,
        state.pendingShot.direction,
        {
          speed: 230,
          damage: enemy.damage,
          radius: 9,
          color: enemy.roleColor ?? "#7ec8ff",
        },
      );
      state.pendingShot = null;
    }

    return true;
  }

  state.fireTimer -= deltaTime;

  if (state.fireTimer <= 0 && dist < 760) {
    state.fireTimer = 2.3 + Math.random() * 0.6;
    state.pendingShot = {
      time: 0.38,
      // Lock a short lead during the tell. A change of course beats the shot.
      direction: game.combat ? normalizeVector({
        x:toPlayer.x*dist+player.velocity.x*.47,
        y:toPlayer.y*dist+player.velocity.y*.47,
      }) : toPlayer,
    };
    enemy.attackAnticipation = 0.38;
  }

  return true;
}

function updateBomber(enemy, deltaTime, player, game) {
  const state = enemy.roleState;
  const dist = distanceToPlayer(enemy.position, player);

  if (state.armed) {
    state.fuseTimer -= deltaTime;
    enemy.attackAnticipation = Math.max(enemy.attackAnticipation, state.fuseTimer);
    enemy.velocity.x = 0;
    enemy.velocity.y = 0;

    if (state.fuseTimer <= 0) {
      game.hazardSystem?.spawnExplosion(enemy.position.x, enemy.position.y, {
        radius: 82,
        damage: Math.max(14, Math.round(enemy.damage * 1.5)),
        warnTime: 0.08,
        color: enemy.roleColor ?? "#ff6a4a",
      });
      enemy.health = 0;
      enemy.isDead = true;
      enemy.deathLinger = GameConfig.feel?.enemyDeathFade ?? 0.34;
    }

    return true;
  }

  if (dist < 110 && state.fuseTimer <= 0) {
    state.armed = true;
    state.fuseTimer = 0.75;
    enemy.attackAnticipation = 0.75;
    return true;
  }

  return false;
}

function updateHealer(enemy, deltaTime, player, game) {
  const state = enemy.roleState;
  const toPlayer = directionToPlayer(enemy.position, player);
  const dist = distanceToPlayer(enemy.position, player);
  const desired = 300;

  if (dist < desired - 60) {
    enemy.velocity.x = -toPlayer.x * enemy.speed;
    enemy.velocity.y = -toPlayer.y * enemy.speed;
  } else if (dist > desired + 80) {
    enemy.velocity.x = toPlayer.x * enemy.speed * 0.65;
    enemy.velocity.y = toPlayer.y * enemy.speed * 0.65;
  } else {
    enemy.velocity.x = 0;
    enemy.velocity.y = 0;
  }

  if (state.pulseTime > 0) {
    state.pulseTime -= deltaTime;
    enemy.attackAnticipation = Math.max(enemy.attackAnticipation, state.pulseTime * 0.5);
  }

  state.healTimer -= deltaTime;

  if (state.healTimer <= 0) {
    state.healTimer = 1.8 + Math.random() * 0.6;
    state.pulseTime = 0.35;
    enemy.attackAnticipation = 0.35;
    healNearbyEnemies(enemy, game);
  }

  return true;
}

function updateSummoner(enemy, deltaTime, player, game) {
  const state = enemy.roleState;
  const toPlayer = directionToPlayer(enemy.position, player);
  const dist = distanceToPlayer(enemy.position, player);
  const desired = 380;

  if (dist < desired - 50) {
    enemy.velocity.x = -toPlayer.x * enemy.speed;
    enemy.velocity.y = -toPlayer.y * enemy.speed;
  } else if (dist > desired + 60) {
    enemy.velocity.x = toPlayer.x * enemy.speed * 0.7;
    enemy.velocity.y = toPlayer.y * enemy.speed * 0.7;
  } else {
    enemy.velocity.x = 0;
    enemy.velocity.y = 0;
  }

  enemy.updateFacing(toPlayer);

  if (state.pendingSummon > 0) {
    state.pendingSummon -= deltaTime;
    enemy.attackAnticipation = Math.max(enemy.attackAnticipation, state.pendingSummon);

    if (state.pendingSummon <= 0) {
      spawnRoleMinion(enemy, game, 1 + (Math.random() < 0.35 ? 1 : 0));
    }

    return true;
  }

  state.summonTimer -= deltaTime;

  if (state.summonTimer <= 0 && game.enemies.length < GameConfig.spawn.maxEnemies - 4) {
    state.summonTimer = 4.8 + Math.random() * 1.5;
    state.pendingSummon = 0.55;
    enemy.attackAnticipation = 0.55;
  }

  return true;
}

function healNearbyEnemies(healer, game) {
  const radius = 190;
  const healAmount = game.combat ? 12 : 7;

  for (const other of game.enemies) {
    if (other.isDead || other.isBoss || other === healer) {
      continue;
    }

    if (distanceBetween(healer.position, other.position) <= radius) {
      other.health = Math.min(other.maxHealth, other.health + healAmount);
    }
  }
}

export function onEnemyRoleDeath(enemy, game) {
  if (enemy.role === "splitter" && !enemy.isRoleSplitChild) {
    spawnRoleSplitlings(enemy, game);
    return;
  }

  if (enemy.role === "bomber" && !enemy.roleState?.armed) {
    game.hazardSystem?.spawnExplosion(enemy.position.x, enemy.position.y, {
      radius: 88,
      damage: Math.max(12, Math.round(enemy.damage * 1.35)),
      warnTime: 0.55,
      color: enemy.roleColor ?? "#ff6a4a",
    });
  }
}

function spawnRoleSplitlings(parent, game) {
  if (game.enemies.length >= GameConfig.spawn.maxEnemies - 1) {
    return;
  }

  for (let index = 0; index < 2; index += 1) {
    const offset = index === 0 ? -22 : 22;
    const child = new Enemy(parent.position.x + offset, parent.position.y, parent.type, {
      healthMultiplier: 0.38,
      speedMultiplier: 1.08,
      enemyPack: parent.enemyPack,
      worldId: parent.worldId,
    });

    child.isRoleSplitChild = true;
    child.role = "chaser";
    child.roleColor = "#7ee787";
    child.renderSize = Math.max(12, Math.round(child.renderSize * 0.72));
    child.collisionRadius = Math.max(8, Math.round(child.collisionRadius * 0.72));
    child.radius = child.collisionRadius;
    const away = normalizeVector({ x: offset, y: -6 });
    child.knockbackVelocity.x = away.x * 140;
    child.knockbackVelocity.y = away.y * 140;
    game.enemies.push(child);
  }
}

function spawnRoleMinion(parent, game, count = 1) {
  const cap = GameConfig.spawn.maxEnemies;

  for (let index = 0; index < count; index += 1) {
    if (game.enemies.length >= cap - 2) {
      break;
    }

    const angle = Math.random() * Math.PI * 2;
    const dist = 36 + Math.random() * 28;
    const minion = new Enemy(
      parent.position.x + Math.cos(angle) * dist,
      parent.position.y + Math.sin(angle) * dist,
      "greenSlime",
      {
        healthMultiplier: 0.45,
        speedMultiplier: 1.05,
        enemyPack: parent.enemyPack,
        worldId: parent.worldId,
      },
    );

    minion.role = "chaser";
    minion.isRoleMinion = true;
    game.enemies.push(minion);
  }
}
