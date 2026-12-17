import { GameConfig } from "../config/GameConfig.js";
import { randomBetween } from "../core/MathUtils.js";
import { getSubBiomeDefinition, buildSubBiomeWorld } from "../config/SubBiomeDefinitions.js";
import { applyEnemyModifier } from "../config/EnemyModifiers.js";
import { boostEliteStats, pickAllowedModifier } from "./runEvents/shared.js";
import { Enemy } from "../entities/Enemy.js";
import { SubBiomeRewardSystem } from "./SubBiomeRewardSystem.js";
import { applyPlayerHeal } from "./BuildFamilyEffects.js";

const SUB_BIOME_TAG = "subBiome";

export class SubBiomeSystem {
  constructor() {
    this.rewardSystem = new SubBiomeRewardSystem();
    this.reset();
  }

  reset() {
    if (this.stash) {
      GameConfig.world.wrapWorld = this.wrapWorldBefore;
    }

    this.active = false;
    this.phase = "idle";
    this.phaseTimer = 0;
    this.elapsed = 0;
    this.definition = null;
    this.world = null;
    this.arenaCenter = { x: 0, y: 0 };
    this.arenaRadius = 420;
    this.stash = null;
    this.poiInstance = null;
    this.combatTag = null;
    this.currentWave = 0;
    this.waveTimer = 0;
    this.waveSpawned = false;
    this.herbs = [];
    this.herbsCollected = 0;
    this.portalActive = false;
    this.rewardGranted = false;
    this.expired = false;
    this.portalDelay = 0;
    this.rewardSummary = null;
    this.bannerTimer = 0;
    this.objectiveText = "";
    this.wrapWorldBefore = true;
    this.screenTransition = null;
  }

  isActive() {
    return (
      this.active
      || this.phase === "fadeOut"
      || this.phase === "fadeIn"
      || this.phase === "fadeOutExit"
      || this.phase === "fadeInExit"
    );
  }

  getConfig() {
    return GameConfig.subBiomes ?? {};
  }

  beginEnter(game, poiInstance, poiDefinition) {
    if(game.expedition?.gate)return false;
    const subBiomeId = poiDefinition.subBiomeId ?? poiDefinition.id;
    const definition = getSubBiomeDefinition(subBiomeId);

    if (!definition || this.isActive()) {
      return false;
    }

    this.reset();
    this.active = true;
    this.definition = definition;
    this.poiInstance = poiInstance;
    this.canRescue=definition.rescueMedicineCatId&&
      !game.saveData.rescuedCats?.unlocked?.includes(definition.rescueMedicineCatId);
    this.combatTag = `subbiome-${poiInstance.instanceId}`;
    this.objectiveText = definition.objective;
    this.bannerTimer = 4.5;

    const config = this.getConfig();
    const origin = config.arenaOrigin ?? { x: 14000, y: 14000 };
    this.arenaCenter = { x: origin.x, y: origin.y };
    this.arenaRadius = config.arenaRadius ?? 420;
    this.wrapWorldBefore = GameConfig.world.wrapWorld;

    this.stash = {
      playerPosition: { ...game.player.position },
      overworldWorld: game.cachedRenderWorld,
      overworldWorldId: game.cachedRenderWorldId,
      enemies: [...game.enemies],
      xpGems: [...game.xpGems],
      coinPickups: [...game.coinPickups],
      chests: [...game.chests],
      projectiles: [...game.projectiles],
      hazards: [...game.hazardSystem.hazards],
      hazardProjectiles: [...game.hazardSystem.projectiles],
    };

    game.enemies = [];
    game.xpGems = [];
    game.coinPickups = [];
    game.chests = [];
    game.projectiles = [];
    game.hazardSystem.hazards = [];
    game.hazardSystem.projectiles = [];

    this.world = buildSubBiomeWorld(definition);
    if(definition.id==="herbGrove"){
      this.world.subBiomeTint="#0a23431a";
      this.world.ambientOverlayColor="#17358312";
    }
    this.startFadeOut(game);
    return true;
  }

  startFadeOut(game) {
    this.phase = "fadeOut";
    this.phaseTimer = 0;
    game.state = "subBiome";
    this.screenTransition = this.createTransition(definitionFill(this.definition));
  }

  createTransition(fill) {
    const config = this.getConfig();
    return {
      fill: fill ?? "#0a0a12",
      duration: config.fadeDuration ?? 0.55,
      timer: 0,
    };
  }

  get underground(){
    return this.definition?.id==="undercroft"&&this.phase!=="fadeOut"&&this.phase!=="fadeInExit";
  }

  enterArena(game) {
    if(this.definition.id==="undercroft")game.combat.craft.clear();
    const config = this.getConfig();

    GameConfig.world.wrapWorld = false;
    game.player.position.x = this.arenaCenter.x;
    game.player.position.y = this.arenaCenter.y;
    game.camera.snapTo(game.player.position);

    game.worldMap.applyWorld(this.world);
    game.cachedRenderWorld = this.world;
    game.cachedRenderWorldId = this.world.id;
    game.biomeAmbience.setWorld(this.world);
    game.feedback.onBiomeTransition?.();

    this.spawnContent(game);

    this.phase = "fadeIn";
    this.phaseTimer = 0;
    this.screenTransition = this.createTransition(this.world.transitionFill);
    this.elapsed = 0;
    this.bannerTimer = config.bannerDuration ?? 4.5;
  }

  spawnContent(game) {
    const definition = this.definition;

    if (definition.objectiveType === "collectHerbs") {
      this.spawnHerbs(definition);
      return;
    }

    if (definition.objectiveType === "combatSingle") {
      this.spawnCombatWave(game, definition.combat, 0);
      return;
    }

    if (definition.objectiveType === "combatWaves") {
      this.currentWave = 0;
      this.waveTimer = 0;
      this.waveSpawned = false;
      this.scheduleWave(game, 0);
    }
  }

  spawnHerbs(definition) {
    const herbConfig = definition.herbs ?? {};
    const total = herbConfig.total ?? 7;
    const radius = herbConfig.spawnRadius ?? 200;
    this.herbs = [];

    for (let index = 0; index < total; index += 1) {
      const angle = (Math.PI * 2 * index) / total + randomBetween(-0.2, 0.2);
      // Keep all seven leaves distinct, clear of the arrival and return point.
      const distance = randomBetween(radius * .84, radius * 1.33);
      this.herbs.push({
        x: this.arenaCenter.x + Math.cos(angle) * distance,
        y: this.arenaCenter.y + Math.sin(angle) * distance,
        radius: 18,
        bobPhase: Math.random() * Math.PI * 2,
        collected: false,
        heal: herbConfig.healPerHerb ?? 0.06,
      });
    }

    this.herbsCollected = 0;
  }

  scheduleWave(game, waveIndex) {
    const waves = this.definition.combat?.waves ?? [{ count: this.definition.combat?.eliteCount ?? 3 }];

    if (waveIndex >= waves.length) {
      return;
    }

    const wave = waves[waveIndex];
    this.currentWave = waveIndex;
    this.waveSpawned = false;
    this.waveTimer = wave.delay ?? 0;

    if (this.waveTimer <= 0) {
      this.spawnCombatWave(game, { ...this.definition.combat, ...wave }, waveIndex);
      this.waveSpawned = true;
    }
  }

  spawnCombatWave(game, combatConfig, waveIndex = 0) {
    const world = game.spawner.getWaveDirector().getCurrentWorld(game.biomeTime);
    const waveDirector = game.spawner.getWaveDirector();
    const count = combatConfig.count ?? combatConfig.eliteCount ?? 3;
    const radius = combatConfig.spawnRadius ?? 130;
    const boost = combatConfig.eliteBoost ?? 1.1;

    for (let index = 0; index < count; index += 1) {
      const angle = (Math.PI * 2 * index) / count + randomBetween(-0.25, 0.25);
      const distance = radius * (0.55 + Math.random() * 0.45);
      const type = waveDirector.pickEnemyType(game.biomeTime);
      const enemy = new Enemy(
        this.arenaCenter.x + Math.cos(angle) * distance,
        this.arenaCenter.y + Math.sin(angle) * distance,
        type,
        {
          healthMultiplier: waveDirector.getHealthMultiplier(game.survivalTime, game.bossDefeatedCount),
          speedMultiplier: waveDirector.getSpeedMultiplier(game.survivalTime),
          enemyPack: world.enemyPack,
          worldId: world.id,
        },
      );

      const modifierId = pickAllowedModifier(game.survivalTime);

      if (modifierId) {
        applyEnemyModifier(enemy, modifierId);
      }

      boostEliteStats(enemy, boost);
      if(this.definition.id==="undercroft"){
        enemy.worldId="boneCrypt";
        enemy.renderSize=Math.max(119,enemy.renderSize);
      }
      enemy.subBiomeTag = SUB_BIOME_TAG;
      enemy.poiCombatTag = this.combatTag;
      game.enemies.push(enemy);
    }

    if (waveIndex > 0) {
      this.objectiveText = `Wave ${waveIndex + 1} — fight!`;
      this.bannerTimer = 2.2;
    }
  }

  update(deltaTime, game) {
    if (!this.isActive()) {
      return;
    }

    const step = deltaTime * (game.timeScale ?? 1);
    this.updateTransition(step, game);

    if (
      this.phase === "fadeOut"
      || this.phase === "fadeOutExit"
      || this.phase === "fadeIn"
      || this.phase === "fadeInExit"
    ) {
      return;
    }

    if (this.phase !== "active" && this.phase !== "portal") {
      return;
    }

    this.elapsed += step;
    this.bannerTimer = Math.max(0, this.bannerTimer - step);

    if (this.definition?.timeLimit && this.elapsed >= this.definition.timeLimit && !this.portalActive) {
      this.completeObjective(game, true);
    }

    this.clampPlayerToArena(game.player);
    this.updateHerbs(step, game);
    this.updateCombat(step, game);
    this.updatePortal(step, game);
  }

  updateTransition(step, game) {
    if (!this.screenTransition) {
      return;
    }

    this.screenTransition.timer += step;
    const duration = this.screenTransition.duration ?? 0.55;

    if (this.phase === "fadeOut" && this.screenTransition.timer >= duration) {
      this.enterArena(game);
      return;
    }

    if (this.phase === "fadeIn" && this.screenTransition.timer >= duration) {
      this.phase = "active";
      this.screenTransition = null;
      return;
    }

    if (this.phase === "fadeOutExit" && this.screenTransition.timer >= duration) {
      this.restoreOverworld(game);
      this.phase = "fadeInExit";
      this.phaseTimer = 0;
      this.screenTransition = this.createTransition(this.stash?.overworldWorld?.transitionFill ?? "#141820");
      return;
    }

    if (this.phase === "fadeInExit" && this.screenTransition.timer >= duration) {
      this.finishExit(game);
    }
  }

  updateHerbs(step, game) {
    if (this.definition?.objectiveType !== "collectHerbs" || this.portalActive) {
      return;
    }

    const required = this.definition.herbs?.required ?? 5;
    const playerPos = game.player.position;
    const pickupRadius = game.player.pickupRadius + 10;

    for (const herb of this.herbs) {
      if (herb.collected) {
        continue;
      }

      herb.bobPhase += step * 3.2;
      const distance = Math.hypot(playerPos.x - herb.x, playerPos.y - herb.y);

      if (distance <= pickupRadius + herb.radius) {
        herb.collected = true;
        this.herbsCollected += 1;
        applyPlayerHeal(game, game.player.maxHealth * (herb.heal ?? 0.06));
        game.feedback.spawnBurst(herb.x, herb.y, "#7ecf8a", 8);
        game.feedback.audio.play("xpPickup");
        if(this.herbsCollected>=required)break;
      }
    }

    const remaining = required - this.herbsCollected;

    if (remaining > 0) {
      this.objectiveText = `Gather herbs (${this.herbsCollected}/${required})`;
    } else if (!this.portalActive) {
      this.completeObjective(game, false);
    }
  }

  updateCombat(step, game) {
    if (this.portalActive) {
      return;
    }

    const objectiveType = this.definition?.objectiveType;

    if (objectiveType !== "combatSingle" && objectiveType !== "combatWaves") {
      return;
    }

    if (objectiveType === "combatWaves" && !this.waveSpawned) {
      this.waveTimer -= step;

      if (this.waveTimer <= 0) {
        const waves = this.definition.combat?.waves ?? [];
        this.spawnCombatWave(game, { ...this.definition.combat, ...waves[this.currentWave] }, this.currentWave);
        this.waveSpawned = true;
      }

      return;
    }

    const living = game.enemies.some((enemy) => !enemy.isDead && enemy.subBiomeTag === SUB_BIOME_TAG);

    if (living) {
      return;
    }

    if (objectiveType === "combatWaves") {
      const waves = this.definition.combat?.waves ?? [];
      const nextWave = this.currentWave + 1;

      if (nextWave < waves.length) {
        this.scheduleWave(game, nextWave);
        return;
      }
    }

    this.completeObjective(game, false);
  }

  completeObjective(game, timedOut) {
    if (this.portalActive) {
      return;
    }

    this.portalActive = true;
    this.phase = "portal";
    this.objectiveText = "Return through the portal at the center";
    this.bannerTimer = 3.5;

    if(this.definition.objectiveType==="collectHerbs"){
      this.portalDelay=1;
      if(timedOut){
        this.expired=true;
        this.rewardSummary="Time ran out. You keep the healing from each herb.";
        return;
      }
      game.feedback.audio.play("sanctuaryBell");
    }
    if(this.definition.id==="undercroft"){
      this.portalDelay=.9;
      this.expired=timedOut;
      this.rewardGranted=!timedOut;
      this.swift=!timedOut&&this.elapsed<=15;
      this.rewardSummary=timedOut?"Time ran out. Return to the surface.":this.definition.rewardSummary;
      return;
    }
    if (!this.rewardGranted) {
      this.rewardGranted = true;
      this.rewardSummary = this.rewardSystem.grant(
        game,
        this.definition.rewardProfile,
        this.definition,
        { arenaCenter: this.arenaCenter },
      );
    }

    game.feedback.spawnBurst(this.arenaCenter.x, this.arenaCenter.y, "#b06cff", 14);
  }

  updatePortal(step, game) {
    if (!this.portalActive || this.phase !== "portal") {
      return;
    }

    const playerPos = game.player.position;
    this.portalDelay=Math.max(0,this.portalDelay-step);
    if(this.portalDelay>0)return;
    const portalRadius = 52;
    const distance = Math.hypot(playerPos.x - this.arenaCenter.x, playerPos.y - this.arenaCenter.y);

    if (distance <= portalRadius + game.player.pickupRadius) {
      this.beginExit(game);
    }
  }

  beginExit(game) {
    this.phase = "fadeOutExit";
    this.phaseTimer = 0;
    this.portalActive = false;
    this.screenTransition = this.createTransition(this.world?.transitionFill ?? "#0a0a12");
  }

  restoreOverworld(game) {
    if(this.definition?.id==="undercroft")game.combat.craft.clear();
    const stash = this.stash;

    if (!stash) {
      return;
    }

    game.player.position.x = stash.playerPosition.x;
    game.player.position.y = stash.playerPosition.y;
    game.camera.snapTo(game.player.position);

    game.enemies = stash.enemies;
    game.xpGems = stash.xpGems;
    game.coinPickups = stash.coinPickups;
    game.chests = stash.chests;
    game.projectiles = stash.projectiles;
    game.hazardSystem.hazards = stash.hazards;
    game.hazardSystem.projectiles = stash.hazardProjectiles;

    GameConfig.world.wrapWorld = this.wrapWorldBefore;

    const overworld = stash.overworldWorld;

    if (overworld) {
      game.worldMap.applyWorld(overworld);
      game.cachedRenderWorld = overworld;
      game.cachedRenderWorldId = stash.overworldWorldId ?? overworld.id;
      game.biomeAmbience.setWorld(overworld);
    }
  }

  finishExit(game) {
    const summary = this.rewardSummary ?? this.definition?.rewardSummary ?? "Sub-biome cleared";
    const poi = this.poiInstance;

    if(poi?.adventure){
      const ad=game.combat.adventure;
      if(this.rewardGranted){
        ad.site.swift=this.swift;
        ad.finish(game);
      }else ad.site.done=true;
      game.player.invincibilityTime=Math.max(1.5,game.player.invincibilityTime);
    }else if (poi && game.poiSystem) {
      if(this.expired){
        // Retire the marker without crediting a successful journal entry.
        poi.completed=true;poi.despawnTimer=1.2;
      }else game.poiSystem.finishPOI(game, poi, summary);
    }

    this.reset();
    game.state = "playing";
    game.feedback.onBiomeTransition?.();
  }

  clampPlayerToArena(player) {
    const dx = player.position.x - this.arenaCenter.x;
    const dy = player.position.y - this.arenaCenter.y;
    const distance = Math.hypot(dx, dy);
    const maxDistance = this.arenaRadius - 24;

    if (distance > maxDistance && distance > 0) {
      const scale = maxDistance / distance;
      player.position.x = this.arenaCenter.x + dx * scale;
      player.position.y = this.arenaCenter.y + dy * scale;
    }
  }

  getScreenFadeAlpha() {
    if (!this.screenTransition) {
      return 0;
    }

    const duration = this.screenTransition.duration ?? 0.55;
    const progress = Math.min(1, this.screenTransition.timer / duration);

    if (this.phase === "fadeOut" || this.phase === "fadeOutExit") {
      return progress;
    }

    if (this.phase === "fadeIn" || this.phase === "fadeInExit") {
      return 1 - progress;
    }

    return 0;
  }

  getHudPayload() {
    if (!this.isActive() || this.phase === "fadeOut") {
      return null;
    }

    return {
      grove:this.definition?.objectiveType==="collectHerbs",
      count:this.herbsCollected,required:this.definition?.herbs?.required,
      reward:this.rewardSummary,expired:this.expired,canRescue:this.canRescue,
      name: this.definition?.name ?? "Hidden Area",
      objective: this.objectiveText || this.definition?.objective,
      bannerAlpha: this.bannerTimer > 0 ? Math.min(1, this.bannerTimer / 0.5) : 0.85,
      portalActive: this.portalActive,
      elapsed: this.elapsed,
      timeLimit: this.definition?.timeLimit ?? 90,
      tintColor: this.definition?.tintColor ?? null,
    };
  }

  getHerbPickups() {
    if (this.portalActive || this.rewardGranted || this.expired) return [];
    return this.herbs.filter((herb) => !herb.collected);
  }

  getPortalMarker() {
    if (!this.portalActive) {
      return null;
    }

    return {
      x: this.arenaCenter.x,
      y: this.arenaCenter.y,
      radius: 52,
      bobPhase: this.elapsed * 2.4,
    };
  }

  getWorldOverlay() {
    if (!this.active || !this.world) {
      return null;
    }

    return {
      tint: this.world.subBiomeTint ?? this.definition?.tintColor ?? null,
    };
  }
}

function definitionFill(definition) {
  return definition?.transitionFill ?? "#0a0a12";
}
