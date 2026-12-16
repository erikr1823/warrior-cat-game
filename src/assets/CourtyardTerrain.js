import { paintVergeWhenReady } from "./patrol/Trail.js";
import { hashTile, mulberry32 } from "./WorldTiles.js";

/**
 * Original procedural courtyard pavement.
 * No third-party art. Stones share world-space corners so chunk edges match.
 * Palette is cool slate. Detail contrast stays low so characters read first.
 */

export const COURTYARD_CHUNK_SIZE = 512;

const CELL = 28;
const BLEED = 96;

const MORTAR = "#232a33";
const STONE = ["#424c59", "#3a4450", "#4b5664", "#353f4a", "#516070"];
const WORN = ["#596775", "#62707e", "#516070", "#6a7886"];
const DIRT = "#3a342c";
const MOSS = "#2c4634";
const GRASS = "#3d5a3a";

function snap(value) {
  return Math.round(value);
}

function cornerPoint(cellX, cellY) {
  const rand = mulberry32(hashTile(cellX, cellY) ^ 0xc0a1);
  return {
    x: cellX * CELL + (rand() - 0.5) * 8,
    y: cellY * CELL + (rand() - 0.5) * 7,
  };
}

function onCenterPath(worldX, worldY) {
  const drift = Math.sin(worldY * 0.0022) * 64;
  return Math.abs(worldX - drift) < 92;
}

function isBrokenCell(cellX, cellY) {
  const worldX = cellX * CELL + CELL * 0.5;
  const worldY = cellY * CELL + CELL * 0.5;

  if (Math.hypot(worldX, worldY) < 820) {
    return false;
  }

  const region = hashTile(Math.floor(worldX / 460), Math.floor(worldY / 460));

  if (region % 5 !== 0) {
    return false;
  }

  return hashTile(cellX, cellY) % 3 !== 0;
}

function isSlabOwner(cellX, cellY) {
  if (isBrokenCell(cellX, cellY) || isBrokenCell(cellX + 1, cellY)) {
    return false;
  }

  if (onCenterPath(cellX * CELL, cellY * CELL)) {
    return false;
  }

  return hashTile(cellX, cellY) % 9 === 0;
}

function insetPoints(points, amount) {
  let cx = 0;
  let cy = 0;

  for (const point of points) {
    cx += point.x;
    cy += point.y;
  }

  cx /= points.length;
  cy /= points.length;

  return points.map((point) => {
    const dx = cx - point.x;
    const dy = cy - point.y;
    const length = Math.hypot(dx, dy) || 1;
    return {
      x: point.x + (dx / length) * amount,
      y: point.y + (dy / length) * amount,
    };
  });
}

function trace(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(snap(points[0].x), snap(points[0].y));

  for (let index = 1; index < points.length; index += 1) {
    ctx.lineTo(snap(points[index].x), snap(points[index].y));
  }

  ctx.closePath();
}

function stoneFill(cellX, cellY, worn) {
  const rand = mulberry32(hashTile(cellX, cellY) ^ 0x51e);
  const palette = worn ? WORN : STONE;
  return palette[Math.floor(rand() * palette.length)];
}

export const slate = new Image();
slate.src = new URL("./environment/slate.webp", import.meta.url).href;
export function renderCourtyardChunk(chunkX, chunkY) {
  const canvas = document.createElement("canvas");
  canvas.width = COURTYARD_CHUNK_SIZE;
  canvas.height = COURTYARD_CHUNK_SIZE;
  const ctx = canvas.getContext("2d");
  const originX = chunkX * COURTYARD_CHUNK_SIZE;
  const originY = chunkY * COURTYARD_CHUNK_SIZE;

  // Paint directly into the existing LRU canvas, even on a cold start.
  function paintSlate() {
    const half = slate.naturalWidth / 2;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.drawImage(slate, (chunkX & 1) * half, (chunkY & 1) * half, half, half, 0, 0, 512, 512);
    ctx.fillStyle = "rgba(8,10,30,0.18)";
    ctx.fillRect(0, 0, 512, 512);
    paintVergeWhenReady(ctx,originX,originY,COURTYARD_CHUNK_SIZE,"castleCourtyard");
    ctx.restore();
  }
  if (slate.complete && slate.naturalWidth) {
    paintSlate();
    return canvas;
  }
  if (!slate.complete) slate.addEventListener("load", paintSlate, { once: true });
  ctx.fillStyle = MORTAR;
  ctx.fillRect(0, 0, COURTYARD_CHUNK_SIZE, COURTYARD_CHUNK_SIZE);

  const startX = Math.floor((originX - BLEED) / CELL) - 1;
  const endX = Math.floor((originX + COURTYARD_CHUNK_SIZE + BLEED) / CELL) + 1;
  const startY = Math.floor((originY - BLEED) / CELL) - 1;
  const endY = Math.floor((originY + COURTYARD_CHUNK_SIZE + BLEED) / CELL) + 1;

  for (let cellY = startY; cellY <= endY; cellY += 1) {
    for (let cellX = startX; cellX <= endX; cellX += 1) {
      if (isBrokenCell(cellX, cellY)) {
        const topLeft = cornerPoint(cellX, cellY);
        const dirtRand = mulberry32(hashTile(cellX, cellY) ^ 0xd17);
        ctx.fillStyle = dirtRand() > 0.45 ? DIRT : "#33382c";
        ctx.beginPath();
        ctx.ellipse(
          topLeft.x + 14 - originX,
          topLeft.y + 14 - originY,
          16 + dirtRand() * 14,
          10 + dirtRand() * 8,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.fillStyle = GRASS;
        ctx.fillRect(snap(topLeft.x + 8 - originX), snap(topLeft.y + 6 - originY), 2, 7);
        ctx.fillRect(snap(topLeft.x + 14 - originX), snap(topLeft.y + 10 - originY), 2, 6);
        continue;
      }

      if (isSlabOwner(cellX - 1, cellY)) {
        continue;
      }

      const slab = isSlabOwner(cellX, cellY);
      const worldX = cellX * CELL + CELL * 0.5;
      const worldY = cellY * CELL + CELL * 0.5;
      const worn = onCenterPath(worldX, worldY);
      const span = slab ? 2 : 1;
      const raw = [
        cornerPoint(cellX, cellY),
        cornerPoint(cellX + span, cellY),
        cornerPoint(cellX + span, cellY + 1),
        cornerPoint(cellX, cellY + 1),
      ].map((point) => ({ x: point.x - originX, y: point.y - originY }));
      const face = insetPoints(raw, worn ? 1.6 : 2.2);

      ctx.fillStyle = stoneFill(cellX, cellY, worn || slab);
      trace(ctx, face);
      ctx.fill();

      ctx.strokeStyle = "rgba(154, 168, 182, 0.28)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(snap(face[0].x), snap(face[0].y));
      ctx.lineTo(snap(face[1].x), snap(face[1].y));
      ctx.stroke();

      ctx.strokeStyle = "rgba(16, 20, 28, 0.45)";
      ctx.beginPath();
      ctx.moveTo(snap(face[2].x), snap(face[2].y));
      ctx.lineTo(snap(face[3].x), snap(face[3].y));
      ctx.stroke();

      const detail = mulberry32(hashTile(cellX, cellY) ^ 0x9c);
      const midX = (face[0].x + face[2].x) * 0.5;
      const midY = (face[0].y + face[2].y) * 0.5;

      if (detail() < 0.16) {
        ctx.strokeStyle = "rgba(22, 26, 34, 0.55)";
        ctx.beginPath();
        ctx.moveTo(snap(midX - 6), snap(midY));
        ctx.lineTo(snap(midX + 7), snap(midY + 2));
        ctx.stroke();
      }

      if (!worn && detail() < 0.2) {
        ctx.fillStyle = MOSS;
        ctx.fillRect(snap(face[2].x - 3), snap(face[2].y - 3), 4, 3);
      }

      if (detail() < 0.07 && Math.hypot(worldX, worldY) < 680) {
        ctx.fillStyle = "rgba(122, 104, 64, 0.45)";
        ctx.fillRect(snap(midX - 2), snap(midY - 2), 4, 4);
        ctx.fillStyle = "rgba(28, 34, 42, 0.7)";
        ctx.fillRect(snap(midX - 1), snap(midY - 1), 2, 2);
      }
    }
  }

  const leaves = mulberry32(hashTile(chunkX, chunkY) ^ 0x1eaf);
  for (let index = 0; index < 10; index += 1) {
    ctx.globalAlpha = 0.22 + leaves() * 0.2;
    ctx.fillStyle = leaves() > 0.5 ? "#5a4636" : "#2c4634";
    ctx.fillRect(snap(leaves() * COURTYARD_CHUNK_SIZE), snap(leaves() * COURTYARD_CHUNK_SIZE), 3, 2);
  }

  ctx.globalAlpha = 1;
  return canvas;
}
