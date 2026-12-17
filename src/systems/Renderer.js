import { drawHerb } from "../assets/patrol/HerbGrove.js";
import { drawLegend } from "./Legend.js";
import { fittedPose } from "./Armory.js";
import { regionalEnemy } from "../assets/patrol/KingdomArt.js";
import { drawCrown } from "../assets/patrol/RoyalCrown.js";
import { drawMagnet } from "../assets/patrol/RecallMagnet.js";
import { drawSoulShards, scatterSprite } from "../assets/patrol/SoulShards.js";
import { drawMarketMarker } from "./PatrolUI.js";
import { drawPatrolEffects } from "./PatrolEffects.js";
import { drawSpectralArrow } from "./HeroSkills.js";
import { enemyArt, paintMonster, stamp } from "../assets/patrol/PatrolArt.js";
import { clamp } from "../core/MathUtils.js";
import { GameConfig } from "../config/GameConfig.js";
import { getWorldDefinition } from "../config/WorldDefinitions.js";

import { UITheme } from "../config/UITheme.js";
import { getPickupSprite, getProjectileSprite } from "../assets/SpriteCache.js";
import {
  drawAimArrowTip,
  drawArrowProjectile,
  drawBowOverlay,
  isArcherCharacter,
} from "../assets/ArcherVisuals.js";
import { collectCourtyardLights } from "../assets/environment/EnvironmentAssets.js";

const SOURCE_SIZE = GameConfig.sprites.sourceSize;

function glowPhaseAngle(glowPhase, index) {
  return (glowPhase ?? 0) * 0.7 + (index / 6) * Math.PI * 2;
}

function hexToRgba(hex, alpha) {
  const normalized = String(hex ?? "#ffffff").replace("#", "");

  if (normalized.length !== 6) {
    return `rgba(255, 255, 255, ${alpha})`;
  }

  const red = Number.parseInt(normalized.slice(0, 2), 16);
  const green = Number.parseInt(normalized.slice(2, 4), 16);
  const blue = Number.parseInt(normalized.slice(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

export class Renderer {
  constructor(context, width, height) {
    this.context = context;
    this.width = width;
    this.height = height;
    this.screenScratch = { x: 0, y: 0 };
    this.cachedVignetteKey = "";
    this.cachedVignetteGradient = null;
    this.cachedFogKey = "";
    this.cachedFogGradient = null;
  }

  clear() {
    this.context.clearRect(0, 0, this.width, this.height);
  }

  setShake(screenShake) {
    const ctx = this.context;
    const progress = screenShake.duration > 0 ? screenShake.time / screenShake.duration : 0;
    const amount = screenShake.amount * progress;
    const x = (Math.random() * 2 - 1) * amount;
    const y = (Math.random() * 2 - 1) * amount;

    ctx.save();
    ctx.translate(x, y);
  }

  resetTransform() {
    this.context.restore();
  }

  drawBackground(camera, worldMap, world = null, options = {}) {
    const ctx = this.context;

    worldMap.draw(ctx, camera, options.focus ?? null);
    // The fog, ambient tint, region light and vignette are static within a
    // biome. Rasterize them together once instead of shading every pixel
    // several times per frame. Dynamic lights and combat tints stay live.
    // The climate only changes on a phase, season or weather change. Bake
    // the full-screen tints into the same plate as the biome atmosphere.
    const climate=options.climate, effects=climate?.effects;
    const key=[climate?.isEnabled(),effects?.skyTint,effects?.ambientOverlay,
      effects?.seasonGrassTint,effects?.seasonDecorationTint,effects?.visibility,world?.id,worldMap.paintedRegion,world?.fogColor,world?.characterLight,world?.ambientOverlayColor].join("|");
    if (this.atmosphereKey!==key) {
      const plate=this.atmospherePlate??document.createElement("canvas");
      plate.width=this.width;
      plate.height=this.height;
      const brush=plate.getContext("2d");
      brush.globalAlpha = worldMap.paintedRegion ? 0.55 : 1;
      this.drawBiomeAtmosphere(brush,world);
      brush.globalAlpha=1;
      this.drawAmbientVignette(brush,world);
      climate?.drawScreenOverlays(brush,this.width,this.height);
      this.atmosphereKey=key;
      this.atmospherePlate=plate;
    }
    ctx.drawImage(this.atmospherePlate,0,0);
    this.drawCourtyardLights(ctx, camera, worldMap, world);

    if (options.bossActive && world?.bossArenaMood) {
      ctx.save();
      ctx.fillStyle = world.bossArenaMood;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    for (const overlay of options.runEventOverlays ?? []) {
      if (!overlay?.color) {
        continue;
      }

      ctx.save();
      ctx.fillStyle = overlay.color;
      ctx.globalAlpha = overlay.alpha ?? 0.2;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    if (options.subBiomeOverlay?.tint) {
      ctx.save();
      ctx.fillStyle = options.subBiomeOverlay.tint;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }
  }

  drawBiomeAtmosphere(ctx, world) {
    if (!world) {
      return;
    }

    if (world.ambientOverlayColor) {
      ctx.fillStyle = world.ambientOverlayColor;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    this.drawRegionLight(ctx, world);

    if (world.fogColor) {
      const fogKey = `${world.id ?? "default"}:${world.fogColor}`;

      if (this.cachedFogKey !== fogKey) {
        this.cachedFogKey = fogKey;
        const fog = ctx.createRadialGradient(
          this.width / 2,
          this.height * 0.55,
          this.height * 0.08,
          this.width / 2,
          this.height / 2,
          this.height * 0.92,
        );
        fog.addColorStop(0, "rgba(0, 0, 0, 0)");
        fog.addColorStop(1, world.fogColor);
        this.cachedFogGradient = fog;
      }

      ctx.fillStyle = this.cachedFogGradient;
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }

  getWarmLightSprite() {
    if (this.warmLightSprite) {
      return this.warmLightSprite;
    }

    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 160;
    const light = canvas.getContext("2d");
    const gradient = light.createRadialGradient(80, 80, 6, 80, 80, 78);
    gradient.addColorStop(0, "rgba(255, 214, 150, 0.55)");
    gradient.addColorStop(0.42, "rgba(255, 140, 60, 0.18)");
    gradient.addColorStop(1, "rgba(255, 90, 30, 0)");
    light.fillStyle = gradient;
    light.fillRect(0, 0, 160, 160);
    this.warmLightSprite = canvas;
    return canvas;
  }

  getSpellLightSprite() {
    if (this.spellLightSprite) {
      return this.spellLightSprite;
    }

    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 96;
    const light = canvas.getContext("2d");
    const gradient = light.createRadialGradient(48, 48, 2, 48, 48, 46);
    gradient.addColorStop(0, "rgba(186, 214, 255, 0.5)");
    gradient.addColorStop(0.5, "rgba(120, 150, 255, 0.16)");
    gradient.addColorStop(1, "rgba(90, 110, 255, 0)");
    light.fillStyle = gradient;
    light.fillRect(0, 0, 96, 96);
    this.spellLightSprite = canvas;
    return canvas;
  }

  drawCourtyardLights(ctx, camera, worldMap, world) {
    if (world?.id !== "castleCourtyard" || GameConfig.world.graphicsQuality === "low") {
      return;
    }

    const flame = this.getWarmLightSprite();
    const ground = this.getGroundLightSprite();
    const time = performance.now();
    const zoom = camera.zoom;

    ctx.save();

    for (const light of collectCourtyardLights(camera)) {
      const flicker = 0.84 + Math.sin(time * 0.01 + light.x * 0.02) * 0.16;
      const groundX = (light.groundX - camera.position.x) * zoom;
      const groundY = (light.groundY - camera.position.y) * zoom;
      const flameX = (light.x - camera.position.x) * zoom;
      const flameY = (light.y - camera.position.y) * zoom;

      if (
        groundX < -400 && flameX < -400 ||
        groundX > camera.width + 400 && flameX > camera.width + 400
      ) {
        continue;
      }

      const groundSize = light.groundRadius * 2 * zoom * (0.94 + flicker * 0.06);
      ctx.globalAlpha = 0.9;
      ctx.drawImage(ground, groundX - groundSize * 0.5, groundY - groundSize * 0.5, groundSize, groundSize);
      const flameSize = light.radius * 2 * zoom * flicker;
      ctx.globalAlpha = 0.85;
      ctx.drawImage(flame, flameX - flameSize * 0.5, flameY - flameSize * 0.5, flameSize, flameSize);
    }

    ctx.restore();
  }

  getGroundLightSprite() {
    if (this.groundLightSprite) {
      return this.groundLightSprite;
    }

    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const light = canvas.getContext("2d");
    const gradient = light.createRadialGradient(128, 128, 8, 128, 128, 126);
    gradient.addColorStop(0, "rgba(255, 168, 86, 0.42)");
    gradient.addColorStop(0.35, "rgba(255, 122, 48, 0.16)");
    gradient.addColorStop(1, "rgba(120, 48, 16, 0)");
    light.fillStyle = gradient;
    light.fillRect(0, 0, 256, 256);
    this.groundLightSprite = canvas;
    return canvas;
  }

  drawRegionLight(ctx, world) {
    const color = world?.characterLight;
    if (!color) {
      return;
    }

    const lightKey = `${world.id}:${color}`;
    if (this.cachedRegionLightKey !== lightKey) {
      this.cachedRegionLightKey = lightKey;
      const light = ctx.createRadialGradient(
        this.width / 2,
        this.height * 0.58,
        40,
        this.width / 2,
        this.height * 0.58,
        this.height * 0.48,
      );
      light.addColorStop(0, color);
      light.addColorStop(1, "rgba(0, 0, 0, 0)");
      this.cachedRegionLight = light;
    }

    ctx.fillStyle = this.cachedRegionLight;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  drawAmbientVignette(ctx, world = null) {
    const edgeColor = world?.fogColor ? "rgba(0, 0, 0, 0)" : "rgba(8, 10, 14, 0.28)";
    const vignetteKey = `${world?.id ?? "default"}:${edgeColor}`;

    if (this.cachedVignetteKey !== vignetteKey) {
      this.cachedVignetteKey = vignetteKey;
      const vignette = ctx.createRadialGradient(
        this.width / 2,
        this.height / 2,
        this.height * 0.18,
        this.width / 2,
        this.height / 2,
        this.height * 0.82,
      );
      vignette.addColorStop(0, "rgba(8, 10, 14, 0)");
      vignette.addColorStop(
        1,
        edgeColor === "rgba(0, 0, 0, 0)" ? "rgba(8, 10, 14, 0.18)" : edgeColor,
      );
      this.cachedVignetteGradient = vignette;
    }

    ctx.fillStyle = this.cachedVignetteGradient;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  drawPlayer(player, camera, options = {}) {
    const screenPosition = camera.worldToScreen(player.position);
    const frame = player.getCurrentSprite();
    const costume=player.legend?.costume??player.outfit;
    const sprite = costume && frame.image
      ? {...frame, image:fittedPose(frame.image,costume,player.spriteSet.key,player.facing,player.animFrame)}
      : frame;
    const width = player.renderWidth;
    const height = player.renderHeight;
    const halfWidth = width / 2;
    const footOffset = player.collisionRadius * 0.75;
    const breath = 1 + Math.sin(player.breathPhase) * (player.isMoving ? 0.008 : 0.022);
    const scaleX = (player.feelScaleX ?? 1) * breath;
    const scaleY = (player.feelScaleY ?? 1) * (2 - breath);
    const burstActive = options.magnetBurstActive ?? false;
    const burstPulse = options.magnetBurstPulse ?? 0;

    this.drawGroundShadow(screenPosition.x, screenPosition.y + footOffset * 0.35, Math.min(halfWidth * 0.62, 46), Math.min(halfWidth * 0.2, 14));

    if (player.bumpTime > 0) {
      this.context.save();
      this.context.fillStyle = "rgba(255, 116, 95, 0.18)";
      this.context.beginPath();
      this.context.arc(screenPosition.x, screenPosition.y, player.collisionRadius + 18, 0, Math.PI * 2);
      this.context.fill();
      this.context.restore();
    }

    if (burstActive) {
      this.context.save();
      this.context.globalAlpha = 0.18 + burstPulse * 0.22;
      this.context.strokeStyle = "#43a9ff";
      this.context.lineWidth = 2;
      this.context.beginPath();
      this.context.arc(
        screenPosition.x,
        screenPosition.y - height * 0.1,
        player.magnetRadius * 0.35 * (0.92 + burstPulse * 0.12),
        0,
        Math.PI * 2,
      );
      this.context.stroke();
      this.context.restore();
    }

    if (player.dashDuration > 0 && sprite.image) {
      const ctx = this.context;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalCompositeOperation = "lighter";
      const stride = Math.min(27, (GameConfig.player.dash.duration - player.dashDuration) * player.dashSpeed / 4);
      for (let i = 4; i >= 1; i--) {
        ctx.globalAlpha = (5 - i) * 0.065;
        ctx.drawImage(sprite.image, sprite.sx, sprite.sy, sprite.sw, sprite.sh,
          screenPosition.x - halfWidth - player.dashDirection.x * i * stride,
          screenPosition.y - height + footOffset - player.dashDirection.y * i * stride,
          width, height);
      }
      ctx.restore();
    }
    const shouldFlash = player.bumpTime > 0 && player.isInvincible() && Math.floor(player.invincibilityTime * 18) % 2 === 0;
    if (player.isInvincible() && player.dashDuration <= 0 && player.bumpTime <= 0 && !player.godMode) {
      const ctx = this.context;
      ctx.save();
      ctx.strokeStyle = "#ffe794";
      ctx.fillStyle = "#ffb53524";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(screenPosition.x, screenPosition.y - height * 0.25, 74, 0, Math.PI*2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if(player.legend&&!shouldFlash)drawLegend(this.context,player.legend,screenPosition.x,screenPosition.y+footOffset,height,sprite.image);
    const isArcher = isArcherCharacter(player);
    const bowBehind = isArcher && player.facing === "up";

    const drawBow = () => {
      drawBowOverlay(
        this.context,
        screenPosition.x,
        screenPosition.y,
        player,
        width,
        height,
      );
    };

    if (!shouldFlash && bowBehind) {
      drawBow();
    }

    if (!shouldFlash) {
      this.context.save();
      this.context.imageSmoothingEnabled = sprite.sw >= 200;
      this.context.translate(screenPosition.x, screenPosition.y + footOffset * 0.5);
      const attack=options.attack;
      if(attack){
        const t=attack.age/attack.life;
        // Brief anticipation, a snap on contact, then ease back to the walk cycle.
        const force=t<.14 ? -.13*Math.sin(t*Math.PI/.14) : Math.sin((t-.14)*Math.PI/.86)*(1-t)*1.65;
        const aim=Math.cos(attack.a), side=aim<0?-1:1;
        if(attack.kind==="blade"){
          this.context.translate(aim*14*force,Math.sin(attack.a)*11*force);
          this.context.rotate(side*.21*force);
        }else if(attack.kind==="dawn"){
          this.context.translate(-aim*10*force,-Math.sin(attack.a)*10*force);
          this.context.rotate(-side*.105*force);
        }else if(attack.kind==="storm"){
          this.context.translate(0,-16*force);
          this.context.rotate(side*.08*force);
        }else{
          this.context.translate(0,7*force);
          this.context.scale(1+.06*force,1-.07*force);
        }
      }
      this.context.rotate(player.turnTilt ?? 0);
      this.context.scale(scaleX, scaleY);
      this.context.translate(-screenPosition.x, -(screenPosition.y + footOffset * 0.5));

      const drawX = screenPosition.x - halfWidth;
      const drawY = screenPosition.y - height + footOffset;

      if (sprite.image && Number.isFinite(sprite.sx)) {
        this.context.drawImage(
          sprite.image,
          sprite.sx,
          sprite.sy,
          sprite.sw,
          sprite.sh,
          drawX,
          drawY,
          width,
          height,
        );
      } else {
        this.context.drawImage(sprite, drawX, drawY, width, height);
      }

      if (player.royalCrown) drawCrown(this.context,screenPosition.x,drawY-3,Math.max(36,width*.27));
      this.context.restore();
    }

    if (!shouldFlash && isArcher && !bowBehind) {
      drawBow();
    }
  }

  drawGroundShadow(x,y,rx,ry) {
    if (!this.shadow) {
      const tile=document.createElement("canvas");
      tile.width=120; tile.height=40;
      const brush=tile.getContext("2d");
      brush.fillStyle="rgba(0,0,0,.28)";
      brush.beginPath();brush.ellipse(60,20,59,19,0,0,Math.PI*2);brush.fill();
      this.shadow=tile;
    }
    this.context.drawImage(this.shadow,x-rx,y-ry,rx*2,ry*2);
  }

  drawAimIndicator(player, camera, aimDirection, showAim) {
    if (!showAim) {
      return;
    }

    const ctx = this.context;
    const screen = camera.worldToScreen(player.position);
    const length = 56;
    const originY = screen.y - player.collisionRadius * 0.35;
    const endX = screen.x + aimDirection.x * length;
    const endY = originY + aimDirection.y * length;

    ctx.save();
    ctx.strokeStyle = "rgba(255, 244, 220, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(screen.x, originY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 200, 120, 0.45)";
    ctx.beginPath();
    ctx.arc(endX, endY, 4, 0, Math.PI * 2);
    ctx.fill();

    if (isArcherCharacter(player)) {
      drawAimArrowTip(ctx, endX, endY, aimDirection);
    }

    ctx.restore();
  }

  drawEnemies(enemies, camera) {
    const ctx = this.context;
    const margin = 120;
    const screen = this.screenScratch;

    ctx.save();
    ctx.imageSmoothingEnabled = true;

    let cachedBossMood = null;
    let shattering = 0;

    for (const enemy of enemies) {
      screen.x = (enemy.position.x-camera.position.x)*camera.zoom;
      screen.y = (enemy.position.y-camera.position.y)*camera.zoom;

      if (
        screen.x < -margin ||
        screen.x > camera.width + margin ||
        screen.y < -margin ||
        screen.y > camera.height + margin
      ) {
        continue;
      }

      const size = enemy.renderSize;
      const halfSize = size / 2;
      const art = enemy.defenseArt ?? regionalEnemy(enemy) ?? enemyArt(enemy.type);
      // Keep a single animation frame throughout the breakup.
      const sprite = art ? null : enemy.isDead ? (enemy.lastFrame ??= enemy.getCurrentSprite()) : enemy.getCurrentSprite();
      const spawnScale = enemy.getSpawnScale();
      const deathAlpha = enemy.getDeathAlpha();
      if (enemy.isDead && (art || sprite)) {
        // Keep the same grid for the entire effect, even as a crowd thins.
        shattering++;
        enemy.fragmentGrid ??= shattering > 32 ? 3 : 6;
        scatterSprite(ctx,art?.sprite ?? sprite,enemy,screen.x,screen.y,size*spawnScale,deathAlpha,art?.index);
        continue;
      }
      const anticipate = enemy.attackAnticipation > 0 ? 1 + Math.sin((1 - enemy.attackAnticipation) * Math.PI) * 0.08 : 1;
      const drawScale = spawnScale * (.70 + .30 * deathAlpha);

      this.drawGroundShadow(screen.x, screen.y + halfSize * 0.35, halfSize * 0.55, halfSize * 0.16);

      // Most foes only need a translated blit. Reserve the transform stack
      // for spawning, winding up or drawing overlays around an elite.
      const role=enemy.role && enemy.role!=="chaser" && enemy.roleColor;
      if (art && !enemy.isBoss && !enemy.isTreasureGoblin && !enemy.isEliteModified && !enemy.attackAnticipation) {
        paintMonster(ctx,art,enemy,screen.x,screen.y,size*spawnScale);
        if (role) {
          ctx.strokeStyle=enemy.roleColor;
          ctx.lineWidth=4;
          ctx.beginPath();
          ctx.ellipse(screen.x,screen.y+halfSize*.66*spawnScale,halfSize*.62*spawnScale,halfSize*.17*spawnScale,0,0,Math.PI);
          ctx.stroke();
        }
        continue;
      }
      ctx.save();
      ctx.globalAlpha = deathAlpha;
      ctx.translate(screen.x, screen.y);
      ctx.scale(drawScale * anticipate, drawScale * (2 - anticipate));
      ctx.translate(-screen.x, -screen.y);

      if (enemy.guardian) {
        ctx.save();
        ctx.translate(screen.x,screen.y+halfSize*.38);
        ctx.scale(1,.42);
        ctx.rotate(enemy.animTime*.66);
        ctx.globalAlpha=.74;
        ctx.strokeStyle=enemy.guardian.color;
        ctx.lineWidth=5;
        ctx.setLineDash([26,8,4,8]);
        ctx.beginPath();ctx.arc(0,0,halfSize*.9,0,2*Math.PI);ctx.stroke();
        ctx.restore();
      }
      if (art) {
        paintMonster(ctx, art, enemy, screen.x, screen.y, size);
      } else if (sprite?.image) {
        const drawX = screen.x - halfSize;
        const drawY = screen.y - halfSize;

        if (sprite.flipHorizontal) {
          ctx.save();
          ctx.translate(screen.x + halfSize, screen.y - halfSize);
          ctx.scale(-1, 1);
          ctx.drawImage(sprite.image, sprite.sx, sprite.sy, sprite.sw, sprite.sh, 0, 0, size, size);
          ctx.restore();
        } else {
          ctx.drawImage(
            sprite.image,
            sprite.sx,
            sprite.sy,
            sprite.sw,
            sprite.sh,
            drawX,
            drawY,
            size,
            size,
          );
        }
      } else if (sprite) {
        const sourceSize = enemy.spriteSet?.sourceSize ?? size;
        ctx.drawImage(sprite, 0, 0, sourceSize, sourceSize, screen.x - halfSize, screen.y - halfSize, size, size);
      }

      if (art && enemy.role && enemy.role !== "chaser" && enemy.roleColor) {
        ctx.save();
        ctx.strokeStyle = enemy.roleColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(screen.x, screen.y + halfSize*0.66, halfSize*0.62, halfSize*0.17, 0, 0, Math.PI);
        ctx.stroke();
        ctx.restore();
      }
      if (!art && enemy.role && enemy.role !== "chaser" && enemy.roleColor) {
        ctx.save();
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = enemy.roleColor;
        ctx.beginPath();
        ctx.arc(screen.x, screen.y, halfSize * 0.92, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = enemy.roleColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(screen.x, screen.y, enemy.collisionRadius + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (enemy.attackAnticipation > 0) {
        const pulse = clamp(enemy.attackAnticipation / 0.75, 0, 1);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 120, 72, ${0.25 + pulse * 0.55})`;
        ctx.lineWidth = 2 + pulse * 2;
        ctx.beginPath();
        ctx.arc(
          screen.x,
          screen.y,
          enemy.collisionRadius + 10 + pulse * 12,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
        ctx.restore();
      }

      if (enemy.isEliteModified) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = enemy.modifierColor ?? "#ffe09a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(screen.x, screen.y, enemy.collisionRadius + 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (enemy.isTreasureGoblin) {
        ctx.save();
        ctx.globalAlpha = 0.22 + Math.sin(enemy.animTime * 8) * 0.08;
        ctx.fillStyle = "#ffe09a";
        ctx.beginPath();
        ctx.arc(screen.x, screen.y, halfSize * 0.95, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = "#ffd27e";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(screen.x, screen.y, enemy.collisionRadius + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (enemy.isBoss) {
        if (cachedBossMood === null) {
          cachedBossMood = getWorldDefinition(enemy.worldId)?.bossArenaMood ?? false;
        }

        if (cachedBossMood) {
          ctx.save();
          ctx.strokeStyle = cachedBossMood;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(screen.x, screen.y, enemy.collisionRadius + 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      if (!art && enemy.hitFlashTime > 0) {
        const flashStrength = clamp(enemy.hitFlashTime / GameConfig.enemies.hitFlashTime, 0, 1);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.22 + flashStrength * 0.42})`;
        ctx.beginPath();
        ctx.arc(
          screen.x,
          screen.y,
          enemy.collisionRadius + 10 + flashStrength * 6,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 244, 220, ${0.25 + flashStrength * 0.35})`;
        ctx.lineWidth = 2 + flashStrength * 2;
        ctx.stroke();
      }

      ctx.restore();
    }

    ctx.restore();

    ctx.save();
    ctx.fillStyle = "#17243a";
    for (const enemy of enemies) {
      if (enemy.isDead || enemy.isBoss || enemy.health >= enemy.maxHealth) {
        continue;
      }

      screen.x = (enemy.position.x-camera.position.x)*camera.zoom;
      screen.y = (enemy.position.y-camera.position.y)*camera.zoom;

      if (
        screen.x < -margin ||
        screen.x > camera.width + margin ||
        screen.y < -margin ||
        screen.y > camera.height + margin
      ) {
        continue;
      }

      const halfSize = enemy.renderSize / 2;
      const barX = screen.x - 38;
      const barY = screen.y - halfSize - 18;
      const barWidth = 76;
      const barHeight = 7;
      const percent = clamp(enemy.health / enemy.maxHealth, 0, 1);

      ctx.fillRect(barX, barY, barWidth, barHeight);
      ctx.fillStyle = getEnemyHealthColor(enemy.type);
      ctx.fillRect(barX, barY, barWidth * percent, barHeight);
      ctx.fillStyle = "#17243a";
    }
    ctx.restore();
  }

  drawWeaponEffects(weaponSystem, player, camera) {
    drawPatrolEffects(this.context, weaponSystem, player, camera);
  }

  drawProjectiles(projectiles, camera) {
    const ctx = this.context;
    const margin = 80;

    for (const projectile of projectiles) {
      if (projectile.isDead) {
        continue;
      }

      const alpha = projectile.getRenderAlpha?.() ?? 1;

      if (alpha <= 0) {
        continue;
      }

      const screenPosition = camera.worldToScreen(projectile.position);

      if (
        screenPosition.x < -margin ||
        screenPosition.x > camera.width + margin ||
        screenPosition.y < -margin ||
        screenPosition.y > camera.height + margin
      ) {
        continue;
      }

      if (
        projectile.visualStyle !== "arrow" &&
        GameConfig.world.graphicsQuality !== "low" &&
        projectiles.length <= 24
      ) {
        const glow = this.getSpellLightSprite();
        const glowSize = 84;
        ctx.save();
        ctx.globalAlpha = alpha * 0.55;
        ctx.drawImage(
          glow,
          screenPosition.x - glowSize * 0.5,
          screenPosition.y - glowSize * 0.5,
          glowSize,
          glowSize,
        );
        ctx.restore();
      }

      if (projectile.visualStyle === "spectral" || projectile.visualStyle === "sunbolt") {
        drawSpectralArrow(ctx, projectile, screenPosition, alpha);
        continue;
      }

      if (projectile.trailCount > 1 && projectile.visualStyle !== "arrow") {
        ctx.save();
        ctx.globalAlpha = alpha * 0.35;
        ctx.strokeStyle = projectile.visualStyle === "storm" ? "#c89bff" : "#7ec8ff";
        ctx.lineWidth = 3;
        ctx.beginPath();

        const trailLength = projectile.trailCount;
        const startIndex = projectile.trailIndex - trailLength;

        for (let step = 0; step < trailLength; step += 1) {
          const index = (startIndex + step + projectile.trailX.length) % projectile.trailX.length;
          const trailScreen = camera.worldToScreen({
            x: projectile.trailX[index],
            y: projectile.trailY[index],
          });

          if (step === 0) {
            ctx.moveTo(trailScreen.x, trailScreen.y);
          } else {
            ctx.lineTo(trailScreen.x, trailScreen.y);
          }
        }

        ctx.stroke();
        ctx.restore();
      }

      if (projectile.visualStyle === "arrow") {
        drawArrowProjectile(ctx, camera, projectile, alpha);
        continue;
      }

      const style = projectile.visualStyle === "storm" ? "storm" : "arcane";
      const sprite = getProjectileSprite(style);
      const visualSize = projectile.renderRadius * 4.8 * (projectile.getRenderScale?.() ?? 1);
      const isEvolved = projectile.visualStyle === "storm";
      const angle = Math.atan2(projectile.velocity.y, projectile.velocity.x);

      if (isEvolved) {
        ctx.save();
        ctx.globalAlpha = alpha * 0.2;
        ctx.fillStyle = "rgba(184, 140, 255, 0.2)";
        ctx.beginPath();
        ctx.arc(screenPosition.x, screenPosition.y, visualSize * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = alpha * 0.95;
      ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(screenPosition.x, screenPosition.y, visualSize * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.translate(screenPosition.x, screenPosition.y);
      ctx.rotate(angle);
      this.drawCenteredSprite(ctx, sprite, 0, 0, visualSize);
      ctx.restore();
    }
  }

  drawBreaches(breaches,time,camera) {
    const ctx=this.context;
    for(const mark of breaches){
      const f=Math.min(1,(time-mark.start)/1.15);
      const p=camera.worldToScreen(mark);
      ctx.save();
      ctx.translate(p.x,p.y);ctx.scale(.55+f*.45,.36+f*.26);
      ctx.rotate(f*2.7);
      ctx.strokeStyle="#d688ff";ctx.fillStyle="#220e3ad0";ctx.lineWidth=4;
      ctx.beginPath();ctx.arc(0,0,99,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.strokeStyle="#fbcbff";ctx.lineWidth=6;ctx.setLineDash([24,15]);
      ctx.beginPath();ctx.arc(0,0,78,0,Math.PI*2);ctx.stroke();
      for(let i=0;i<8;i++){
        ctx.rotate(Math.PI/4);ctx.fillStyle="#da94fc";
        ctx.beginPath();ctx.moveTo(0,135);ctx.lineTo(-7,96);ctx.lineTo(7,96);ctx.fill();
      }
      ctx.restore();
    }
  }

  // Telegraphed ground hazards: a growing warning ring, then a brief flash.
  // Put the outline above the enemies as well, so a pack can't hide the cue.
  drawTrailWarnings(hazards,camera) {
    const ctx=this.context;
    for (const mark of hazards) {
      if (!mark.trail || mark.exploded) continue;
      const {x,y}=camera.worldToScreen(mark);
      const r=mark.radius*camera.zoom, t=1-mark.warnTime/mark.warnMax;
      ctx.save();
      ctx.translate(x,y);
      if (mark.guardian) {
        // The inner glyph belongs to the guardian. The danger rim and
        // clockwise countdown stay the same in every biome.
        ctx.save();
        ctx.rotate(t * .6);
        ctx.strokeStyle=mark.color;
        ctx.fillStyle=mark.color;
        ctx.lineWidth=3;
        const points=mark.guardian==='rimehide'?6:mark.guardian==='briarhart'?5:4;
        ctx.globalAlpha=.55+t*.35;
        for(let i=0;i<points;i++) {
          ctx.rotate(2*Math.PI/points);
          ctx.beginPath();
          ctx.moveTo(0,-r*.13);
          ctx.lineTo(r*.09,-r*.39);
          ctx.lineTo(0,-r*.68);
          ctx.lineTo(-r*.09,-r*.39);
          ctx.closePath();ctx.stroke();
          if (mark.guardian==='blighttail') {
            ctx.beginPath();ctx.arc(r*.23,-r*.23,r*.066,0,Math.PI*2);ctx.fill();
          }
        }
        ctx.restore();
      }
      ctx.strokeStyle="#4b071e";ctx.lineWidth=8;
      ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
      ctx.strokeStyle="#ff6b57";ctx.lineWidth=4;ctx.stroke();
      ctx.strokeStyle="#ffebac";ctx.lineWidth=5;
      ctx.beginPath();ctx.arc(0,0,r,-Math.PI/2,-Math.PI/2+Math.PI*2*t);ctx.stroke();
      ctx.fillStyle="#ffe8b1";ctx.rotate(t*Math.PI*.5);
      for(let i=0;i<4;i++) {
        ctx.rotate(Math.PI/2);ctx.beginPath();
        ctx.moveTo(0,-r+19);ctx.lineTo(-7,-r+4);ctx.lineTo(7,-r+4);ctx.fill();
      }
      ctx.restore();
    }
  }

  drawHazards(hazards, camera) {
    if (!hazards || hazards.length === 0) {
      return;
    }

    const ctx = this.context;
    ctx.save();

    for (const hazard of hazards) {
      const screenPosition = camera.worldToScreen(hazard);
      const kind = hazard.kind ?? "circle";

      if (kind === "line") {
        const progress = clamp(1 - hazard.warnTime / hazard.warnMax, 0, 1);
        const length = hazard.length * camera.zoom;
        const endX = screenPosition.x + hazard.dir.x * length;
        const endY = screenPosition.y + hazard.dir.y * length;
        ctx.globalAlpha = 0.35 + progress * 0.45;
        ctx.strokeStyle = hazard.color ?? "#ff5a4a";
        ctx.lineWidth = (hazard.width ?? 12) * camera.zoom;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(screenPosition.x, screenPosition.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        ctx.globalAlpha = .95;
        ctx.strokeStyle = '#fff2c7';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(screenPosition.x,screenPosition.y);
        ctx.lineTo(screenPosition.x+hazard.dir.x*length*progress,screenPosition.y+hazard.dir.y*length*progress);
        ctx.stroke();
        continue;
      }

      if (kind === "cone") {
        const progress = clamp(1 - hazard.warnTime / hazard.warnMax, 0, 1);
        const range = hazard.range * progress;
        ctx.globalAlpha = 0.22 + progress * 0.35;
        ctx.fillStyle = hazard.color ?? "#ff6a8a";
        ctx.beginPath();
        ctx.moveTo(screenPosition.x, screenPosition.y);
        ctx.arc(
          screenPosition.x,
          screenPosition.y,
          range,
          hazard.baseAngle - hazard.spread / 2,
          hazard.baseAngle + hazard.spread / 2,
        );
        ctx.closePath();
        ctx.fill();
        continue;
      }

      if (kind === "ring") {
        const progress = clamp(1 - hazard.warnTime / hazard.warnMax, 0, 1);
        const inner = hazard.innerRadius + (hazard.outerRadius - hazard.innerRadius) * progress * 0.5;
        const outer = hazard.outerRadius * progress;
        ctx.globalAlpha = 0.25 + progress * 0.35;
        ctx.strokeStyle = hazard.color ?? "#c86cff";
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.arc(screenPosition.x, screenPosition.y, outer, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(screenPosition.x, screenPosition.y, inner, 0, Math.PI * 2);
        ctx.stroke();
        continue;
      }

      if (!hazard.exploded) {
        const progress = clamp(1 - hazard.warnTime / hazard.warnMax, 0, 1);
        ctx.globalAlpha = hazard.trail ? .14+progress*.23 : .25+progress*.35;
        ctx.fillStyle = hazard.color ?? "#ff8a4a";
        ctx.beginPath();
        ctx.arc(screenPosition.x, screenPosition.y, hazard.radius * camera.zoom * progress, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.7;
        ctx.lineWidth = 3;
        ctx.strokeStyle = hazard.color ?? "#ff8a4a";
        ctx.beginPath();
        ctx.arc(screenPosition.x, screenPosition.y, hazard.radius * camera.zoom, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = clamp(hazard.flashTime / 0.18, 0, 1) * 0.8;
        ctx.fillStyle = hazard.trail ? hazard.color : "#fff3d0";
        ctx.beginPath();
        ctx.arc(screenPosition.x, screenPosition.y, hazard.radius * camera.zoom, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  drawEnemyProjectiles(projectiles, camera) {
    if (!projectiles || projectiles.length === 0) {
      return;
    }

    const ctx = this.context;
    ctx.save();

    for (const projectile of projectiles) {
      const screenPosition = camera.worldToScreen(projectile);
      if (projectile.guardian) {
        const r=projectile.radius*camera.zoom;
        ctx.save();
        ctx.translate(screenPosition.x,screenPosition.y);
        ctx.rotate(Math.atan2(projectile.vy,projectile.vx));
        ctx.fillStyle=projectile.color;
        ctx.strokeStyle='#26101d';
        ctx.lineWidth=3;
        ctx.beginPath();ctx.moveTo(r,0);
        ctx.lineTo(-r*.4,-r);
        if(projectile.guardian==='vesper'||projectile.guardian==='mourningWing') {
          ctx.lineTo(-r*2.6,-r*1.16);ctx.lineTo(-r*1.38,-r*.35);
        }
        ctx.lineTo(-r*3,0);ctx.lineTo(-r*.4,r);ctx.closePath();
        ctx.stroke();ctx.fill();
        ctx.fillStyle='#fffbe0';
        ctx.beginPath();ctx.ellipse(-r*.26,0,r*.85,r*.4,0,0,Math.PI*2);ctx.fill();
        ctx.restore();
        continue;
      }
      ctx.fillStyle = projectile.color ?? "#b06cff";
      ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(screenPosition.x, screenPosition.y, projectile.radius + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(screenPosition.x, screenPosition.y, projectile.radius + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  drawXPGems(xpGems,camera) {
    drawSoulShards(this.context,xpGems,camera);
  }

  drawDamageNumbers(damageNumbers, camera) {
    const ctx = this.context;
    if(!damageNumbers.length)return;
    // Newest crits first. Avoid sorting every hit in a large pack.
    const sorted=this.damageList??=[];
    sorted.length=0;
    for(let pass=0;pass<2;pass++){
      for(let i=damageNumbers.length-1;i>=0&&sorted.length<28;i--){
        const n=damageNumbers[i];
        if(n.isDead||!!n.isCrit!==(pass===0))continue;
        const p=n.position;
        if(p.x<camera.position.x-40||p.x>camera.position.x+camera.viewWidth+40||
           p.y<camera.position.y-40||p.y>camera.position.y+camera.viewHeight+40)continue;
        sorted.push(n);
      }
    }

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (const damageNumber of sorted) {
      const screenPosition = camera.worldToScreen(damageNumber.position);
      const isCrit = damageNumber.isCrit;
      const phase=damageNumber.getAlpha();
      const alpha=phase*(isCrit?1:.79);
      if(isCrit)screenPosition.y-=15*Math.sin(phase*Math.PI);

      if (alpha <= 0.04) {
        continue;
      }

      ctx.globalAlpha = alpha;
      ctx.font = isCrit ? "bold italic 33px Georgia" : UITheme.fonts.hudSmall;
      ctx.fillStyle = "rgba(8, 9, 12, 0.8)";
      ctx.fillText(String(damageNumber.amount), screenPosition.x + 2, screenPosition.y + 2);
      ctx.fillStyle = isCrit ? "#ffe09a" : "#f0d890";

      if (isCrit) {
        ctx.strokeStyle = "#522337";
        ctx.lineWidth = 2;
        ctx.strokeText(String(damageNumber.amount), screenPosition.x, screenPosition.y);
      }

      ctx.fillText(String(damageNumber.amount), screenPosition.x, screenPosition.y);
    }

    ctx.restore();
  }

  drawHealthBar({ x, y, width, height, current, max, fill }) {
    const ctx = this.context;
    const percent = clamp(current / max, 0, 1);

    ctx.fillStyle = "rgba(13, 12, 14, 0.82)";
    ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
    ctx.fillStyle = "#3a2025";
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, width * percent, height);
    ctx.fillStyle = "rgba(255, 246, 212, 0.28)";
    ctx.fillRect(x, y, width * percent, Math.max(2, Math.floor(height / 3)));
  }

  drawCoinPickups(coinPickups, camera) {
    for (const coin of coinPickups) {
      if (coin.isDead) continue;
      const screenPosition = camera.worldToScreen(coin.position);
      if (screenPosition.x < -60 || screenPosition.y < -60 || screenPosition.x > camera.width+60 || screenPosition.y > camera.height+60) continue;
      const bob = Math.sin(coin.bobPhase) * 3;
      const frameIndex = Math.floor(coin.bobPhase / Math.PI) % 2;
      const sprite = getPickupSprite("coin", null, frameIndex);
      const visualSize = coin.radius * 4.4;
      const drawY = screenPosition.y + bob;

      this.drawGroundShadow(screenPosition.x, drawY + visualSize * 0.16, visualSize * 0.26, visualSize * 0.09);

      this.drawCenteredSprite(
        this.context,
        sprite,
        screenPosition.x,
        drawY,
        visualSize,
      );
    }
  }

  drawMagnetPickups(magnets,camera) {
    for(const magnet of magnets) {
      if(magnet.isDead) continue;
      const {x,y}=camera.worldToScreen(magnet.position);
      if(x< -80 || y< -80 || x>camera.width+80 || y>camera.height+80) continue;
      const size=magnet.radius*7.4;
      this.drawGroundShadow(x,y+size*.34,size*.22,size*.055);
      drawMagnet(this.context,x,y,size,magnet.glowPhase);
    }
  }

  drawFloatingLabels(labels, camera) {
    const ctx = this.context;

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = UITheme.fonts.subheading;

    for (const label of labels) {
      if (label.isDead) {
        continue;
      }

      const screenPosition = camera.worldToScreen(label.position);
      const alpha = label.getAlpha();

      ctx.globalAlpha = alpha;
      ctx.lineWidth = 4;
      ctx.strokeStyle = label.outline ?? "#102030";
      ctx.strokeText(label.text, screenPosition.x, screenPosition.y);
      ctx.fillStyle = label.color ?? "#9ad8ff";
      ctx.fillText(label.text, screenPosition.x, screenPosition.y);
    }

    ctx.restore();
  }

  drawChests(chests, camera) {
    const ctx = this.context;

    for (const chest of chests) {
      const screenPosition = camera.worldToScreen(chest.position);
      if (screenPosition.x < -90 || screenPosition.y < -90 || screenPosition.x > camera.width + 90 ||
        screenPosition.y > camera.height + 250) continue;
      const bob = Math.sin(chest.bobPhase) * 6;
      const size = chest.renderSize;
      const halfSize = size / 2;
      const glow = chest.getGlowPulse?.() ?? 1;
      const tierDef = chest.tierDef ?? { shadowColor: "rgba(255, 207, 115, 0.55)", glowColor: "rgba(255, 207, 115, 0.35)" };

      ctx.save();
      const beam = 120 * (tierDef.glowIntensity ?? 1);
      const color = tierDef.color ?? "#ffe09a";
      const gradient = ctx.createLinearGradient(0, screenPosition.y, 0, screenPosition.y - beam);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gradient;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(screenPosition.x-16,screenPosition.y-beam,32,beam);
      ctx.globalAlpha = 0.85;
      ctx.fillRect(screenPosition.x-3,screenPosition.y-beam,6,beam);
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = 0.14 + glow * 0.2;
      ctx.fillStyle = tierDef.glowColor ?? "rgba(255, 207, 115, 0.35)";
      ctx.beginPath();
      ctx.arc(screenPosition.x, screenPosition.y + bob, halfSize * (0.9 + glow * 0.15), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.shadowColor = tierDef.shadowColor ?? "rgba(255, 207, 115, 0.55)";
      ctx.shadowBlur = 14 + glow * 10;
      ctx.drawImage(
        stamp("relics", 8, 128) ?? chest.getCurrentSprite(),
        screenPosition.x - halfSize,
        screenPosition.y - halfSize + bob,
        size,
        size,
      );
      ctx.restore();
    }
  }

  drawRunEventMarkers(markers, camera) {
    if (!markers || markers.length === 0) {
      return;
    }

    const ctx = this.context;
    ctx.save();

    for (const marker of markers) {
      const screen = camera.worldToScreen(marker);
      const glowPhase = marker.glowPhase ?? 0;
      const bobPhase = marker.bobPhase ?? 0;
      const pulse = 0.5 + Math.sin(glowPhase) * 0.5;
      const bob = Math.sin(bobPhase) * 4;

      if (marker.type === "merchant") {
        this.drawMerchantMarker(ctx, screen, marker, pulse, bob);
        continue;
      }

      if (marker.type === "shrine") {
        this.drawShrineMarker(ctx, screen, marker, pulse, bob);
        continue;
      }

      if (marker.type === "clanEncounter") {
        this.drawClanEncounterMarker(ctx, screen, marker, pulse, bob);
        continue;
      }

      if (marker.type === "rescue") {
        this.drawRescueMarker(ctx, screen, marker, pulse, bob);
        continue;
      }

      if (marker.type === "poi") {
        this.drawPOIMarker(ctx, screen, marker, pulse, bob);
        continue;
      }

      const styles = {
        healingSpring: { fill: "#61e3c0", ring: "rgba(97, 227, 192, 0.28)" },
      };
      const style = styles[marker.type] ?? { fill: "#b06cff", ring: "rgba(176, 108, 255, 0.35)" };

      if (marker.type === "healingSpring") {
        ctx.fillStyle = style.ring;
        ctx.beginPath();
        ctx.arc(screen.x, screen.y, marker.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = style.ring;
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, marker.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = style.fill;
      ctx.beginPath();
      ctx.arc(screen.x, screen.y, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawMerchantMarker(ctx, screen, marker, pulse) {
    drawMarketMarker(ctx, screen.x, screen.y, pulse);
  }

  drawShrineMarker(ctx, screen, marker, pulse, bob) {
    const radius = marker.radius ?? 58;
    const y = screen.y + bob;

    for (let index = 0; index < 6; index += 1) {
      const angle = glowPhaseAngle(marker.glowPhase, index);
      const orbit = radius * 0.45 + Math.sin(marker.glowPhase + index) * 6;
      const px = screen.x + Math.cos(angle) * orbit;
      const py = y + Math.sin(angle) * orbit * 0.55 - 8;
      ctx.fillStyle = `rgba(176, 108, 255, ${0.15 + pulse * 0.2})`;
      ctx.beginPath();
      ctx.arc(px, py, 2 + pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = `rgba(176, 108, 255, ${0.1 + pulse * 0.14})`;
    ctx.beginPath();
    ctx.arc(screen.x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(140, 88, 210, ${0.28 + pulse * 0.2})`;
    ctx.beginPath();
    ctx.arc(screen.x, y, radius * 0.58, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#5a4a62";
    ctx.fillRect(screen.x - 20, y + 4, 40, 26);
    ctx.fillStyle = "#7a6a82";
    ctx.fillRect(screen.x - 16, y - 18, 32, 24);
    ctx.fillStyle = "#b06cff";
    ctx.beginPath();
    ctx.arc(screen.x, y - 8, 10 + pulse * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d8c4ff";
    ctx.beginPath();
    ctx.moveTo(screen.x - 8, y - 10);
    ctx.lineTo(screen.x, y - 18);
    ctx.lineTo(screen.x + 8, y - 10);
    ctx.fill();

    ctx.shadowColor = "rgba(176, 108, 255, 0.85)";
    ctx.shadowBlur = 16 + pulse * 14;
    ctx.strokeStyle = `rgba(220, 180, 255, ${0.35 + pulse * 0.45})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(screen.x, y - 4, 18 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    if (marker.label) {
      ctx.font = UITheme.fonts.label;
      ctx.textAlign = "center";
      ctx.fillStyle = "#d8b4ff";
      ctx.fillText(marker.label, screen.x, y + 42);
    }
  }

  drawClanEncounterMarker(ctx, screen, marker, pulse, bob) {
    const radius = marker.radius ?? 58;
    const y = screen.y + bob;
    const color = marker.clanColor ?? "#ffe09a";

    ctx.save();
    ctx.globalAlpha = 0.12 + pulse * 0.16;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(screen.x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    ctx.beginPath();
    ctx.arc(screen.x, y, radius * 0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(screen.x, y - 6, 14 + pulse * 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = UITheme.fonts.hud;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff4dc";
    ctx.fillText("🐾", screen.x, y - 6);

    if (marker.label) {
      ctx.font = UITheme.fonts.label;
      ctx.textBaseline = "top";
      ctx.fillStyle = color;
      ctx.fillText(marker.label, screen.x, y + 38);
    }

    ctx.restore();
  }

  drawRescueMarker(ctx, screen, marker, pulse, bob) {
    const radius = marker.radius ?? 58;
    const y = screen.y + bob;
    const color = marker.clanColor ?? "#ffe09a";

    ctx.save();
    ctx.globalAlpha = 0.14 + pulse * 0.18;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(screen.x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = `rgba(255, 224, 154, ${0.35 + pulse * 0.4})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(screen.x, y, radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(screen.x, y - 6, 16 + pulse * 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = UITheme.fonts.hud;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff4dc";
    ctx.fillText("!", screen.x, y - 8);

    if (marker.label) {
      ctx.font = UITheme.fonts.label;
      ctx.textBaseline = "top";
      ctx.fillStyle = color;
      ctx.fillText(marker.label, screen.x, y + 38);
    }

    ctx.restore();
  }

  drawPOIMarker(ctx, screen, marker, pulse, bob) {
    const radius = marker.radius ?? 58;
    const y = screen.y + bob;
    const color = marker.color ?? "#ffe09a";
    const discovered = marker.discovered !== false;
    const alpha = discovered ? 1 : 0.42;

    ctx.save();
    ctx.globalAlpha = alpha;

    ctx.fillStyle = discovered
      ? hexToRgba(color, 0.12 + pulse * 0.14)
      : "rgba(140, 160, 200, 0.08)";
    ctx.beginPath();
    ctx.arc(screen.x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    if (discovered) {
      for (let index = 0; index < 5; index += 1) {
        const angle = glowPhaseAngle(marker.glowPhase, index) + index * 0.4;
        const orbit = radius * 0.5 + Math.sin(marker.glowPhase + index) * 5;
        const px = screen.x + Math.cos(angle) * orbit;
        const py = y + Math.sin(angle) * orbit * 0.6 - 6;
        ctx.fillStyle = hexToRgba(color, 0.18 + pulse * 0.22);
        ctx.beginPath();
        ctx.arc(px, py, 2 + pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.strokeStyle = discovered
      ? hexToRgba(color, 0.35 + pulse * 0.35)
      : "rgba(160, 180, 220, 0.25)";
    ctx.lineWidth = discovered ? 2 : 1.5;
    ctx.setLineDash(discovered ? [] : [5, 7]);
    ctx.beginPath();
    ctx.arc(screen.x, y, radius * 0.68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = discovered ? color : "rgba(120, 140, 180, 0.55)";
    ctx.beginPath();
    ctx.arc(screen.x, y - 4, discovered ? 18 + pulse * 4 : 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = UITheme.fonts.hud;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = discovered ? "#fff8e8" : "rgba(200, 210, 230, 0.7)";
    ctx.fillText(discovered ? (marker.icon ?? "✦") : "?", screen.x, y - 6);

    if (marker.label && discovered) {
      ctx.font = UITheme.fonts.label;
      ctx.textBaseline = "top";
      ctx.fillStyle = color;
      ctx.fillText(marker.label, screen.x, y + 38);
    }

    if (marker.combatActive) {
      ctx.font = UITheme.fonts.label;
      ctx.fillStyle = "#ff8a7a";
      ctx.fillText("FIGHT", screen.x, y - 32);
    }

    ctx.restore();
  }

  drawWorldBossSigns(markers, camera) {
    if (!markers || markers.length === 0) {
      return;
    }

    const ctx = this.context;
    ctx.save();

    for (const marker of markers) {
      const screen = camera.worldToScreen(marker);
      const pulse = 0.5 + Math.sin(marker.glowPhase ?? 0) * 0.5;
      const bob = Math.sin(marker.bobPhase ?? 0) * 3;
      const alpha = marker.discovered ? 0.38 : 0.92;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(screen.x, screen.y + bob);
      ctx.rotate(marker.angle ?? 0);

      switch (marker.signType) {
        case "giantClawMarks":
          this.drawGiantClawMarks(ctx, marker, pulse);
          break;
        case "brokenTrees":
          this.drawBrokenTrees(ctx, marker, pulse);
          break;
        case "bones":
          this.drawBoneScatter(ctx, marker, pulse);
          break;
        case "strangeFog":
          this.drawStrangeFog(ctx, marker, pulse);
          break;
        case "glowingPawprints":
          this.drawGlowingPawprints(ctx, marker, pulse);
          break;
        case "distantRoar":
          this.drawDistantRoarSign(ctx, marker, pulse);
          break;
        default:
          break;
      }

      ctx.restore();
    }

    ctx.restore();
  }

  drawGiantClawMarks(ctx, marker, pulse) {
    const color = marker.color ?? "#8a5040";
    ctx.strokeStyle = `rgba(90, 48, 36, ${0.45 + pulse * 0.25})`;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";

    for (let index = 0; index < 3; index += 1) {
      const offset = index * 14 - 14;
      ctx.beginPath();
      ctx.moveTo(offset, 16);
      ctx.quadraticCurveTo(offset + 4, -18 - pulse * 4, offset + 10, -28);
      ctx.stroke();
    }
  }

  drawBrokenTrees(ctx, marker, pulse) {
    ctx.strokeStyle = `rgba(72, 52, 36, ${0.55 + pulse * 0.2})`;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-8, 18);
    ctx.lineTo(-4, -8);
    ctx.lineTo(8, -20 - pulse * 3);
    ctx.stroke();

    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, 18);
    ctx.lineTo(14, 2);
    ctx.lineTo(22, -10);
    ctx.stroke();

    ctx.fillStyle = `rgba(46, 82, 52, ${0.25 + pulse * 0.15})`;
    ctx.beginPath();
    ctx.arc(8, -16, 12 + pulse * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBoneScatter(ctx, marker, pulse) {
    ctx.strokeStyle = `rgba(220, 210, 190, ${0.5 + pulse * 0.2})`;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";

    for (let index = 0; index < 4; index += 1) {
      const angle = index * 1.4;
      const dx = Math.cos(angle) * 10;
      const dy = Math.sin(angle) * 6;
      ctx.beginPath();
      ctx.moveTo(dx - 6, dy);
      ctx.lineTo(dx + 6, dy);
      ctx.stroke();
    }

    ctx.fillStyle = `rgba(232, 220, 200, ${0.35 + pulse * 0.15})`;
    ctx.beginPath();
    ctx.arc(0, 4, 4 + pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  drawStrangeFog(ctx, marker, pulse) {
    const size = marker.size ?? 72;

    for (let layer = 0; layer < 3; layer += 1) {
      const radius = size * (0.35 + layer * 0.18) + pulse * 6;
      ctx.fillStyle = `rgba(140, 160, 190, ${0.04 + layer * 0.03})`;
      ctx.beginPath();
      ctx.ellipse(layer * 6 - 6, layer * 2, radius, radius * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawGlowingPawprints(ctx, marker, pulse) {
    const color = marker.color ?? "#b89cff";
    ctx.fillStyle = hexToRgba(color, 0.25 + pulse * 0.35);

    for (let index = 0; index < 4; index += 1) {
      const px = index * 10 - 15;
      const py = -index * 4 + 6;
      ctx.beginPath();
      ctx.ellipse(px, py, 4, 3.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hexToRgba(color, 0.18 + pulse * 0.2);
    }
  }

  drawDistantRoarSign(ctx, marker, pulse) {
    const color = marker.color ?? "#f0d890";
    ctx.strokeStyle = hexToRgba(color, 0.25 + pulse * 0.35);
    ctx.lineWidth = 2;

    for (let ring = 1; ring <= 3; ring += 1) {
      ctx.beginPath();
      ctx.arc(0, 0, ring * 8 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawSubBiomeHerbs(herbs, camera) {
    if (!herbs || herbs.length === 0) {
      return;
    }

    const ctx = this.context;
    ctx.save();

    for (const herb of herbs) {
      const screen = camera.worldToScreen(herb);
      drawHerb(ctx,screen,herb.bobPhase);
    }

    ctx.restore();
  }

  drawSubBiomePortal(portal, camera) {
    if (!portal) {
      return;
    }

    const ctx = this.context;
    const screen = camera.worldToScreen(portal);
    const bob = Math.sin(portal.bobPhase ?? 0) * 6;
    const y = screen.y + bob;
    const pulse = 0.5 + Math.sin((portal.bobPhase ?? 0) * 1.4) * 0.5;
    const radius = portal.radius ?? 52;

    ctx.save();

    ctx.translate(screen.x,y);
    const light=ctx.createRadialGradient(0,0,1,0,0,radius*1.63);
    light.addColorStop(0,"#fffaff");light.addColorStop(.23,"#cf9aff");
    light.addColorStop(.46,"#6711c9");light.addColorStop(.68,"#a853ff7c");light.addColorStop(1,"#ab86ff00");
    ctx.fillStyle=light;ctx.fillRect(-radius*2,-radius*2,radius*4,radius*4);
    ctx.save();
    ctx.rotate(portal.bobPhase*.71);
    for(let i=0;i<6;i++){
      ctx.rotate(Math.PI/3);
      ctx.strokeStyle="#edd3ff";ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(0,0,radius-4+pulse*4,.12,.88);ctx.stroke();
      ctx.fillStyle="#fff2bf";ctx.fillRect(radius-4,-4,8,8);
      ctx.beginPath();ctx.moveTo(radius*.78,0);
      ctx.quadraticCurveTo(22,28,0,0);ctx.stroke();
    }
    ctx.restore();
    ctx.font="bold 28px Georgia";ctx.lineWidth=6;ctx.strokeStyle="#1b0b2f";
    ctx.textAlign="center";ctx.textBaseline="top";
    ctx.strokeText("Return",0,radius+9);ctx.fillStyle="#f7e7ff";ctx.fillText("Return",0,radius+9);

    ctx.restore();
  }

  drawCenteredSprite(ctx, sprite, x, y, size) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, 0, 0, SOURCE_SIZE, SOURCE_SIZE, x - size / 2, y - size / 2, size, size);
  }

  drawParticles(particleSystem, camera) {
    particleSystem.draw(this.context, camera);
  }

  drawLowHealthOverlay(health, maxHealth, pulse) {
    if (maxHealth <= 0) {
      return;
    }

    const ratio = health / maxHealth;
    const threshold = GameConfig.feedback.lowHealthThreshold ?? 0.25;

    if (ratio <= 0 || ratio >= threshold) {
      return;
    }

    const ctx = this.context;
    const intensity = (1 - ratio / threshold) * (0.55 + Math.sin(pulse) * 0.12);

    ctx.save();
    // A small, smooth texture avoids recomputing a full-resolution radial
    // gradient each frame at low health, precisely when frames matter most.
    if (!this.danger) {
      const tile=document.createElement("canvas");
      tile.width=384;tile.height=216;
      const brush=tile.getContext("2d");
      const tint=brush.createRadialGradient(192,108,43,192,108,162);
      tint.addColorStop(0,"rgba(120,18,24,.28)");
      tint.addColorStop(1,"rgba(120,18,24,.58)");
      brush.fillStyle=tint;brush.fillRect(0,0,384,216);
      this.danger=tile;
    }
    ctx.globalAlpha=intensity;
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(this.danger,0,0,this.width,this.height);
    ctx.restore();
  }
}

function getEnemyHealthColor(type) {
  const colors = {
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
    bat: "#d8c4a0",
    brute: "#8a6858",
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

  return colors[type] ?? "#68a850";
}
