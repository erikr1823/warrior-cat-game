import { FinishEffects } from "./FinishEffects.js";
import { GameConfig } from "../config/GameConfig.js";
import { AudioSystem } from "./AudioSystem.js";
import { ParticleSystem } from "./ParticleSystem.js";
import { FeelEvent, GameFeelEvents } from "./GameFeelEvents.js";
import { FloatingLabel } from "../entities/FloatingLabel.js";

const DEATH_COLORS = {
  slime: "#68a850",
  zombie: "#7a9a68",
  brainZombie: "#b86868",
  vikingUndead: "#8898a8",
  skeletonUndead: "#d0d4dc",
  popstarUndead: "#e868a8",
  knightUndead: "#788898",
  greenDragon: "#58a848",
  polarDogBoss: "#d8e4f0",
  spottedDogBoss: "#d0a858",
  reaperBoss: "#686878",
  skeletonCaptain: "#d0d4dc",
  bat: "#d8c4a0",
  brute: "#6a5040",
  crawler: "#8a78c8",
  elite: "#ffc86a",
  boss: "#ff6a58",
  wolfPouncer: "#9ec4e8",
  skeletonArcher: "#c8d0d8",
  shieldBrute: "#788898",
  goblinRunner: "#78a858",
  necromancer: "#a868c8",
  fireImp: "#ff7848",
  iceWraith: "#88d8ff",
  castleKnight: "#b8a878",
};

export class FeedbackSystem {
  constructor(game) {
    this.game = game;
    this.audio = new AudioSystem();
    this.finishes = new FinishEffects();
    this.particles = new ParticleSystem(GameConfig.feedback.maxParticles ?? 220);
    this.lowHealthPulse = 0;
    this.dustCooldown = 0;
    this.impactCooldown = 0;
    this.syncSettingsFromSave();
  }

  syncSettingsFromSave() {
    this.audio.setMuted(Boolean(this.game.saveData.settings?.muted));
    const savedVolume = Number(this.game.saveData.settings?.volume);
    this.audio.setVolume(Number.isFinite(savedVolume) ? savedVolume : 1);
  }

  syncMuteFromSave() {
    this.syncSettingsFromSave();
  }

  setVolume(volume) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.audio.setVolume(clamped);

    const previous = Number(this.game.saveData.settings?.volume ?? 1);
    if (Math.abs(previous - clamped) < 0.005) {
      return clamped;
    }

    this.game.saveData.settings = {
      ...this.game.saveData.settings,
      volume: clamped,
    };
    this.game.saveSystem.save(this.game.saveData);
    return clamped;
  }

  getVolume() {
    return this.audio.getVolume();
  }

  toggleMute() {
    const muted = !this.audio.isMuted();
    this.audio.setMuted(muted);
    this.game.saveData.settings = {
      ...this.game.saveData.settings,
      muted,
    };
    this.game.saveSystem.save(this.game.saveData);
    return muted;
  }

  isMuted() {
    return this.audio.isMuted();
  }

  ensureAudio() {
    if (navigator.userActivation?.hasBeenActive === false) return;
    if (!this.audio.isMuted() && this.audio.getVolume() > 0) {
      this.audio.ensureContext();
      this.audio.ensureMusic();
    }
  }

  syncMusic(state) {
    this.audio.syncMusicState(state, this.game);
  }

  update(deltaTime) {
    this.audio.update(deltaTime);
    this.particles.update(deltaTime);
    this.finishes.update(deltaTime);
    if(this.xpFlash>0)this.xpFlash-=deltaTime;
    this.impactCooldown = Math.max(0,this.impactCooldown-deltaTime);
    this.dustCooldown = Math.max(0, this.dustCooldown - deltaTime);

    const player = this.game.player;
    if (player && player.maxHealth > 0) {
      const healthRatio = player.health / player.maxHealth;

      if (healthRatio > 0 && healthRatio < 0.25) {
        this.lowHealthPulse += deltaTime * 4;
      } else {
        this.lowHealthPulse = 0;
      }
    }
  }

  clearRunEffects() {
    this.particles.clear();
    this.finishes.clear();
    this.xpFlash=0;
    this.impactCooldown = 0;
  }

  onShoot() {
    this.audio.play("shoot");
    GameFeelEvents.emit(FeelEvent.Shoot);
  }

  onEnemyHit(enemy, options = {}) {
    const { isCrit = false, x = enemy.position.x, y = enemy.position.y } = options;

    this.particles.emitSparkles(x, y, isCrit ? "#ffe09a" : "#fff4dc", isCrit ? 6 : 3);
    this.particles.emitBurst(x, y, isCrit ? "#ffb347" : "#ffd27e", isCrit ? 5 : 3, {
      speed: isCrit ? 120 : 80,
      size: isCrit ? 4 : 3,
      life: 0.18,
      gravity: 140,
    });
    this.audio.play("enemyHit");
    GameFeelEvents.emit(isCrit ? FeelEvent.Crit : FeelEvent.Hit, { enemy, isCrit, x, y });

    if (isCrit && !this.impactCooldown) {
      this.impactCooldown = 0.32;
      this.game.startScreenShake(
        GameConfig.feel?.critShakeAmount ?? 3,
        GameConfig.feel?.critShakeDuration ?? 0.1,
      );
      this.game.addHitStop(0.034);
    }
  }

  onEnemyDeath(enemy, hit = {}) {
    const accent = this.finishes.trigger(enemy,hit,this.audio);
    const color = accent ?? DEATH_COLORS[enemy.type] ?? "#ffe296";
    const count = enemy.isBoss ? 22 : enemy.isElite || enemy.isEliteModified ? 12 : 6;

    this.particles.emitBurst(enemy.position.x, enemy.position.y, color, count, {
      speed: enemy.isBoss ? 210 : enemy.isElite || enemy.isEliteModified ? 175 : 155,
      size: enemy.isBoss ? 7 : 5,
      life: enemy.isBoss ? 0.58 : 0.45,
    });
    this.particles.emitSparkles(enemy.position.x, enemy.position.y, "#fff4dc", enemy.isBoss ? 12 : 3);

    if (enemy.isElite || enemy.isEliteModified) {
      if(!enemy.isBoss)this.game.vault?.discover(this.game,true);
      this.game.startScreenShake(
        GameConfig.feel?.eliteDeathShakeAmount ?? 4,
        GameConfig.feel?.eliteDeathShakeDuration ?? 0.14,
      );
    }

    GameFeelEvents.emit(FeelEvent.Death, { enemy });
  }

  onXPCollect(x, y, tier = "small") {
    const colors = {
      small: "#48a7ff",
      green: "#61e37c",
      red: "#ff5c5c",
    };

    this.particles.emitSparkles(x, y, colors[tier] ?? colors.small, tier === "red" ? 9 : 4);
    this.particles.emitBurst(x, y, colors[tier] ?? colors.small, tier === "red" ? 5 : 2, {
      speed: 95,
      size: 4,
      life: 0.28,
      gravity: 60,
    });
    this.xpFlash=.19;
    this.xpTint=colors[tier]??colors.small;
    this.audio.play("xpPickup");
    GameFeelEvents.emit(FeelEvent.Pickup, { x, y, tier });
  }

  onCoinCollect(x, y, amount = 1) {
    this.particles.emitSparkles(x, y, "#ffe09a", 6);
    GameFeelEvents.emit(FeelEvent.CoinPickup, { x, y, amount });
  }

  onMagnetSpawn(x, y, source = "unknown") {
    this.particles.emitSparkles(x, y, "#43a9ff", 8);
    this.particles.emitBurst(x, y, "#9ad8ff", 10, {
      speed: 70,
      size: 4,
      life: 0.35,
      gravity: 20,
    });
    this.audio.play("magnetSpawn");
    GameFeelEvents.emit(FeelEvent.MagnetSpawn, { x, y, source });
  }

  emitMagnetSparkle(x, y) {
    this.particles.emitSparkles(x, y, "#b8dcff", 3);
  }

  onMagnetPickup(x, y) {
    this.particles.emitBurst(x, y, "#43a9ff", 28, {
      speed: 260,
      size: 7,
      life: 0.72,
      gravity: 40,
    });
    this.particles.emitSparkles(x, y, "#9ad8ff", 16);
    this.game.floatingLabels.push(
      new FloatingLabel(x, y - 24, "MAGNET!", {
        color: "#9ad8ff",
        outline: "#102030",
        life: 1.2,
        velocityY: -88,
      }),
    );
    this.game.startScreenShake(8, 0.22);
    this.audio.play("magnetPickup");
    GameFeelEvents.emit(FeelEvent.MagnetPickup, { x, y });
  }

  onMagnetCollecting() {
    this.audio.play("magnetCollecting");
    GameFeelEvents.emit(FeelEvent.MagnetCollecting, {
      x: this.game.player.position.x,
      y: this.game.player.position.y,
    });
  }

  onPlayerDamage() {
    this.game.startScreenShake(
      GameConfig.feedback.screenShakeDamageAmount,
      GameConfig.feedback.screenShakeDamageDuration,
    );
    this.audio.play("playerDamage");
    GameFeelEvents.emit(FeelEvent.PlayerDamage);
  }

  onLevelUp() {
    this.game.startScreenShake(
      GameConfig.feel?.levelUpShakeAmount ?? 5,
      GameConfig.feel?.levelUpShakeDuration ?? 0.22,
    );
    this.particles.emitBurst(
      this.game.player.position.x,
      this.game.player.position.y,
      "#ffe09a",
      14,
      { speed: 130, size: 5, life: 0.4, gravity: 90 },
    );
    this.audio.play("levelUp");
    GameFeelEvents.emit(FeelEvent.LevelUp);
  }

  onChestOpen() {
    this.game.startScreenShake(
      GameConfig.feedback.screenShakeChestAmount ?? 6,
      GameConfig.feedback.screenShakeChestDuration ?? 0.18,
    );
    this.audio.play("chestOpen");
    GameFeelEvents.emit(FeelEvent.ChestOpen);
  }

  onChestSpawn(x, y, tierDef) {
    this.particles.emitSparkles(x, y, tierDef?.color ?? "#ffe09a", 8);
    this.particles.emitBurst(x, y, tierDef?.color ?? "#ffe09a", 6, {
      speed: 90,
      size: 4,
      life: 0.35,
      gravity: 50,
    });
  }

  emitChestSparkle(x, y, color = "#ffe09a") {
    this.particles.emitSparkles(x, y, color, 2);
  }

  onBossSpawn(boss) {
    this.game.startScreenShake(
      GameConfig.feel?.bossSpawnShakeAmount ?? 6,
      GameConfig.feel?.bossSpawnShakeDuration ?? 0.28,
    );
    GameFeelEvents.emit(FeelEvent.BossSpawn, { boss });
  }

  onBossAttack(x, y) {
    this.game.startScreenShake(
      GameConfig.feel?.bossAttackShakeAmount ?? 3.5,
      GameConfig.feel?.bossAttackShakeDuration ?? 0.12,
    );
    GameFeelEvents.emit(FeelEvent.BossAttack, { x, y });
  }

  onBossPhaseChange(boss, phase, phaseDef) {
    const x = boss.position.x;
    const y = boss.position.y;
    this.particles.emitBurst(x, y, "#ff5a4a", 22, {
      speed: 260,
      size: 8,
      life: 0.55,
      gravity: 40,
    });
    this.particles.emitBurst(x, y, "#ffe09a", 14, {
      speed: 180,
      size: 6,
      life: 0.45,
      gravity: 30,
    });
    this.game.startScreenShake(
      GameConfig.bosses?.phaseShakeAmount ?? 5,
      GameConfig.bosses?.phaseShakeDuration ?? 0.2,
    );
    boss.hitFlashTime = (GameConfig.enemies.hitFlashTime ?? 0.12) * 2.5;
    GameFeelEvents.emit(FeelEvent.BossAttack, { x, y, phase });
  }

  onBossDefeated(boss) {
    const x = boss.position.x;
    const y = boss.position.y;
    this.particles.emitBurst(x, y, "#ffe09a", 32, {
      speed: 320,
      size: 9,
      life: 0.75,
      gravity: 60,
    });
    this.particles.emitSparkles(x, y, "#fff4dc", 20);
    this.game.addHitStop(GameConfig.bosses?.defeatHitStop ?? 0.1);
    this.audio.play("chestOpen");
    GameFeelEvents.emit(FeelEvent.BossSpawn, { boss, defeated: true });
  }

  onWeaponEvolution() {
    const player = this.game.player;
    this.particles.emitBurst(player.position.x, player.position.y, "#ffe09a", 20, {
      speed: 210,
      size: 6,
      life: 0.6,
      gravity: 80,
    });
    this.game.startScreenShake(
      GameConfig.feedback.screenShakeEvolutionAmount ?? 10,
      GameConfig.feedback.screenShakeEvolutionDuration ?? 0.32,
    );
    this.audio.play("evolution");
    GameFeelEvents.emit(FeelEvent.Evolution);
  }

  onBuildEvolution(evolution) {
    const player = this.game.player;
    const color = evolution?.color ?? "#ffe09a";
    this.particles.emitBurst(player.position.x, player.position.y, color, 24, {
      speed: 230,
      size: 7,
      life: 0.72,
      gravity: 70,
    });
    this.game.startScreenShake(
      GameConfig.feedback.screenShakeEvolutionAmount ?? 10,
      GameConfig.feedback.screenShakeEvolutionDuration ?? 0.32,
    );
    this.audio.play("evolution");
    GameFeelEvents.emit(FeelEvent.Evolution);
  }

  spawnBurst(x, y, color, count = 6) {
    this.particles.emitBurst(x, y, color, count, {
      speed: 140,
      size: 5,
      life: 0.45,
      gravity: 60,
    });
  }

  onGameOver() {
    this.audio.play("gameOver");
  }

  onBiomeTransition() {
    this.audio.play("biomeTransition");
    GameFeelEvents.emit(FeelEvent.BiomeTransition);
  }

  onWorldWrap(position) {
    this.particles.emitSparkles(position.x, position.y, "#b8dcff", 8);
  }

  maybeEmitSprintDust(player) {
    if (!player?.isMoving || this.dustCooldown > 0) {
      return;
    }

    const sprinting = player.dashDuration > 0 || player.traitSpeedBoostTime > 0;
    if (!sprinting) {
      return;
    }

    this.dustCooldown = 0.07;
    this.particles.emitBurst(player.position.x, player.position.y + 18, "#8a7868", 3, {
      speed: 36,
      size: 4,
      life: 0.22,
      gravity: 40,
      drag: 0.88,
    });
  }

  emitImpact(x, y, color = "#ffd27e", count = 4) {
    this.particles.emitSparkles(x, y, color, count);
  }

  getLowHealthPulse() {
    return this.lowHealthPulse;
  }
}
