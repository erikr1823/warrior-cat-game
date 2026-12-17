import { parcel } from "../assets/environment/Bastions.js";
import { siteBlocks, hasSites } from "../assets/patrol/Landmarks.js";
import { districtAt } from "../assets/environment/courtyard/CourtyardLayout.js";

export function courtyardBlocksActive(worldId) {
  return worldId === "castleCourtyard" || hasSites(worldId);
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

  const area=parcel(worldId,position.x,position.y);
  let moved=false;
  if (area) for(const rect of area.blocks) moved=pushFromRect(position,radius,rect)||moved;
  if (worldId!=="castleCourtyard") {
    const site=siteBlocks(worldId,position.x,position.y);
    if (!site?.block) return moved;
    moved=pushFromRect(position,radius,site.block)||moved;
    return site.pier ? pushFromRect(position,radius,site.pier)||moved : moved;
  }
  const {blocks} = districtAt(position.x, position.y);
  for (let pass = 0; pass < 2; pass += 1) {
    if (pass && !moved) break;
    if (pass && area) for (const rect of area.blocks) pushFromRect(position,radius,rect);
    for (const block of blocks) {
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

export function resolveCourtyardActors(game,dt=0) {
  const worldId = game.worldMap?.activeWorldId;

  if (!courtyardBlocksActive(worldId)) {
    return;
  }

  resolveCourtyardCircle(game.player.position, game.player.collisionRadius ?? 38, worldId);

  for (const enemy of game.enemies) {
    if (enemy.isDead) {
      continue;
    }

    const p=enemy.position, r=enemy.collisionRadius ?? enemy.radius ?? 28;
    const x=p.x,y=p.y;
    const collided=resolveCourtyardCircle(p,r,worldId);
    if (!dt || !collided || enemy.isBoss || enemy.isTreasureGoblin) continue;
    // A pursuer pushing squarely into a face picks a flank and commits to
    // it briefly. Check the new position too, so a return wall still holds.
    const horizontal=Math.abs(p.y-y)>Math.abs(p.x-x);
    const along=horizontal?enemy.velocity.x:enemy.velocity.y;
    if (Math.abs(along)>enemy.speed*.52) continue;
    const side=horizontal?"x":"y";
    if (!(enemy.skirtUntil>game.survivalTime) || enemy.skirtAxis!==side) {
      enemy.skirtAxis=side;
      enemy.skirtUntil=game.survivalTime+2.3;
      enemy.skirtSign=(game.player.position[side]-p[side]>=0?1:-1);
    }
    p[side]+=enemy.skirtSign*enemy.speed*dt*.69;
    resolveCourtyardCircle(p,r,worldId);
  }
}
