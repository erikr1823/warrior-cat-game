import {
  BUILD_EVOLUTIONS,
  formatRequirementProgress,
  getBuildEvolution,
  getEvolutionRankScaling,
  getRequirementLabel,
} from "../config/BuildEvolutionDefinitions.js";
import { getRarityColor } from "../config/UITheme.js";
import { applyBuildEvolutionEffects, strikeEvolutionDamage } from "./BuildEvolutionEffects.js";
import {
  modifySlowDuration,
  onBurnTick,
  onPoisonTick,
  onBuildFamilyEnemyDeath,
  onSlowApplied,
  updateBuildFamilyEffects,
  applyFreeze,
} from "./BuildFamilyEffects.js";

export class BuildEvolutionSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.evolvedRanks = new Map();
    this.acquired = new Set();
    this.state = {
      blizzardTimer: 0,
      shadowVeil: 0,
      shadowEliteBuff: 0,
      trailTimer: 0,
      stormTimer: 2.5,
      spiritAngles: [],
    };
  }

  has(id) {
    return this.acquired.has(id);
  }

  getRank(id) {
    return this.evolvedRanks.get(id) ?? 0;
  }

  getRequirementCurrent(game, requirement) {
    if (requirement.familyId) {
      return game.buildFamilySystem?.getTotalRankForFamily(game, requirement.familyId) ?? 0;
    }

    return game.passiveSystem.getLevel(requirement.relicId);
  }

  getRequirementProgress(game, evolution) {
    const parts = evolution.requirements.map((requirement) => {
      const current = this.getRequirementCurrent(game, requirement);
      const ratio = Math.min(1, current / requirement.minRank);
      return {
        requirement,
        current,
        needed: requirement.minRank,
        ratio,
        label: getRequirementLabel(requirement),
        met: current >= requirement.minRank,
      };
    });

    const overall =
      parts.reduce((sum, part) => sum + part.ratio, 0) / Math.max(1, parts.length);

    return { parts, overall };
  }

  meetsRequirements(game, evolution) {
    return this.getRequirementProgress(game, evolution).parts.every(
      (part) => part.current >= part.needed,
    );
  }

  getEvolutionHints(game) {
    return this.getEvolutionProgressList(game).filter((entry) => entry.showHint);
  }

  getEvolutionProgressList(game) {
    return BUILD_EVOLUTIONS.filter((evolution) => !this.acquired.has(evolution.id)).map(
      (evolution) => {
        const progress = this.getRequirementProgress(game, evolution);
        const detail = formatRequirementProgress(progress.parts);
        const eligible = this.meetsRequirements(game, evolution);
        const threshold = evolution.hintThreshold ?? 0.55;

        return {
          id: evolution.id,
          name: evolution.name,
          icon: evolution.icon,
          color: evolution.color,
          detail,
          progress: progress.overall,
          eligible,
          showHint: progress.overall >= threshold && !eligible,
          parts: progress.parts,
        };
      },
    );
  }

  getTrackedEvolutionProgress(game) {
    return this.getEvolutionProgressList(game).filter((entry) => entry.progress > 0);
  }

  getAvailableEvolutionChoices(game) {
    return BUILD_EVOLUTIONS.filter(
      (evolution) => !this.acquired.has(evolution.id) && this.meetsRequirements(game, evolution),
    ).map((evolution) => {
      const progress = this.getRequirementProgress(game, evolution);

      return {
        type: "buildEvolution",
        evolutionId: evolution.id,
        name: evolution.name,
        description: evolution.description,
        rank: 0,
        maxRank: null,
        isInfinite: true,
        rankLabel: "Rank 1",
        nextRankPreview: evolution.scalingPreview ?? "Unlock evolved power",
        requirementsText: formatRequirementProgress(progress.parts),
        requirementsMet: true,
        color: evolution.color ?? getRarityColor("evolution"),
        icon: evolution.icon,
        rarity: evolution.rarity ?? "legendary",
        buildFamilies: evolution.buildFamilies,
        _weight: evolution.rarity === "legendary" ? 2.8 : 2.2,
      };
    });
  }

  getEvolutionRankChoices(game) {
    const choices = [];

    for (const evolution of BUILD_EVOLUTIONS) {
      if (!this.acquired.has(evolution.id)) {
        continue;
      }

      const rank = this.getRank(evolution.id);
      const scaling = getEvolutionRankScaling(evolution.id, rank + 1);

      choices.push({
        type: "buildEvolutionUpgrade",
        evolutionId: evolution.id,
        name: evolution.name,
        description: evolution.scalingPreview ?? `${evolution.name} grows stronger.`,
        rank,
        maxRank: null,
        isInfinite: true,
        rankLabel: `Rank ${rank + 1}`,
        nextRankPreview: formatScalingPreview(evolution.id, scaling),
        color: evolution.color ?? getRarityColor("evolution"),
        icon: evolution.icon,
        rarity: evolution.rarity,
        _weight: 1.35,
      });
    }

    return choices;
  }

  getEvolvedSummary() {
    return [...this.acquired].map((id) => {
      const evolution = getBuildEvolution(id);
      const rank = this.getRank(id);

      return {
        id,
        name: evolution?.name ?? id,
        level: rank,
        rank,
        rankLabel: `Rank ${rank}`,
        color: evolution?.color ?? "#ffe09a",
        isInfinite: true,
        icon: evolution?.icon,
      };
    });
  }

  applyEvolution(evolutionId, game) {
    const evolution = getBuildEvolution(evolutionId);

    if (!evolution || this.acquired.has(evolutionId) || !this.meetsRequirements(game, evolution)) {
      return false;
    }

    if (evolution.consumesRequirements === true) {
      for (const requirement of evolution.requirements) {
        if (requirement.relicId) {
          game.passiveSystem.passives.delete(requirement.relicId);
        }
      }
    }

    this.acquired.add(evolutionId);
    this.evolvedRanks.set(evolutionId, 1);
    applyBuildEvolutionEffects(game, evolutionId, 1);
    game.runEvolutions.push(evolution.name);
    game.feedback.onBuildEvolution(evolution);
    return true;
  }

  levelUpEvolution(evolutionId, game) {
    if (!this.acquired.has(evolutionId)) {
      return false;
    }

    const nextRank = this.getRank(evolutionId) + 1;
    this.evolvedRanks.set(evolutionId, nextRank);
    applyBuildEvolutionEffects(game, evolutionId, nextRank);
    return true;
  }

  update(deltaTime, game) {
    if (this.has("blizzardFang")) {
      this.state.blizzardTimer -= deltaTime;

      if (this.state.blizzardTimer <= 0) {
        const scaling = getEvolutionRankScaling("blizzardFang", this.getRank("blizzardFang"));
        this.state.blizzardTimer = scaling.novaInterval ?? 3;
        pulseBlizzardNova(game, scaling);
      }
    }

    if (this.has("shadowForm")) {
      this.state.shadowVeil = Math.max(0, this.state.shadowVeil - deltaTime);
    }

    if (this.has("venomTrail") && game.player.isMoving) {
      this.state.trailTimer -= deltaTime;

      if (this.state.trailTimer <= 0) {
        const scaling = getEvolutionRankScaling("venomTrail", this.getRank("venomTrail"));
        this.state.trailTimer = scaling.trailInterval ?? 0.22;
        spawnVenomTrail(game, scaling);
      }
    }

    if (this.has("thunderstorm")) {
      this.state.stormTimer -= deltaTime;

      if (this.state.stormTimer <= 0) {
        const scaling = getEvolutionRankScaling("thunderstorm", this.getRank("thunderstorm"));
        this.state.stormTimer = scaling.stormInterval ?? 4;
        pulseThunderstorm(game, scaling);
      }
    }

    if (this.has("spiritPack")) {
      updateSpiritPack(game, this, deltaTime);
    }

    if (this.state.shadowEliteBuff > 0) {
      this.state.shadowEliteBuff = Math.max(0, this.state.shadowEliteBuff - deltaTime);
    }

    tickEnemyStatuses(deltaTime, game);
    updateBuildFamilyEffects(game, deltaTime);
  }
}

function formatScalingPreview(evolutionId, scaling) {
  switch (evolutionId) {
    case "infernoClaws":
      return `Next: ${Math.round(scaling.burnDamage)} burn / ${scaling.burnDuration.toFixed(1)}s`;
    case "blizzardFang":
      return `Next: ${Math.round(scaling.novaRadius)} radius frost nova`;
    case "thunderstorm":
      return `Next: ${scaling.chainCount} chain bolts`;
    case "venomTrail":
      return `Next: ${Math.round(scaling.trailRadius)} trail radius`;
    case "shadowForm":
      return `Next: ${Math.round(scaling.eliteBuffDuration)}s elite buff`;
    case "spiritPack":
      return `Next: ${scaling.spiritCount} spirits / ${Math.round(scaling.biteDamage)} bite`;
    default:
      return "Power increases";
  }
}

function pulseThunderstorm(game, scaling) {
  const living = game.enemies.filter((enemy) => !enemy.isDead);
  const strikes = scaling.stormStrikes ?? 3;
  const damage = Math.round(scaling.stormDamage ?? 12);

  for (let index = 0; index < strikes && living.length > 0; index += 1) {
    const pick = living[Math.floor(Math.random() * living.length)];
    strikeEvolutionDamage(game, pick, damage);
    game.feedback.spawnBurst?.(pick.position.x, pick.position.y, "#ffe09a", 7);
  }

  game.feedback.spawnBurst?.(game.player.position.x, game.player.position.y, "#ffe09a", 10);
}

function updateSpiritPack(game, system, deltaTime) {
  const rank = system.getRank("spiritPack");
  const scaling = getEvolutionRankScaling("spiritPack", rank);
  const spiritCount = scaling.spiritCount ?? 2;

  while (system.state.spiritAngles.length < spiritCount) {
    system.state.spiritAngles.push({
      angle: (Math.PI * 2 * system.state.spiritAngles.length) / spiritCount,
      biteTimer: 0.15 * system.state.spiritAngles.length,
    });
  }

  while (system.state.spiritAngles.length > spiritCount) {
    system.state.spiritAngles.pop();
  }

  const orbitRadius = scaling.orbitRadius ?? 50;
  const biteRadius = scaling.biteRadius ?? 76;
  const summonBonus = game.legendaryRelicSystem?.getSummonBonus() ?? 0;
  const biteDamage = Math.round((scaling.biteDamage ?? 9) * (1 + summonBonus));
  const biteInterval = (scaling.biteInterval ?? 0.85) / (1 + summonBonus * 0.35);
  const { x, y } = game.player.position;

  for (const spirit of system.state.spiritAngles) {
    spirit.angle += deltaTime * 2.6;
    spirit.biteTimer -= deltaTime;

    if (spirit.biteTimer > 0) {
      continue;
    }

    spirit.biteTimer = biteInterval;
    const sx = x + Math.cos(spirit.angle) * orbitRadius;
    const sy = y + Math.sin(spirit.angle) * orbitRadius;
    let nearest = null;
    let nearestDist = biteRadius;

    for (const enemy of game.enemies) {
      if (enemy.isDead) {
        continue;
      }

      const dx = enemy.position.x - sx;
      const dy = enemy.position.y - sy;
      const dist = Math.hypot(dx, dy);

      if (dist <= nearestDist) {
        nearest = enemy;
        nearestDist = dist;
      }
    }

    if (nearest) {
      strikeEvolutionDamage(game, nearest, biteDamage);
      game.feedback.spawnBurst?.(nearest.position.x, nearest.position.y, "#7ee787", 4);
    }
  }
}

function pulseBlizzardNova(game, scaling) {
  const radius = scaling.novaRadius ?? 120;

  for (const enemy of game.enemies) {
    if (enemy.isDead) {
      continue;
    }

    const dx = enemy.position.x - game.player.position.x;
    const dy = enemy.position.y - game.player.position.y;

    if (dx * dx + dy * dy <= radius * radius) {
      applySlow(enemy, scaling.slowStrength ?? 0.3, scaling.slowDuration ?? 1.6, game);

      if (Math.random() < (scaling.freezeChance ?? 0.1)) {
        applyFreeze(enemy, scaling.freezeDuration ?? 0.8, game);
      }
    }
  }

  game.feedback.spawnBurst?.(
    game.player.position.x,
    game.player.position.y,
    "#9ad8ff",
    12,
  );
}

function spawnVenomTrail(game, scaling) {
  const { x, y } = game.player.position;
  const radius = scaling.trailRadius ?? 42;

  game.feedback.spawnBurst?.(x, y, "#61e37c", 6);

  for (const enemy of game.enemies) {
    if (enemy.isDead) {
      continue;
    }

    const dx = enemy.position.x - x;
    const dy = enemy.position.y - y;

    if (dx * dx + dy * dy <= radius * radius) {
      applyPoison(enemy, scaling.poisonDamage ?? 2, scaling.poisonDuration ?? 2, game);
    }
  }
}

function tickEnemyStatuses(deltaTime, game) {
  for (const enemy of game.enemies) {
    if (enemy.isDead) {
      continue;
    }

    if (enemy.burnTime > 0) {
      enemy.burnTime -= deltaTime;
      enemy.burnTick = (enemy.burnTick ?? 0) - deltaTime;

      if (enemy.burnTick <= 0) {
        enemy.burnTick = 0.45;
        onBurnTick(game, enemy);

        if (enemy.health <= 0) {
          enemy.isDead = true;
          enemy.deathLinger = 0.34;
          onBuildFamilyEnemyDeath(game, enemy);
        }
      }
    }

    if (enemy.poisonTime > 0) {
      enemy.poisonTime -= deltaTime;
      enemy.poisonTick = (enemy.poisonTick ?? 0) - deltaTime;

      if (enemy.poisonTick <= 0) {
        enemy.poisonTick = 0.5;
        enemy.health -= onPoisonTick(game, enemy);

        if (enemy.health <= 0) {
          enemy.isDead = true;
          enemy.deathLinger = 0.34;
          onBuildFamilyEnemyDeath(game, enemy);
        }
      }
    }

    if (enemy.slowTime > 0) {
      enemy.slowTime -= deltaTime;

      if (enemy.slowTime <= 0) {
        enemy.speed = enemy.baseSpeed ?? enemy.speed;
      }
    }
  }
}

function applySlow(enemy, strength, duration, game = null) {
  if (!enemy.baseSpeed) {
    enemy.baseSpeed = enemy.speed;
  }

  const finalDuration = game ? modifySlowDuration(game, duration) : duration;
  enemy.slowTime = Math.max(enemy.slowTime ?? 0, finalDuration);
  enemy.speed = enemy.baseSpeed * (1 - strength);

  if (game) {
    onSlowApplied(game, enemy);
  }
}

export function applyBurn(enemy, damage, duration, game = null) {
  const wasBurning = (enemy.burnTime ?? 0) > 0;
  enemy.burnDps = Math.max(enemy.burnDps ?? 0, damage);
  enemy.burnTime = Math.max(enemy.burnTime ?? 0, duration);

  if (game?.questSystem && !wasBurning) {
    game.questSystem.onEnemyBurned();
  }
}

export function applyPoison(enemy, damage, duration, game = null) {
  enemy.poisonDps = Math.max(enemy.poisonDps ?? 0, damage);
  enemy.poisonTime = Math.max(enemy.poisonTime ?? 0, duration);
}

export { applySlow };
