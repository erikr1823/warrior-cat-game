import { drawBastions } from "../assets/environment/Bastions.js";
import { PatrolLandscape } from "../assets/patrol/PatrolLandscape.js";
import { GameConfig } from "../config/GameConfig.js";
import { EverRogueTileset } from "../assets/EverRogueTileset.js";
import { drawBiomeDecoration, drawBiomeCluster, drawFloorOverlay } from "../assets/BiomeDecorations.js";
import { getBiomeEnvironment, rollBiomePropType } from "../config/BiomeEnvironmentConfig.js";
import {
  createWorldTileSet,
  getTileSize,
  getTileWeights,
  hashTile,
  mulberry32,
} from "../assets/WorldTiles.js";
import { wrapWorldPosition } from "../core/WorldWrap.js";
import { renderCourtyardChunk } from "../assets/CourtyardTerrain.js";
import { drawEnvironmentAsset, paintedProps, getEnvironmentAsset } from "../assets/environment/EnvironmentAssets.js";
import { visibleCourtyard } from "../assets/environment/courtyard/CourtyardLayout.js";

const DEFAULT_DECORATION_TYPES = ["rock", "bone", "grassPatch", "candle", "ruin"];
const COURTYARD_CHUNK_ASSETS = {
  weedTuft: "courtyard-grass",
  grassPatch: "courtyard-grass",
  bush: "hedge-bush",
  flowers: "hedge-bush",
  barrelCrate: "supply-barrel",
};

const SWAY_TYPES = {
  weedTuft: 0.05,
  banner: 0.06,
  canopyTree: 0.025,
  bush: 0.035,
  flowers: 0.04,
  grassPatch: 0.05,
};

export class WorldMap {
  constructor(config = GameConfig.world) {
    this.config = config;
    this.landscape = new PatrolLandscape();
    this.tileSize = config.tileSize ?? getTileSize();
    this.chunkSize = config.chunkSize ?? 512;
    this.bounds = config.bounds;
    this.decorationCache = new Map();
    this.courtyardChunks = new Map();
    this.visibleDrawList = [];
    this.usePixelTileset = config.useEverRogueTileset ?? true;
    this.tileset = new EverRogueTileset();
    this.tileSets = {};
    this.activeTilePalette = "castleCourtyard";
    this.activeWorldId = "castleCourtyard";
    this.activeDecorationTypes = DEFAULT_DECORATION_TYPES;
    this.activeDecorationKey = DEFAULT_DECORATION_TYPES.join("|");
    this.activeTileWeights = getTileWeights(this.activeTilePalette);
  }

  applyWorld(world) {
    const paletteId = world?.tilePalette ?? this.activeTilePalette;
    const worldId = world?.id ?? this.activeWorldId;
    const decorationTypes =
      world?.decorationTypes?.length > 0 ? world.decorationTypes : DEFAULT_DECORATION_TYPES;
    const decorationKey = decorationTypes.join("|");

    if (
      worldId === this.activeWorldId &&
      paletteId === this.activeTilePalette &&
      decorationKey === this.activeDecorationKey
    ) {
      return;
    }

    this.setTilePalette(paletteId);
    this.activeWorldId = worldId;
    this.activeDecorationTypes = decorationTypes;
    this.activeDecorationKey = decorationKey;
    this.activeTileWeights = getTileWeights(paletteId);
    this.decorationCache.clear();
    this.courtyardChunks.clear();
  }

  setTilePalette(paletteId) {
    if (this.activeTilePalette === paletteId) {
      return;
    }

    this.activeTilePalette = paletteId;

    if (!this.tileSets[paletteId]) {
      this.tileSets[paletteId] = createWorldTileSet(paletteId);
    }
  }

  getActiveTiles() {
    if (!this.tileSets[this.activeTilePalette]) {
      this.tileSets[this.activeTilePalette] = createWorldTileSet(this.activeTilePalette);
    }

    return this.tileSets[this.activeTilePalette];
  }

  async load() {
    if (!this.usePixelTileset) {
      return;
    }

    await this.tileset.load();
  }

  usesEverRogueTiles() {
    return this.usePixelTileset && this.tileset.isReady;
  }

  clampPosition(position) {
    position.x = Math.max(this.bounds.minX, Math.min(this.bounds.maxX, position.x));
    position.y = Math.max(this.bounds.minY, Math.min(this.bounds.maxY, position.y));
  }

  wrapPosition(position) {
    if (this.config.endless) return false;
    if (!this.config.wrapWorld) {
      this.clampPosition(position);
      return false;
    }

    return wrapWorldPosition(position, this.bounds);
  }

  draw(ctx, camera, focus = null) {
    ctx.imageSmoothingEnabled = false;
    this.paintedRegion = this.landscape.draw(ctx, camera, this.activeWorldId, this.breakables);
    if (this.paintedRegion) {
      drawBastions(ctx,camera,this.activeWorldId,focus);
      this.drawEdgeFade(ctx, camera);
      return;
    }
    this.drawTiles(ctx, camera);
    drawBastions(ctx,camera,this.activeWorldId,focus);
    this.drawDecorations(ctx, camera, focus, focus ? "behind" : "all");
    this.drawEdgeFade(ctx, camera);
  }

  drawForeground(ctx, camera, focus) {
    if (!focus || this.paintedRegion) {
      return;
    }

    ctx.imageSmoothingEnabled = false;
    this.drawDecorations(ctx, camera, focus, "front");
  }

  usesCourtyardTerrain() {
    return this.activeTilePalette === "castleCourtyard";
  }

  pickProceduralTile(tileX, tileY) {
    const tiles = this.getActiveTiles();
    const hash = hashTile(tileX, tileY);
    const rand = mulberry32(hash);
    const roll = rand();
    const weights = this.activeTileWeights;
    const moss = weights.moss ?? 0.12;
    const cracked = weights.cracked ?? 0.08;
    const stone = weights.stone ?? 0.22;

    if (roll < moss) {
      return tiles.mossStoneTiles[this.modIndex(hash, tiles.mossStoneTiles.length)];
    }

    if (roll < moss + cracked && tiles.crackedStoneTiles?.length) {
      return tiles.crackedStoneTiles[this.modIndex(hash, tiles.crackedStoneTiles.length)];
    }

    if (roll < moss + cracked + stone) {
      return tiles.stoneTiles[this.modIndex(hash, tiles.stoneTiles.length)];
    }

    return tiles.grassTiles[this.modIndex(hash, tiles.grassTiles.length)];
  }

  drawFloorOverlayForTile(ctx, tileX, tileY, screenX, screenY, tileSize) {
    const env = getBiomeEnvironment(this.activeWorldId);

    if (!env.floorOverlays?.length) {
      return;
    }

    const hash = hashTile(tileX, tileY);
    const rand = mulberry32(hash ^ 0xf10bad0);
    const overlayRoll = rand();

    if (overlayRoll > env.overlayChance) {
      return;
    }

    const overlayType =
      env.floorOverlays[Math.floor(rand() * env.floorOverlays.length)] ?? env.floorOverlays[0];
    drawFloorOverlay(ctx, overlayType, hash, screenX, screenY, tileSize);
  }

  drawProceduralTile(ctx, tileX, tileY, screenX, screenY, tileSize) {
    const tile = this.pickProceduralTile(tileX, tileY);

    if (tile) {
      ctx.drawImage(tile, screenX, screenY, tileSize, tileSize);
    } else {
      ctx.fillStyle = "#3f5a3d";
      ctx.fillRect(screenX, screenY, tileSize, tileSize);
    }

    this.drawFloorOverlayForTile(ctx, tileX, tileY, screenX, screenY, tileSize);
  }

  modIndex(value, length) {
    return ((value % length) + length) % length;
  }

  drawTiles(ctx, camera) {
    if (this.usesCourtyardTerrain()) {
      this.drawCourtyardChunks(ctx, camera);
      return;
    }

    const tileSize = this.tileSize;
    const zoom = camera.zoom;
    const scaledTileSize = tileSize * zoom;
    const startTileX = Math.floor(camera.position.x / tileSize) - 1;
    const endTileX = Math.ceil((camera.position.x + camera.viewWidth) / tileSize) + 1;
    const startTileY = Math.floor(camera.position.y / tileSize) - 1;
    const endTileY = Math.ceil((camera.position.y + camera.viewHeight) / tileSize) + 1;

    for (let tileY = startTileY; tileY <= endTileY; tileY += 1) {
      for (let tileX = startTileX; tileX <= endTileX; tileX += 1) {
        const worldX = tileX * tileSize;
        const worldY = tileY * tileSize;
        const screenX = (worldX - camera.position.x) * zoom;
        const screenY = (worldY - camera.position.y) * zoom;

        if (this.usesEverRogueTiles()) {
          const tileRef = this.tileset.pickFloorTile(tileX, tileY);
          const drew = this.tileset.drawTile(ctx, tileRef, screenX, screenY, scaledTileSize);

          if (!drew) {
            this.drawProceduralTile(ctx, tileX, tileY, screenX, screenY, scaledTileSize);
          } else {
            this.drawFloorOverlayForTile(ctx, tileX, tileY, screenX, screenY, scaledTileSize);
          }
        } else {
          this.drawProceduralTile(ctx, tileX, tileY, screenX, screenY, scaledTileSize);
        }
      }
    }
  }

  getChunkDecorations(chunkX, chunkY) {
    const key = `${this.activeWorldId}:${chunkX},${chunkY}`;

    if (this.decorationCache.has(key)) {
      return this.decorationCache.get(key);
    }

    const decorations = this.generateChunkDecorations(chunkX, chunkY);
    this.decorationCache.set(key, decorations);

    if (this.decorationCache.size > this.config.maxCachedChunks) {
      const oldestKey = this.decorationCache.keys().next().value;
      this.decorationCache.delete(oldestKey);
    }

    return decorations;
  }

  generateChunkDecorations(chunkX, chunkY) {
    if (this.activeWorldId === "castleCourtyard") return [];

    const rand = mulberry32(hashTile(chunkX, chunkY) ^ 0x9e3779b9);
    const env = getBiomeEnvironment(this.activeWorldId);
    const countMin = env.decorationsPerChunk[0];
    const countMax = env.decorationsPerChunk[1];
    const count = Math.floor(rand() * (countMax - countMin + 1)) + countMin;
    const density = this.config.decorationDensity * (env.densityMultiplier ?? 1);
    const decorations = [];
    const chunkWorldX = chunkX * this.chunkSize;
    const chunkWorldY = chunkY * this.chunkSize;
    const margin = 96;
    const edgeBias = env.preferEdgePlacement ?? 0;

    for (let i = 0; i < count; i += 1) {
      if (rand() > density) {
        continue;
      }

      let type;

      if (this.activeWorldId === "graveyard" && rand() < (env.chapelChance ?? 0)) {
        type = "chapel";
      } else {
        type = rollBiomePropType(this.activeWorldId, rand, this.activeDecorationTypes);
      }

      const position = this.pickDecorationPosition(
        rand,
        chunkWorldX,
        chunkWorldY,
        margin,
        edgeBias,
      );

      if (this.blocksSpawnRoute(position, env)) {
        continue;
      }

      decorations.push({
        kind: "prop",
        type,
        x: position.x,
        y: position.y,
        variant: Math.floor(rand() * 1000),
        scale: (0.85 + rand() * 0.35) * (env.propScale ?? 1),
      });
    }

    if (env.clusters?.length && rand() < (env.clusterChance ?? 0)) {
      const clusterType = env.clusters[Math.floor(rand() * env.clusters.length)];
      const position = this.pickDecorationPosition(
        rand,
        chunkWorldX,
        chunkWorldY,
        margin + 16,
        Math.max(edgeBias, 0.55),
      );

      if (!this.blocksSpawnRoute(position, env)) {
        decorations.unshift({
          kind: "cluster",
          type: clusterType,
          x: position.x,
          y: position.y,
          variant: Math.floor(rand() * 1000),
          scale: (0.95 + rand() * 0.2) * (env.propScale ?? 1),
        });
      }
    }

    return decorations;
  }

  blocksSpawnRoute(position, env) {
    const clearRadius = env.spawnClearRadius ?? 0;

    if (clearRadius <= 0) {
      return false;
    }

    return Math.hypot(position.x, position.y) < clearRadius;
  }

  pickDecorationPosition(rand, chunkWorldX, chunkWorldY, margin, edgeBias = 0) {
    const innerSize = this.chunkSize - margin * 2;

    if (edgeBias <= 0 || rand() > edgeBias) {
      return {
        x: chunkWorldX + margin + rand() * innerSize,
        y: chunkWorldY + margin + rand() * innerSize,
      };
    }

    const side = Math.floor(rand() * 4);
    const band = margin + rand() * Math.min(120, innerSize * 0.35);

    if (side === 0) {
      return {
        x: chunkWorldX + band,
        y: chunkWorldY + margin + rand() * innerSize,
      };
    }

    if (side === 1) {
      return {
        x: chunkWorldX + this.chunkSize - band,
        y: chunkWorldY + margin + rand() * innerSize,
      };
    }

    if (side === 2) {
      return {
        x: chunkWorldX + margin + rand() * innerSize,
        y: chunkWorldY + band,
      };
    }

    return {
      x: chunkWorldX + margin + rand() * innerSize,
      y: chunkWorldY + this.chunkSize - band,
    };
  }

  getCourtyardChunk(chunkX, chunkY) {
    const key = `${chunkX},${chunkY}`;
    const cached = this.courtyardChunks.get(key);

    if (cached) {
      this.courtyardChunks.delete(key);
      this.courtyardChunks.set(key, cached);
      return cached;
    }

    const canvas = renderCourtyardChunk(chunkX, chunkY);
    this.courtyardChunks.set(key, canvas);

    const maxChunks = this.config.maxCourtyardChunks ?? 48;

    if (this.courtyardChunks.size > maxChunks) {
      const oldestKey = this.courtyardChunks.keys().next().value;
      this.courtyardChunks.delete(oldestKey);
    }

    return canvas;
  }

  drawCourtyardChunks(ctx, camera) {
    const size = this.chunkSize;
    const zoom = camera.zoom;
    const startChunkX = Math.floor(camera.position.x / size) - 1;
    const endChunkX = Math.ceil((camera.position.x + camera.viewWidth) / size);
    const startChunkY = Math.floor(camera.position.y / size) - 1;
    const endChunkY = Math.ceil((camera.position.y + camera.viewHeight) / size);

    for (let chunkY = startChunkY; chunkY <= endChunkY; chunkY += 1) {
      for (let chunkX = startChunkX; chunkX <= endChunkX; chunkX += 1) {
        const screenX = Math.floor((chunkX * size - camera.position.x) * zoom);
        const screenY = Math.floor((chunkY * size - camera.position.y) * zoom);
        const drawSize = Math.ceil(size * zoom) + 1;
        ctx.drawImage(this.getCourtyardChunk(chunkX, chunkY), screenX, screenY, drawSize, drawSize);
      }
    }
  }

  forEachVisibleDecoration(camera, callback) {
    const padding = this.config.decorationDrawPadding ?? 96;
    const zoom = camera.zoom;
    const startChunkX = Math.floor((camera.position.x - padding) / this.chunkSize);
    const endChunkX = Math.floor((camera.position.x + camera.viewWidth + padding) / this.chunkSize);
    const startChunkY = Math.floor((camera.position.y - padding) / this.chunkSize);
    const endChunkY = Math.floor((camera.position.y + camera.viewHeight + padding) / this.chunkSize);

    for (let chunkY = startChunkY; chunkY <= endChunkY; chunkY += 1) {
      for (let chunkX = startChunkX; chunkX <= endChunkX; chunkX += 1) {
        for (const decoration of this.getChunkDecorations(chunkX, chunkY)) {
          const screenX = (decoration.x - camera.position.x) * zoom;
          const screenY = (decoration.y - camera.position.y) * zoom;

          if (
            screenX < -padding ||
            screenX > camera.width + padding ||
            screenY < -padding ||
            screenY > camera.height + padding
          ) {
            continue;
          }

          callback(decoration, screenX, screenY);
        }
      }
    }
  }

  drawDecorations(ctx, camera, focus = null, pass = "all") {
    const items = this.visibleDrawList;
    items.length = 0;
    const zoom = camera.zoom;

    this.forEachVisibleDecoration(camera, (decoration, screenX, screenY) => {
      items.push({
        mode: "deco",
        decoration,
        x: screenX,
        y: screenY,
        sortY: decoration.y,
        worldX: decoration.x,
        worldY: decoration.y,
      });
    });

    if (this.usesCourtyardTerrain()) {
      const pad = 920;

      for (const place of visibleCourtyard(camera)) {
        const screenX = (place.x - camera.position.x) * zoom;
        const screenY = (place.y - camera.position.y) * zoom;

        if (
          screenX < -pad ||
          screenX > camera.width + pad ||
          screenY < -180 ||
          screenY > camera.height + pad
        ) {
          continue;
        }

        items.push({
          mode: "landmark",
          place,
          x: screenX,
          y: screenY,
          sortY: place.y,
          worldX: place.x,
          worldY: place.y,
        });
      }
    }

    items.sort((a, b) => a.sortY - b.sortY);

    for (const item of items) {
      const inFront = Boolean(focus) && item.sortY > focus.y + 10;

      if (pass === "behind" && inFront) {
        continue;
      }

      if (pass === "front" && !inFront) {
        continue;
      }

      if ((item.place?.asset==="supply-crate" || item.place?.asset==="supply-barrel") &&
          this.breakables?.register(item.worldX,item.worldY,116,-1)) continue;
      let alpha = 1;

      if (pass === "front" && focus) {
        const prop = item.place?.asset ?? (this.usesCourtyardTerrain() && COURTYARD_CHUNK_ASSETS[item.decoration?.type]);
        const rect = paintedProps[prop];
        const asset = prop && getEnvironmentAsset(prop);
        const w = rect?.[4] ?? asset?.width ?? 0;
        const h = rect?.[5] ?? asset?.height ?? 0;
        const distance = Math.hypot(
          Math.max(0, Math.abs(item.worldX - focus.x) - w / 2),
          Math.max(0, item.worldY - focus.y - h)
        );
        const fadeRadius = prop ? 64 : 120;

        if (distance < fadeRadius) {
          alpha = 0.28 + (distance / fadeRadius) * 0.72;
        }
      }

      if (item.mode === "landmark") {
        drawEnvironmentAsset(ctx, item.place.asset, item.x, item.y, zoom, {
          alpha,
          flip: item.place.flip,
        });
        continue;
      }

      this.drawDecoration(ctx, item.decoration, item.x, item.y, zoom, alpha);
    }
  }

  drawDecoration(ctx, decoration, x, y, zoom = 1, alpha = 1) {
    if (this.usesCourtyardTerrain() && decoration.kind !== "cluster") {
      const assetId = COURTYARD_CHUNK_ASSETS[decoration.type];

      if (assetId) {
        drawEnvironmentAsset(ctx, assetId, x, y, zoom, { alpha });
        return;
      }
    }

    const scale = (decoration.scale ?? 1) * zoom;
    const swayAmount = SWAY_TYPES[decoration.type] ?? 0;
    const sway = swayAmount
      ? Math.sin(performance.now() * 0.0016 + decoration.x * 0.02) * swayAmount
      : 0;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(16, 12, 8, 0.3)";
    ctx.beginPath();
    ctx.ellipse(x + 4 * zoom, y + 7 * zoom, 18 * scale, 6 * zoom, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(x, y);
    ctx.rotate(sway);
    ctx.scale(scale, scale);

    if (decoration.kind === "cluster") {
      drawBiomeCluster(ctx, decoration.type, decoration.variant);
      ctx.restore();
      return;
    }

    if (
      this.usesEverRogueTiles() &&
      this.tileset.drawDecoration(ctx, decoration.type, decoration.variant, 0, 0, 1)
    ) {
      ctx.restore();
      return;
    }

    drawBiomeDecoration(ctx, decoration.type, decoration.variant);
    ctx.restore();
  }

  drawEdgeFade(ctx, camera) {
    if (this.config.endless || this.config.wrapWorld) {
      return;
    }

    const bounds = this.bounds;
    const fadeSize = this.config.edgeFadeSize ?? 420;
    const playerWorldX = camera.position.x + camera.viewWidth / 2;
    const playerWorldY = camera.position.y + camera.viewHeight / 2;

    const leftDist = playerWorldX - bounds.minX;
    const rightDist = bounds.maxX - playerWorldX;
    const topDist = playerWorldY - bounds.minY;
    const bottomDist = bounds.maxY - playerWorldY;
    const minDist = Math.min(leftDist, rightDist, topDist, bottomDist);

    if (minDist >= fadeSize) {
      return;
    }

    const alpha = (1 - minDist / fadeSize) * 0.28;
    ctx.fillStyle = `rgba(8, 10, 14, ${alpha})`;
    ctx.fillRect(0, 0, camera.width, camera.height);
  }
}
