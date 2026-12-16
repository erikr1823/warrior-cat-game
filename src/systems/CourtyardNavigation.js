import { COURTYARD_LAYOUT } from "../assets/environment/courtyard/CourtyardLayout.js";

const BLOCKS = [];

for (const place of COURTYARD_LAYOUT) {
  if (!place.blocks) {
    continue;
  }

  const flip = place.flip ? -1 : 1;

  for (const block of place.blocks) {
    if (block.type === "circle") {
      BLOCKS.push({
        type: "circle",
        x: place.x + block.x * flip,
        y: place.y + block.y,
        r: block.r,
      });
      continue;
    }

    const width = block.w;
    const localX = flip === -1 ? -(block.x + width) : block.x;
    BLOCKS.push({
      type: "rect",
      x: place.x + localX,
      y: place.y + block.y,
      w: width,
      h: block.h,
    });
  }
}

export function courtyardBlocksActive(worldId) {
  return worldId === "castleCourtyard" && BLOCKS.length > 0;
}

function pushFromRect(position, radius, rect) {
  const nearestX = Math.max(rect.x, Math.min(position.x, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(position.y, rect.y + rect.h));
  let dx = position.x - nearestX;
  let dy = position.y - nearestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= radius * radius) {
    return false;
  }

  if (distSq < 0.01) {
    const left = position.x - rect.x;
    const right = rect.x + rect.w - position.x;
    const top = position.y - rect.y;
    const bottom = rect.y + rect.h - position.y;
    const min = Math.min(left, right, top, bottom);

    if (min === left) {
      position.x = rect.x - radius;
    } else if (min === right) {
      position.x = rect.x + rect.w + radius;
    } else if (min === top) {
      position.y = rect.y - radius;
    } else {
      position.y = rect.y + rect.h + radius;
    }

    return true;
  }

  const dist = Math.sqrt(distSq);
  const push = (radius - dist) / dist;
  position.x += dx * push;
  position.y += dy * push;
  return true;
}

function pushFromCircle(position, radius, circle) {
  const dx = position.x - circle.x;
  const dy = position.y - circle.y;
  const min = radius + circle.r;
  const dist = Math.hypot(dx, dy);

  if (dist >= min) {
    return false;
  }

  if (dist < 0.01) {
    position.x += min;
    return true;
  }

  const push = (min - dist) / dist;
  position.x += dx * push;
  position.y += dy * push;
  return true;
}

export function resolveCourtyardCircle(position, radius, worldId) {
  if (!courtyardBlocksActive(worldId)) {
    return false;
  }

  let moved = false;

  for (let pass = 0; pass < 2; pass += 1) {
    for (const block of BLOCKS) {
      const hit = block.type === "circle"
        ? pushFromCircle(position, radius, block)
        : pushFromRect(position, radius, block);
      moved = moved || hit;
    }
  }

  return moved;
}

export function courtyardPositionBlocked(x, y, radius, worldId) {
  if (!courtyardBlocksActive(worldId)) {
    return false;
  }

  const probe = { x, y };
  return resolveCourtyardCircle(probe, radius, worldId);
}

export function resolveCourtyardActors(game) {
  const worldId = game.worldMap?.activeWorldId;

  if (!courtyardBlocksActive(worldId)) {
    return;
  }

  resolveCourtyardCircle(game.player.position, game.player.collisionRadius ?? 38, worldId);

  for (const enemy of game.enemies) {
    if (enemy.isDead) {
      continue;
    }

    resolveCourtyardCircle(enemy.position, enemy.collisionRadius ?? enemy.radius ?? 28, worldId);
  }
}
