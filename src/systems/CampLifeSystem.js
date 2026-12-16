import { GameConfig } from "../config/GameConfig.js";
import { getClanDefinition } from "../config/ClanDefinitions.js";
import { CAT_ROLES } from "../config/RescuedCatDefinitions.js";
import {
  CAMP_ANCHOR_SLOTS,
  CAMP_BEHAVIORS,
  ROLE_BEHAVIOR_WEIGHTS,
  getCampZones,
  pickPointInZone,
} from "../config/CampLifeDefinitions.js";
import { randomBetween } from "../core/MathUtils.js";

const GENERIC_ELDER = { id: null, name: "Elder", role: "elder", clanColor: "#8a9aa8", generic: true };
const GENERIC_APPRENTICE = { id: null, name: "Apprentice", role: "apprentice", clanColor: "#c9a04d", generic: true };
const GENERIC_MEDICINE = { id: null, name: "Medicine Cat", role: "medicineCat", clanColor: "#7ecf8a", generic: true };

export class CampLifeSystem {
  constructor(context) {
    this.context = context;
    this.actors = [];
    this.rosterKey = "";
    this.rosterRefreshTimer = 0;
    this.layoutKey = "";
    this.reset();
  }

  reset() {
    this.actors = [];
    this.rosterKey = "";
    this.rosterRefreshTimer = 0;
    this.layoutKey = "";
  }

  isEnabled(game) {
    const config = GameConfig.campLife ?? {};

    if (config.enabled === false) {
      return false;
    }

    if (game?.saveData?.settings?.campLife === false) {
      return false;
    }

    return true;
  }

  getConfig() {
    return GameConfig.campLife ?? {};
  }

  update(deltaTime, game, layout) {
    if (!this.isEnabled(game)) {
      this.actors = [];
      return;
    }

    const config = this.getConfig();
    const layoutKey = `${layout.width}|${layout.height}|${layout.contentRect.x}|${layout.contentRect.y}`;
    const rosterKey = this.buildRosterKey(game);

    this.rosterRefreshTimer -= deltaTime;

    if (
      layoutKey !== this.layoutKey
      || rosterKey !== this.rosterKey
      || this.rosterRefreshTimer <= 0
      || this.actors.length === 0
    ) {
      this.rebuildActors(game, layout, config);
      this.layoutKey = layoutKey;
      this.rosterKey = rosterKey;
      this.rosterRefreshTimer = config.rosterRefreshInterval ?? 10;
    }

    for (const actor of this.actors) {
      this.updateActor(actor, deltaTime, layout, config);
    }

    this.actors.sort((a, b) => a.y - b.y);
  }

  draw(ctx, layout, game) {
    if (!this.isEnabled(game) || this.actors.length === 0) {
      return;
    }

    const config = this.getConfig();
    const alpha = config.masterAlpha ?? 0.82;

    ctx.save();
    ctx.globalAlpha = alpha;

    for (const actor of this.actors) {
      this.drawActor(ctx, actor);
    }

    ctx.restore();
  }

  buildRosterKey(game) {
    const entries = game.rescuedCatSystem.getDisplayEntries(game.saveData);
    const unlocked = entries.filter((entry) => entry.unlocked).map((entry) => entry.id);
    const assigned = game.rescuedCatSystem.getAssignedCatIds(game.saveData);
    return `${unlocked.join(",")}|${assigned.join(",")}`;
  }

  buildWeightedPool(game) {
    const entries = game.rescuedCatSystem
      .getDisplayEntries(game.saveData)
      .filter((entry) => entry.unlocked);
    const assigned = new Set(game.rescuedCatSystem.getAssignedCatIds(game.saveData));
    const config = this.getConfig();
    const helperWeight = config.assignedSpawnWeight ?? 3;
    const pool = [];

    for (const entry of entries) {
      const weight = assigned.has(entry.id) ? helperWeight : 1;

      for (let index = 0; index < weight; index += 1) {
        pool.push(entry);
      }
    }

    return pool;
  }

  findUnlockedByRole(pool, role) {
    return pool.find((entry) => entry.role === role && !entry.generic);
  }

  rebuildActors(game, layout, config) {
    const zones = getCampZones(layout, layout.width, layout.height);
    const pool = this.buildWeightedPool(game);
    const uniquePool = [...new Map(pool.map((entry) => [entry.id, entry])).values()];
    const actors = [];
    const usedCatIds = new Set();
    let catCount = 0;
    const maxCats = config.maxCatActors ?? 6;

    const addCat = (cat, behavior, zone, options = {}) => {
      if (catCount >= maxCats) {
        return false;
      }

      if (cat?.id && usedCatIds.has(cat.id)) {
        return false;
      }

      const point = options.point ?? pickPointInZone(zone);
      actors.push(this.createActor({
        kind: "cat",
        behavior,
        cat,
        x: point.x,
        y: point.y,
        zone,
        flip: options.flip ?? (Math.random() < 0.5 ? -1 : 1),
      }));

      if (cat?.id) {
        usedCatIds.add(cat.id);
      }

      catCount += 1;
      return true;
    };

    for (const slot of CAMP_ANCHOR_SLOTS) {
      const zone = zones[slot.slotId];

      if (!zone || zone.width < 40 || zone.height < 40) {
        continue;
      }

      if (slot.behavior === CAMP_BEHAVIORS.campfireSmoke) {
        const smokeCount = config.smokeParticleCount ?? 5;

        for (let index = 0; index < smokeCount; index += 1) {
          actors.push(this.createActor({
            kind: "smoke",
            behavior: CAMP_BEHAVIORS.campfireSmoke,
            x: zone.x + zone.width * 0.35 + randomBetween(-8, 8),
            y: zone.y + zone.height * 0.72,
            zone,
            phase: Math.random() * Math.PI * 2,
            offset: index * 0.35,
          }));
        }

        actors.push(this.createActor({
          kind: "fire",
          behavior: "campfireGlow",
          x: zone.x + zone.width * 0.38,
          y: zone.y + zone.height * 0.78,
          zone,
        }));

        const sleeper = uniquePool[Math.floor(Math.random() * Math.max(1, uniquePool.length))];

        if (sleeper) {
          addCat(sleeper, CAMP_BEHAVIORS.sleep, zone, {
            point: { x: zone.x + zone.width * 0.62, y: zone.y + zone.height * 0.62 },
            flip: 1,
          });
        }

        continue;
      }

      const roleCat = slot.role ? this.findUnlockedByRole(uniquePool, slot.role) : null;
      let cat = roleCat;

      if (!cat && slot.generic) {
        if (slot.role === "elder") {
          cat = GENERIC_ELDER;
        } else if (slot.role === "apprentice") {
          cat = GENERIC_APPRENTICE;
        } else if (slot.role === "medicineCat") {
          cat = GENERIC_MEDICINE;
        }
      }

      if (!cat) {
        continue;
      }

      addCat(cat, slot.behavior, zone, {
        point: {
          x: zone.x + zone.width * (slot.role === "elder" ? 0.55 : 0.5),
          y: zone.y + zone.height * (slot.role === "medicineCat" ? 0.58 : 0.62),
        },
      });
    }

    const wanderBehaviors = [CAMP_BEHAVIORS.walk, CAMP_BEHAVIORS.stretch, CAMP_BEHAVIORS.sleep];
    const shuffled = [...uniquePool].sort(() => Math.random() - 0.5);

    for (const entry of shuffled) {
      if (catCount >= maxCats) {
        break;
      }

      if (usedCatIds.has(entry.id)) {
        continue;
      }

      const roleBehaviors = ROLE_BEHAVIOR_WEIGHTS[entry.role] ?? wanderBehaviors;
      const mobile = roleBehaviors.find((behavior) =>
        behavior === CAMP_BEHAVIORS.walk
        || behavior === CAMP_BEHAVIORS.sleep
        || behavior === CAMP_BEHAVIORS.stretch,
      ) ?? CAMP_BEHAVIORS.walk;
      const zone = Math.random() < 0.5 ? zones.leftWalk : zones.rightWalk;

      if (zone.width < 36) {
        continue;
      }

      addCat(entry, mobile, zone);
    }

    const leafCount = config.leafCount ?? 4;

    for (let index = 0; index < leafCount; index += 1) {
      actors.push(this.createActor({
        kind: "leaf",
        behavior: CAMP_BEHAVIORS.driftingLeaf,
        zone: zones.leafDrift,
        x: zones.leafDrift.x + Math.random() * zones.leafDrift.width,
        y: zones.leafDrift.y + Math.random() * zones.leafDrift.height,
        phase: Math.random() * Math.PI * 2,
        drift: Math.random() < 0.5 ? -1 : 1,
      }));
    }

    const birdCount = config.birdCount ?? 2;

    for (let index = 0; index < birdCount; index += 1) {
      actors.push(this.createActor({
        kind: "bird",
        behavior: CAMP_BEHAVIORS.edgeBird,
        zone: zones.skyEdge,
        x: zones.skyEdge.x + (index + 1) * (zones.skyEdge.width / (birdCount + 1)),
        y: zones.skyEdge.y + 18 + index * 10,
        phase: Math.random() * Math.PI * 2,
        hopDir: index % 2 === 0 ? 1 : -1,
      }));
    }

    const butterflyCount = config.butterflyCount ?? 2;

    for (let index = 0; index < butterflyCount; index += 1) {
      const zone = index % 2 === 0 ? zones.leftWalk : zones.rightWalk;
      actors.push(this.createActor({
        kind: "butterfly",
        behavior: CAMP_BEHAVIORS.edgeButterfly,
        zone,
        x: zone.x + zone.width * (0.2 + index * 0.25),
        y: zone.y + zone.height * 0.75,
        phase: Math.random() * Math.PI * 2,
        tint: index % 2 === 0 ? "#e8c86a" : "#b89cff",
      }));
    }

    this.actors = actors;
  }

  createActor(spec) {
    return {
      ...spec,
      phase: spec.phase ?? 0,
      timer: randomBetween(1.5, 4),
      target: null,
      speed: randomBetween(10, 18),
      homeX: spec.x,
      homeY: spec.y,
    };
  }

  updateActor(actor, deltaTime, layout, config) {
    actor.phase += deltaTime;

    switch (actor.behavior) {
      case CAMP_BEHAVIORS.walk:
        this.updateWalk(actor, deltaTime, config);
        break;
      case CAMP_BEHAVIORS.sleep:
        actor.timer -= deltaTime;
        break;
      case CAMP_BEHAVIORS.stretch:
        actor.timer -= deltaTime;

        if (actor.timer <= 0) {
          actor.timer = randomBetween(2.4, 5);
        }

        break;
      case CAMP_BEHAVIORS.apprenticeTrain:
        actor.timer -= deltaTime;

        if (actor.timer <= 0) {
          actor.timer = randomBetween(0.7, 1.4);
          actor.swipe = 0.35;
        }

        if (actor.swipe > 0) {
          actor.swipe -= deltaTime;
        }

        break;
      case CAMP_BEHAVIORS.mixHerbs:
        actor.timer -= deltaTime;

        if (actor.timer <= 0) {
          actor.timer = randomBetween(0.5, 1.1);
          actor.stir = 0.45;
        }

        if (actor.stir > 0) {
          actor.stir -= deltaTime;
        }

        break;
      case CAMP_BEHAVIORS.elderSit:
        actor.timer -= deltaTime;
        break;
      case CAMP_BEHAVIORS.campfireSmoke:
        actor.y -= deltaTime * (18 + actor.offset * 4);
        actor.x += Math.sin(actor.phase * 1.6 + actor.offset) * deltaTime * 8;

        if (actor.y < actor.zone.y) {
          actor.y = actor.zone.y + actor.zone.height * 0.72;
          actor.x = actor.zone.x + actor.zone.width * 0.35 + randomBetween(-8, 8);
        }

        break;
      case CAMP_BEHAVIORS.driftingLeaf:
        actor.x += actor.drift * deltaTime * (12 + actor.phase % 3);
        actor.y += Math.sin(actor.phase * 1.2) * deltaTime * 6;

        if (actor.x < actor.zone.x - 20) {
          actor.x = actor.zone.x + actor.zone.width + 10;
        } else if (actor.x > actor.zone.x + actor.zone.width + 20) {
          actor.x = actor.zone.x - 10;
        }

        break;
      case CAMP_BEHAVIORS.edgeBird:
        actor.timer -= deltaTime;

        if (actor.timer <= 0) {
          actor.timer = randomBetween(1.8, 3.6);
          actor.hop = 0.22;
          actor.x += actor.hopDir * randomBetween(10, 28);
        }

        if (actor.hop > 0) {
          actor.hop -= deltaTime;
        }

        actor.x = Math.max(actor.zone.x + 12, Math.min(actor.zone.x + actor.zone.width - 12, actor.x));
        break;
      case CAMP_BEHAVIORS.edgeButterfly:
        actor.x += Math.sin(actor.phase * 2.1) * deltaTime * 14;
        actor.y += Math.cos(actor.phase * 2.8) * deltaTime * 10;
        actor.x = Math.max(actor.zone.x + 8, Math.min(actor.zone.x + actor.zone.width - 8, actor.x));
        actor.y = Math.max(actor.zone.y + 8, Math.min(actor.zone.y + actor.zone.height - 8, actor.y));
        break;
      default:
        break;
    }
  }

  updateWalk(actor, deltaTime, config) {
    actor.timer -= deltaTime;

    if (!actor.target || actor.timer <= 0) {
      actor.target = pickPointInZone(actor.zone);
      actor.timer = randomBetween(2.5, 5.5);
      actor.speed = randomBetween(
        config.walkSpeedMin ?? 8,
        config.walkSpeedMax ?? 16,
      );

      if (Math.random() < (config.walkPauseChance ?? 0.22)) {
        actor.timer = randomBetween(1.2, 2.8);
        actor.target = null;
      }
    }

    if (!actor.target) {
      return;
    }

    const dx = actor.target.x - actor.x;
    const dy = actor.target.y - actor.y;
    const distance = Math.hypot(dx, dy);

    if (distance < 4) {
      actor.target = null;
      return;
    }

    const step = actor.speed * deltaTime;
    actor.x += (dx / distance) * step;
    actor.y += (dy / distance) * step * 0.35;
    actor.flip = dx < 0 ? -1 : 1;
  }

  drawActor(ctx, actor) {
    switch (actor.kind) {
      case "cat":
        this.drawCat(ctx, actor);
        break;
      case "smoke":
        this.drawSmoke(ctx, actor);
        break;
      case "fire":
        this.drawCampfire(ctx, actor);
        break;
      case "leaf":
        this.drawLeaf(ctx, actor);
        break;
      case "bird":
        this.drawBird(ctx, actor);
        break;
      case "butterfly":
        this.drawButterfly(ctx, actor);
        break;
      default:
        break;
    }
  }

  resolveCatVisual(cat) {
    if (!cat) {
      return { color: "#a8b0b8", name: "Cat", generic: true };
    }

    const clan = cat.clanId ? getClanDefinition(cat.clanId) : null;

    return {
      color: cat.clanColor ?? clan?.color ?? "#c9a04d",
      name: cat.name ?? "Cat",
      generic: Boolean(cat.generic),
      roleLabel: CAT_ROLES[cat.role] ?? cat.role,
    };
  }

  drawCat(ctx, actor) {
    const visual = this.resolveCatVisual(actor.cat);
    const color = visual.color;
    const alpha = visual.generic ? 0.42 : 0.68;
    const scale = visual.generic ? 0.92 : 1;

    ctx.save();
    ctx.translate(actor.x, actor.y);
    ctx.scale(actor.flip * scale, scale);
    ctx.globalAlpha *= alpha;

    switch (actor.behavior) {
      case CAMP_BEHAVIORS.sleep:
        this.drawCatBody(ctx, color, 0, 0, { pose: "sleep", phase: actor.phase });
        break;
      case CAMP_BEHAVIORS.stretch:
        this.drawCatBody(ctx, color, 0, 0, { pose: "stretch", phase: actor.phase, amount: actor.timer < 1 ? 1 : 0.2 });
        break;
      case CAMP_BEHAVIORS.apprenticeTrain:
        this.drawCatBody(ctx, color, -8, 4, { pose: "train", phase: actor.phase, swipe: actor.swipe ?? 0 });
        this.drawTrainingDummy(ctx);
        break;
      case CAMP_BEHAVIORS.mixHerbs:
        this.drawHerbBowl(ctx, 14, 8);
        this.drawCatBody(ctx, color, -6, 0, { pose: "crouch", phase: actor.phase, stir: actor.stir ?? 0 });
        if (actor.stir > 0) {
          this.drawHerbSparkle(ctx, 16, 2);
        }
        break;
      case CAMP_BEHAVIORS.elderSit:
        this.drawElderTree(ctx, 24, -18);
        this.drawCatBody(ctx, color, 0, 2, { pose: "sit", phase: actor.phase });
        break;
      default:
        this.drawCatBody(ctx, color, 0, 0, { pose: "walk", phase: actor.phase });
        break;
    }

    ctx.restore();
  }

  drawCatBody(ctx, color, x, y, options = {}) {
    const { pose = "walk", phase = 0, swipe = 0, stir = 0, amount = 0 } = options;
    const breath = Math.sin(phase * 2) * 0.04;
    const bodyW = pose === "sleep" ? 30 : 22;
    const bodyH = pose === "sleep" ? 14 : 16;
    const bodyY = pose === "sleep" ? y + 4 : y + (pose === "crouch" ? 6 : 2);

    ctx.save();
    ctx.translate(x, y);

    if (pose === "stretch") {
      ctx.scale(1 + amount * 0.08, 1 - amount * 0.04);
    }

    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(2, bodyY + 8, bodyW * 0.55, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = 1;

    if (pose === "sleep") {
      ctx.beginPath();
      ctx.ellipse(0, bodyY, bodyW * 0.5, bodyH * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      this.drawCatHead(ctx, color, -bodyW * 0.42, bodyY - 2, 0.85, phase, true);
      this.drawCatTail(ctx, color, bodyW * 0.35, bodyY, 0.4, phase);
      ctx.restore();
      return;
    }

    ctx.beginPath();
    ctx.ellipse(0, bodyY, bodyW * 0.45, bodyH * 0.5 + breath, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const headX = pose === "stretch" ? -bodyW * 0.55 - amount * 8 : -bodyW * 0.38;
    const headY = pose === "crouch" ? bodyY - 4 : bodyY - 6;
    this.drawCatHead(ctx, color, headX, headY, pose === "sit" ? 0.95 : 1, phase, pose === "sleep");

    if (pose === "train" && swipe > 0) {
      ctx.strokeStyle = "rgba(255, 196, 84, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, bodyY - 4);
      ctx.lineTo(24 + swipe * 20, bodyY - 14 - swipe * 8);
      ctx.stroke();
    }

    if (pose === "crouch" && stir > 0) {
      ctx.fillStyle = "rgba(126, 207, 138, 0.7)";
      ctx.beginPath();
      ctx.arc(12 + Math.sin(phase * 12) * 3, bodyY + 8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const tailCurl = pose === "sit" ? 0.8 : 0.5;
    this.drawCatTail(ctx, color, bodyW * 0.3, bodyY, tailCurl, phase);

    if (pose === "walk") {
      const legPhase = Math.sin(phase * 8);
      ctx.fillStyle = color;
      ctx.fillRect(-6, bodyY + 8, 4, 5 + legPhase * 2);
      ctx.fillRect(4, bodyY + 8, 4, 5 - legPhase * 2);
    }

    ctx.restore();
  }

  drawCatHead(ctx, color, x, y, scale, phase, eyesClosed = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-5, -4);
    ctx.lineTo(-3, -10);
    ctx.lineTo(-1, -4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(5, -4);
    ctx.lineTo(3, -10);
    ctx.lineTo(1, -4);
    ctx.closePath();
    ctx.fill();

    if (eyesClosed) {
      ctx.strokeStyle = "rgba(20, 24, 30, 0.7)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-3, -1);
      ctx.lineTo(-1, -1);
      ctx.moveTo(1, -1);
      ctx.lineTo(3, -1);
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(12, 16, 22, 0.85)";
      ctx.beginPath();
      ctx.arc(-2.5, -1, 1.1, 0, Math.PI * 2);
      ctx.arc(2.5, -1, 1.1, 0, Math.PI * 2);
      ctx.fill();

      if (Math.sin(phase * 0.7) > 0.96) {
        ctx.fillStyle = color;
        ctx.fillRect(-4, -2, 8, 2);
      }
    }

    ctx.restore();
  }

  drawCatTail(ctx, color, x, y, curl, phase) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + 10 * curl,
      y - 8 + Math.sin(phase * 1.5) * 2,
      x + 16 * curl,
      y + 2,
    );
    ctx.stroke();
  }

  drawTrainingDummy(ctx) {
    ctx.fillStyle = "rgba(90, 68, 48, 0.75)";
    ctx.fillRect(18, -6, 8, 28);
    ctx.fillStyle = "rgba(160, 120, 72, 0.8)";
    ctx.beginPath();
    ctx.arc(22, -10, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(201, 160, 77, 0.35)";
    ctx.stroke();
  }

  drawHerbBowl(ctx, x, y) {
    ctx.fillStyle = "rgba(60, 48, 36, 0.8)";
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(72, 140, 88, 0.75)";
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHerbSparkle(ctx, x, y) {
    ctx.fillStyle = "rgba(126, 207, 138, 0.55)";
    ctx.fillRect(x, y, 2, 2);
    ctx.fillRect(x + 4, y - 3, 2, 2);
    ctx.fillRect(x - 3, y + 2, 2, 2);
  }

  drawElderTree(ctx, x, y) {
    ctx.strokeStyle = "rgba(72, 56, 40, 0.65)";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y + 28);
    ctx.lineTo(x, y + 4);
    ctx.stroke();

    ctx.fillStyle = "rgba(46, 82, 52, 0.45)";
    ctx.beginPath();
    ctx.arc(x - 8, y, 14, 0, Math.PI * 2);
    ctx.arc(x + 10, y - 4, 12, 0, Math.PI * 2);
    ctx.arc(x + 2, y - 12, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  drawCampfire(ctx, actor) {
    const flicker = Math.sin(actor.phase * 9) * 2;

    ctx.save();
    ctx.translate(actor.x, actor.y);
    ctx.globalAlpha *= 0.9;

    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22 + flicker);
    glow.addColorStop(0, "rgba(255, 196, 84, 0.55)");
    glow.addColorStop(0.45, "rgba(255, 120, 40, 0.22)");
    glow.addColorStop(1, "rgba(255, 80, 20, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 24 + flicker, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 154, 60, 0.85)";
    ctx.beginPath();
    ctx.moveTo(-8, 6);
    ctx.quadraticCurveTo(-2 + flicker * 0.2, -14 - flicker, 4, 6);
    ctx.quadraticCurveTo(8 + flicker * 0.15, -10 - flicker * 0.5, 10, 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(50, 38, 28, 0.8)";
    ctx.fillRect(-12, 4, 24, 5);

    ctx.restore();
  }

  drawSmoke(ctx, actor) {
    const size = 4 + Math.sin(actor.phase + actor.offset) * 1.5;

    ctx.fillStyle = `rgba(180, 190, 200, ${0.08 + Math.sin(actor.phase) * 0.03})`;
    ctx.beginPath();
    ctx.arc(actor.x, actor.y, size, 0, Math.PI * 2);
    ctx.fill();
  }

  drawLeaf(ctx, actor) {
    ctx.save();
    ctx.translate(actor.x, actor.y);
    ctx.rotate(Math.sin(actor.phase) * 0.6);
    ctx.fillStyle = "rgba(72, 110, 62, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBird(ctx, actor) {
    const hopY = actor.hop > 0 ? -actor.hop * 28 : 0;

    ctx.save();
    ctx.translate(actor.x, actor.y + hopY);
    ctx.strokeStyle = "rgba(200, 210, 220, 0.42)";
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    const wing = Math.sin(actor.phase * 10) * 3;
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(0, -2 - wing);
    ctx.lineTo(5, 0);
    ctx.stroke();
    ctx.restore();
  }

  drawButterfly(ctx, actor) {
    const flap = Math.sin(actor.phase * 14) * 4;

    ctx.save();
    ctx.translate(actor.x, actor.y);
    ctx.fillStyle = actor.tint ?? "#e8c86a";
    ctx.globalAlpha *= 0.5;
    ctx.beginPath();
    ctx.ellipse(-4, 0, 3, 2 + flap * 0.15, -0.4, 0, Math.PI * 2);
    ctx.ellipse(4, 0, 3, 2 + flap * 0.15, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(40, 32, 28, 0.55)";
    ctx.fillRect(-0.5, -3, 1, 6);
    ctx.restore();
  }
}
