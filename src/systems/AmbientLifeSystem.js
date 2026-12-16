import { GameConfig } from "../config/GameConfig.js";
import { randomBetween } from "../core/MathUtils.js";
import {
  getAmbientCreature,
  getSpawnTableForBiome,
  resolveAmbientBiomeKey,
  rollSpawnType,
} from "../config/AmbientLifeDefinitions.js";

export class AmbientLifeSystem {
  constructor() {
    this.entities = [];
    this.spawnTimer = 0;
    this.biomeKey = "default";
    this.reset();
  }

  reset() {
    this.entities = [];
    this.spawnTimer = 0;
    this.biomeKey = "default";
  }

  isEnabled(game) {
    const config = GameConfig.ambientLife ?? {};

    if (config.enabled === false) {
      return false;
    }

    if (game?.saveData?.settings?.ambientLife === false) {
      return false;
    }

    return true;
  }

  getConfig() {
    return GameConfig.ambientLife ?? {};
  }

  update(deltaTime, game) {
    if (!this.isEnabled(game)) {
      return;
    }

    const world = game.cachedRenderWorld;
    const nextBiome = resolveAmbientBiomeKey(world);

    if (nextBiome !== this.biomeKey) {
      this.biomeKey = nextBiome;
      this.pruneDistant(game, true);
    }

    const config = this.getConfig();
    const playerPos = game.player.position;

    this.spawnTimer -= deltaTime;

    if (this.spawnTimer <= 0) {
      this.spawnTimer = config.spawnInterval ?? 0.45;

      if (this.entities.length < (config.maxCreatures ?? 28) && Math.random() < (config.spawnChance ?? 0.32) * (game.worldSimulation?.getAmbientLifeSpawnMultiplier?.() ?? 1)) {
        this.trySpawn(game);
      }
    }

    for (let index = this.entities.length - 1; index >= 0; index -= 1) {
      const entity = this.entities[index];
      this.updateEntity(entity, deltaTime, playerPos, config);
      entity.life -= deltaTime;

      if (entity.life <= 0 || this.shouldDespawn(entity, playerPos, config)) {
        const last = this.entities.length - 1;

        if (index !== last) {
          this.entities[index] = this.entities[last];
        }

        this.entities.pop();
      }
    }
  }

  trySpawn(game) {
    const config = this.getConfig();
    const table = getSpawnTableForBiome(this.biomeKey);
    const localCounts = {};

    for (const entity of this.entities) {
      localCounts[entity.type] = (localCounts[entity.type] ?? 0) + 1;
    }

    const type = rollSpawnType(table, localCounts);

    if (!type) {
      return;
    }

    const definition = getAmbientCreature(type);
    const playerPos = game.player.position;
    const angle = randomBetween(0, Math.PI * 2);
    const distance = randomBetween(
      config.minSpawnDistance ?? 280,
      config.maxSpawnDistance ?? 640,
    );

    this.entities.push(this.createEntity(type, definition, {
      x: playerPos.x + Math.cos(angle) * distance,
      y: playerPos.y + Math.sin(angle) * distance,
    }));
  }

  createEntity(type, definition, position) {
    const speed = definition.speed ?? 30;
    const angle = randomBetween(0, Math.PI * 2);

    return {
      type,
      x: position.x,
      y: position.y,
      vx: Math.cos(angle) * speed * 0.35,
      vy: Math.sin(angle) * speed * 0.35,
      phase: Math.random() * Math.PI * 2,
      facing: Math.random() < 0.5 ? -1 : 1,
      fleeing: false,
      fleeTimer: 0,
      life: definition.life ?? 18 + Math.random() * 12,
      tint: definition.altColor && Math.random() < 0.4 ? definition.altColor : definition.color,
      wingPhase: Math.random() * Math.PI * 2,
    };
  }

  updateEntity(entity, deltaTime, playerPos, config) {
    const definition = getAmbientCreature(entity.type);

    if (!definition) {
      return;
    }

    entity.phase += deltaTime * (definition.mist ? 1.4 : 2.6);
    entity.wingPhase += deltaTime * 8;

    const dx = entity.x - playerPos.x;
    const dy = entity.y - playerPos.y;
    const dist = Math.hypot(dx, dy);
    const scareRadius = definition.scareRadius ?? config.scareRadius ?? 160;

    switch (definition.behavior) {
      case "fleeGround":
        this.updateFleeGround(entity, definition, deltaTime, dx, dy, dist, scareRadius);
        break;
      case "fleeAir":
        this.updateFleeAir(entity, definition, deltaTime, dx, dy, dist, scareRadius);
        break;
      case "drift":
        this.updateDrift(entity, definition, deltaTime);
        break;
      case "particleFall":
        entity.vy += deltaTime * (definition.sway ? 12 : 18);
        entity.vx += Math.sin(entity.phase) * (definition.sway ? 22 : 8) * deltaTime;
        break;
      case "particleRise":
        entity.vy -= deltaTime * 24;
        entity.vx += Math.sin(entity.phase * 1.3) * 10 * deltaTime;
        break;
      case "spirit":
        this.updateSpirit(entity, definition, deltaTime);
        break;
      default:
        break;
    }

    const speedCap = entity.fleeing ? (definition.fleeSpeed ?? 140) : (definition.speed ?? 30);
    const velocity = Math.hypot(entity.vx, entity.vy);

    if (velocity > speedCap) {
      const scale = speedCap / velocity;
      entity.vx *= scale;
      entity.vy *= scale;
    }

    entity.x += entity.vx * deltaTime;
    entity.y += entity.vy * deltaTime;

    if (entity.fleeing) {
      entity.fleeTimer -= deltaTime;

      if (entity.fleeTimer <= 0) {
        entity.fleeing = false;
      }
    }
  }

  updateFleeGround(entity, definition, deltaTime, dx, dy, dist, scareRadius) {
    if (dist < scareRadius) {
      entity.fleeing = true;
      entity.fleeTimer = 1.6;
      const inv = dist > 0.001 ? 1 / dist : 1;
      const fleeSpeed = definition.fleeSpeed ?? 120;
      entity.vx = dx * inv * fleeSpeed;
      entity.vy = dy * inv * fleeSpeed;
      entity.facing = entity.vx >= 0 ? 1 : -1;

      if (definition.hop) {
        entity.vy += Math.sin(entity.phase * 3) * 40 * deltaTime;
      }
    } else if (!entity.fleeing) {
      entity.vx += (Math.random() - 0.5) * 30 * deltaTime;
      entity.vy += (Math.random() - 0.5) * 30 * deltaTime;
      entity.vx *= 1 - deltaTime * 0.8;
      entity.vy *= 1 - deltaTime * 0.8;
    }
  }

  updateFleeAir(entity, definition, deltaTime, dx, dy, dist, scareRadius) {
    if (dist < scareRadius) {
      entity.fleeing = true;
      entity.fleeTimer = 2.2;
      const inv = dist > 0.001 ? 1 / dist : 1;
      const fleeSpeed = definition.fleeSpeed ?? 150;
      entity.vx = dx * inv * fleeSpeed;
      entity.vy = dy * inv * fleeSpeed - (definition.erratic ? 40 : 55);
      entity.facing = entity.vx >= 0 ? 1 : -1;
    } else if (!entity.fleeing) {
      entity.vx += (Math.random() - 0.5) * 18 * deltaTime;
      entity.vy += Math.sin(entity.phase) * 12 * deltaTime;
      entity.vx *= 1 - deltaTime * 0.5;
    }
  }

  updateDrift(entity, definition, deltaTime) {
    entity.vx += Math.sin(entity.phase * 0.9) * 16 * deltaTime;
    entity.vy += Math.cos(entity.phase * 1.1) * 12 * deltaTime;
    entity.vx *= 1 - deltaTime * 0.35;
    entity.vy *= 1 - deltaTime * 0.35;
  }

  updateSpirit(entity, definition, deltaTime) {
    entity.vx += Math.sin(entity.phase * 0.7) * 10 * deltaTime;
    entity.vy -= Math.abs(Math.sin(entity.phase)) * 8 * deltaTime;
    entity.vx *= 1 - deltaTime * 0.25;
    entity.vy *= 1 - deltaTime * 0.25;
  }

  shouldDespawn(entity, playerPos, config) {
    const dx = entity.x - playerPos.x;
    const dy = entity.y - playerPos.y;
    return Math.hypot(dx, dy) > (config.despawnDistance ?? 920);
  }

  pruneDistant(game, aggressive = false) {
    const config = this.getConfig();
    const playerPos = game.player.position;
    const limit = aggressive ? (config.despawnDistance ?? 920) * 0.65 : (config.despawnDistance ?? 920);
    this.entities = this.entities.filter(
      (entity) => Math.hypot(entity.x - playerPos.x, entity.y - playerPos.y) <= limit,
    );
  }

  draw(ctx, camera, screenWidth, screenHeight) {
    if (this.entities.length === 0) {
      return;
    }

    const margin = 48;
    ctx.save();

    for (const entity of this.entities) {
      const screen = camera.worldToScreen(entity);

      if (
        screen.x < -margin
        || screen.y < -margin
        || screen.x > screenWidth + margin
        || screen.y > screenHeight + margin
      ) {
        continue;
      }

      this.drawEntity(ctx, entity, screen);
    }

    ctx.restore();
  }

  drawEntity(ctx, entity, screen) {
    const definition = getAmbientCreature(entity.type);

    if (!definition) {
      return;
    }

    const bob = Math.sin(entity.phase) * (definition.behavior === "fleeGround" ? 1.5 : 3);
    const x = screen.x;
    const y = screen.y + bob;
    const size = definition.size ?? 8;

    switch (entity.type) {
      case "rabbit":
        this.drawRabbit(ctx, x, y, size, entity, definition);
        break;
      case "bird":
      case "whiteBird":
      case "crow":
        this.drawBird(ctx, x, y, size, entity, definition);
        break;
      case "bat":
        this.drawBat(ctx, x, y, size, entity, definition);
        break;
      case "butterfly":
        this.drawButterfly(ctx, x, y, size, entity, definition);
        break;
      case "frog":
        this.drawFrog(ctx, x, y, size, definition);
        break;
      case "fogWisp":
      case "glowingSpirit":
        this.drawWisp(ctx, x, y, size, entity, definition);
        break;
      case "leaf":
        this.drawLeaf(ctx, x, y, size, entity);
        break;
      default:
        this.drawMote(ctx, x, y, size, entity, definition);
        break;
    }
  }

  drawRabbit(ctx, x, y, size, entity, definition) {
    const dir = entity.facing ?? 1;
    ctx.fillStyle = entity.tint ?? definition.color;
    ctx.beginPath();
    ctx.ellipse(x, y, size, size * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + dir * size * 0.35, y - size * 1.1, size * 0.22, size * 0.65);
    ctx.fillRect(x + dir * size * 0.05, y - size * 1.05, size * 0.2, size * 0.6);
  }

  drawBird(ctx, x, y, size, entity, definition) {
    const flap = Math.sin(entity.wingPhase) * 0.35;
    ctx.fillStyle = entity.tint ?? definition.color;
    ctx.beginPath();
    ctx.moveTo(x - size, y + flap * size);
    ctx.lineTo(x, y - size * 0.35);
    ctx.lineTo(x + size, y + flap * size);
    ctx.closePath();
    ctx.fill();
  }

  drawBat(ctx, x, y, size, entity, definition) {
    const flap = Math.sin(entity.wingPhase) * 0.5;
    ctx.fillStyle = definition.color;
    ctx.beginPath();
    ctx.moveTo(x - size * 1.1, y + flap * size);
    ctx.quadraticCurveTo(x - size * 0.2, y - size * 0.2, x, y);
    ctx.quadraticCurveTo(x + size * 0.2, y - size * 0.2, x + size * 1.1, y + flap * size);
    ctx.fill();
  }

  drawButterfly(ctx, x, y, size, entity, definition) {
    const flap = Math.abs(Math.sin(entity.wingPhase)) * size * 0.35;
    ctx.fillStyle = definition.wingColor ?? definition.color;
    ctx.beginPath();
    ctx.ellipse(x - size * 0.45, y, size * 0.5 + flap, size * 0.35, -0.3, 0, Math.PI * 2);
    ctx.ellipse(x + size * 0.45, y, size * 0.5 + flap, size * 0.35, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4a4038";
    ctx.fillRect(x - 1, y - size * 0.5, 2, size);
  }

  drawFrog(ctx, x, y, size, definition) {
    ctx.fillStyle = definition.color;
    ctx.beginPath();
    ctx.ellipse(x, y, size, size * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a6840";
    ctx.beginPath();
    ctx.arc(x - size * 0.35, y - size * 0.45, size * 0.22, 0, Math.PI * 2);
    ctx.arc(x + size * 0.35, y - size * 0.45, size * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  drawWisp(ctx, x, y, size, entity, definition) {
    const pulse = 0.75 + Math.sin(entity.phase) * 0.25;
    ctx.globalAlpha = pulse * 0.85;
    ctx.fillStyle = definition.color;
    ctx.beginPath();
    ctx.arc(x, y, size * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  drawLeaf(ctx, x, y, size, entity) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(entity.phase + entity.vx * 0.02);
    ctx.fillStyle = entity.tint ?? "#a07038";
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.45, size * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawMote(ctx, x, y, size, entity, definition) {
    if (definition.glow) {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = definition.color;
      ctx.beginPath();
      ctx.arc(x, y, size * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = entity.tint ?? definition.color;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
}
