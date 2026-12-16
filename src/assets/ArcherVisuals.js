import { normalizeVector } from "../core/MathUtils.js";

export const ARCHER_CHARACTER_ID = "bramblepaw";

const WALK_BOB = [0, -4, 0, -4];
const WALK_SWAY = [0, 3, 0, -3];
const WALK_ARM = [0, 8, 0, -8];

/** Screen-space hand grip as fractions of render size from player center. */
const HAND_OFFSET = {
  down: { x: 0.26, y: -0.23 },
  up: { x: 0.22, y: -0.18 },
  left: { x: -0.29, y: -0.2 },
  right: { x: 0.29, y: -0.2 },
};

/** Idle bow tilt per facing: the bow stays vertical and sits beside the body. */
const IDLE_BOW_ANGLE = {
  down: -0.1,
  up: -0.24,
  left: Math.PI - 0.12,
  right: 0.12,
};

export function isArcherCharacter(player) {
  return player?.characterId === ARCHER_CHARACTER_ID;
}

function getBowDrawPhase(player) {
  const duration = Math.max(0.001, player.bowDrawDuration ?? 0.13);
  if (player.bowDrawTime <= 0) {
    return 0;
  }
  return player.bowDrawTime / duration;
}

function getStringPull(drawPhase, radius) {
  if (drawPhase <= 0) {
    return 0;
  }

  if (drawPhase > 0.3) {
    const drawEase = (drawPhase - 0.3) / 0.7;
    return drawEase * radius * 0.46;
  }

  return (drawPhase / 0.3) * radius * 0.08;
}

function getHandAnchor(screenX, screenY, facing, renderWidth, renderHeight, walkFrame) {
  const bob = (WALK_BOB[walkFrame % WALK_BOB.length] / 120) * renderHeight;
  const sway = (WALK_SWAY[walkFrame % WALK_SWAY.length] / 120) * renderWidth;
  const arm = (WALK_ARM[walkFrame % WALK_ARM.length] / 120) * renderHeight;
  const offset = HAND_OFFSET[facing] ?? HAND_OFFSET.down;

  return {
    x: screenX + sway * 0.2 + renderWidth * offset.x,
    y: screenY + bob * 0.35 + renderHeight * offset.y + arm * 0.12,
  };
}

function getAimSideOffset(aim, renderWidth) {
  if (!aim || Math.abs(aim.x) < 0.2) {
    return 0;
  }

  return Math.sign(aim.x) * renderWidth * 0.08;
}

function lerpAngle(from, to, amount) {
  const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + delta * amount;
}

function getBowAngle(facing, drawPhase, aim) {
  const idleAngle = IDLE_BOW_ANGLE[facing] ?? 0;
  if (drawPhase <= 0.08 || !aim || (aim.x === 0 && aim.y === 0)) {
    return idleAngle;
  }

  const aimAngle = Math.atan2(aim.y, aim.x);
  const rotateAmount = Math.min(1, (drawPhase - 0.08) / 0.42);
  return lerpAngle(idleAngle, aimAngle, rotateAmount);
}

function strokeBowLimb(ctx, gripY, tipX, tipY, controlX, controlY, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(0, gripY);
  ctx.quadraticCurveTo(controlX, controlY, tipX, tipY);
  ctx.stroke();
}

function fillPixelRect(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(width)), Math.max(1, Math.round(height)));
}

function drawBowTip(ctx, x, y, scale) {
  fillPixelRect(ctx, x - scale * 2.4, y - scale * 2.4, scale * 4.8, scale * 4.8, "#1c1008");
  fillPixelRect(ctx, x - scale * 1.5, y - scale * 1.6, scale * 3, scale * 3.2, "#6a3714");
  fillPixelRect(ctx, x - scale * 0.7, y - scale * 1.2, scale * 1.2, scale * 1.2, "#b06a2d");
}

function drawGripWrap(ctx, scale) {
  fillPixelRect(ctx, -scale * 3.6, -scale * 9.4, scale * 7.2, scale * 18.8, "#1a120b");
  fillPixelRect(ctx, -scale * 2.8, -scale * 8.4, scale * 5.6, scale * 16.8, "#6b3f1e");
  fillPixelRect(ctx, -scale * 3.2, -scale * 7.2, scale * 6.4, scale * 3.2, "#aebba1");
  fillPixelRect(ctx, -scale * 3.2, -scale * 1.8, scale * 6.4, scale * 3.6, "#d7dcc6");
  fillPixelRect(ctx, -scale * 3.2, scale * 4.1, scale * 6.4, scale * 3.1, "#aebba1");
  fillPixelRect(ctx, -scale * 1.2, -scale * 6.6, scale * 1.1, scale * 13.2, "rgba(255, 255, 235, 0.45)");
}

/** Wooden bow anchored at the player's bow hand (screen space). */
export function drawBowOverlay(ctx, screenX, screenY, player, renderWidth, renderHeight) {
  const facing = player.facing ?? "down";
  const bowHeight = renderHeight * 0.43;
  const halfBow = bowHeight * 0.5;
  const radius = bowHeight * 0.34;
  const drawPhase = getBowDrawPhase(player);
  const aim = player.bowAimDirection ?? player.aimDirection ?? { x: 1, y: 0 };
  const walkFrame = player.animFrame ?? 0;
  const hand = getHandAnchor(screenX, screenY, facing, renderWidth, renderHeight, walkFrame);
  const bowAngle = getBowAngle(facing, drawPhase, aim);
  const pull = getStringPull(drawPhase, radius);
  const scale = bowHeight / 62;
  const aimSideX = drawPhase > 0.08 ? getAimSideOffset(aim, renderWidth) * Math.min(1, drawPhase * 2.5) : 0;
  const handDrawX = drawPhase > 0 ? -pull * 0.08 : 0;
  const tipX = -radius * 0.12;
  const topTipY = -halfBow;
  const bottomTipY = halfBow;
  const stringX = tipX - pull;

  ctx.save();
  ctx.translate(
    hand.x + aimSideX + handDrawX * Math.cos(bowAngle),
    hand.y + handDrawX * Math.sin(bowAngle),
  );
  ctx.rotate(bowAngle);

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  strokeBowLimb(ctx, -scale * 5.2, tipX, topTipY, radius * 0.74, -halfBow * 0.7, scale * 4.3, "#1b0e07");
  strokeBowLimb(ctx, scale * 5.2, tipX, bottomTipY, radius * 0.74, halfBow * 0.7, scale * 4.3, "#1b0e07");
  strokeBowLimb(ctx, -scale * 5.2, tipX, topTipY, radius * 0.68, -halfBow * 0.68, scale * 2.8, "#7a421a");
  strokeBowLimb(ctx, scale * 5.2, tipX, bottomTipY, radius * 0.68, halfBow * 0.68, scale * 2.8, "#7a421a");
  strokeBowLimb(ctx, -scale * 5.2, tipX + scale * 0.5, topTipY + scale * 1.2, radius * 0.54, -halfBow * 0.58, scale * 0.9, "#c17a33");
  strokeBowLimb(ctx, scale * 5.2, tipX + scale * 0.5, bottomTipY - scale * 1.2, radius * 0.54, halfBow * 0.58, scale * 0.9, "#c17a33");

  drawBowTip(ctx, tipX, topTipY, scale);
  drawBowTip(ctx, tipX, bottomTipY, scale);
  drawGripWrap(ctx, scale);

  ctx.strokeStyle = "rgba(12, 10, 8, 0.75)";
  ctx.lineWidth = Math.max(1, scale * 1.35);
  ctx.beginPath();
  ctx.moveTo(tipX - scale * 0.5, topTipY + scale * 2);
  ctx.lineTo(stringX - scale * 0.4, 0);
  ctx.lineTo(tipX - scale * 0.5, bottomTipY - scale * 2);
  ctx.stroke();

  ctx.strokeStyle = "#e8dfc4";
  ctx.lineWidth = Math.max(0.75, scale * 0.7);
  ctx.beginPath();
  ctx.moveTo(tipX, topTipY + scale * 2);
  ctx.lineTo(stringX, 0);
  ctx.lineTo(tipX, bottomTipY - scale * 2);
  ctx.stroke();

  if (drawPhase > 0.34) {
    const nockedLength = bowHeight * 0.32;
    ctx.save();
    ctx.translate(stringX + nockedLength * 0.36, 0);
    drawArrowShape(ctx, {
      length: nockedLength,
      shaftWidth: scale * 1.45,
      headSize: scale * 3.8,
      featherSize: scale * 3.4,
      outline: true,
      alpha: 0.9,
    });
    ctx.restore();
  }

  ctx.restore();
}

function drawArrowShape(ctx, options) {
  const {
    length = 36,
    shaftWidth = 2,
    headSize = 5,
    featherSize = 4,
    outline = false,
    alpha = 1,
  } = options;

  const halfLen = length * 0.5;
  const headBaseX = halfLen - headSize;
  const featherBaseX = -halfLen + featherSize * 1.55;
  const shaftStartX = featherBaseX + featherSize * 0.55;
  const collarWidth = Math.max(2, shaftWidth * 1.25);
  const shaftHeight = Math.max(1, shaftWidth);

  ctx.save();
  ctx.globalAlpha = alpha;

  if (outline) {
    fillPixelRect(ctx, shaftStartX - 1, -shaftHeight * 0.5 - 1, headBaseX - shaftStartX + 2, shaftHeight + 2, "rgba(8, 10, 14, 0.9)");
    drawPixelArrowHead(ctx, headBaseX, halfLen, headSize, true);
    drawFeathers(ctx, -halfLen, featherSize, shaftWidth, true);
  }

  fillPixelRect(ctx, shaftStartX, -shaftHeight * 0.5, headBaseX - shaftStartX + 1, shaftHeight, "#4a230d");
  fillPixelRect(ctx, shaftStartX + 1, -shaftHeight * 0.5, headBaseX - shaftStartX - 1, Math.max(1, shaftHeight * 0.45), "#9b5520");

  ctx.fillStyle = "#2c2b2b";
  ctx.fillRect(headBaseX - collarWidth * 0.55, -shaftWidth * 1.05, collarWidth, shaftWidth * 2.1);
  ctx.fillStyle = "#c9b77d";
  ctx.fillRect(featherBaseX - collarWidth * 0.65, -shaftWidth * 1.05, collarWidth, shaftWidth * 2.1);
  ctx.fillStyle = "#fff0b8";
  ctx.fillRect(featherBaseX - collarWidth * 0.35, -shaftWidth * 0.9, Math.max(1, collarWidth * 0.25), shaftWidth * 1.8);

  drawPixelArrowHead(ctx, headBaseX, halfLen, headSize, false);
  drawFeathers(ctx, -halfLen, featherSize, shaftWidth, false);

  ctx.restore();
}

function drawPixelArrowHead(ctx, baseX, tipX, size, outline) {
  const color = outline ? "rgba(8, 10, 14, 0.9)" : "#dfe6ef";
  const highlight = outline ? null : "#ffffff";
  const pad = outline ? 1 : 0;

  fillPixelRect(ctx, baseX - pad, -size * 0.45 - pad, size * 0.38 + pad * 2, size * 0.9 + pad * 2, color);
  fillPixelRect(ctx, baseX + size * 0.28 - pad, -size * 0.32 - pad, size * 0.34 + pad * 2, size * 0.64 + pad * 2, color);
  fillPixelRect(ctx, tipX - size * 0.26 - pad, -size * 0.18 - pad, size * 0.28 + pad * 2, size * 0.36 + pad * 2, color);

  if (highlight) {
    fillPixelRect(ctx, baseX + size * 0.18, -size * 0.26, size * 0.28, Math.max(1, size * 0.2), highlight);
  }
}

function drawPixelFeather(ctx, x, y, width, height, direction, outline) {
  const color = outline ? "rgba(8, 10, 14, 0.85)" : "#f4f6fa";
  const offset = outline ? 1 : 0;
  const topY = direction < 0 ? y - height - offset : y + offset;

  fillPixelRect(ctx, x - offset, topY, width * 0.72 + offset * 2, height * 0.35 + offset, color);
  fillPixelRect(ctx, x + width * 0.28 - offset, topY + direction * height * 0.24, width * 0.62 + offset * 2, height * 0.32 + offset, color);
}

function drawFeathers(ctx, tailX, featherSize, shaftWidth, outline) {
  const featherWidth = featherSize * 0.9;
  const featherHeight = featherSize * 0.58;
  const baseY = Math.max(1, shaftWidth * 0.55);

  for (let index = 0; index < 3; index += 1) {
    const x = tailX + index * featherWidth * 0.42;
    drawPixelFeather(ctx, x, -baseY, featherWidth, featherHeight, -1, outline);
    drawPixelFeather(ctx, x, baseY, featherWidth, featherHeight, 1, outline);
  }
}

/** Dedicated arrow renderer — no orb sprites or purple tints. */
export function drawArrowProjectile(ctx, camera, projectile, alpha = 1) {
  const screen = camera.worldToScreen(projectile.position);
  const angle = Math.atan2(projectile.velocity.y, projectile.velocity.x);
  const length = Math.max(29, (projectile.renderRadius ?? 12) * 3.7);

  ctx.save();
  ctx.translate(screen.x, screen.y);
  ctx.rotate(angle);

  ctx.globalAlpha = alpha * 0.28;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-length * 0.8, -2);
  ctx.lineTo(-length * 0.5, -1);
  ctx.moveTo(-length * 0.82, 2);
  ctx.lineTo(-length * 0.54, 1);
  ctx.stroke();

  drawArrowShape(ctx, {
    length,
    shaftWidth: 2,
    headSize: 5,
    featherSize: 4,
    outline: true,
    alpha,
  });
  ctx.restore();
}

export function drawAimArrowTip(ctx, x, y, aimDirection) {
  const angle = Math.atan2(aimDirection.y, aimDirection.x);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  drawArrowShape(ctx, {
    length: 10,
    shaftWidth: 1,
    headSize: 3,
    featherSize: 2,
    outline: true,
    alpha: 0.42,
  });
  ctx.restore();
}

export function triggerBowDraw(player, direction) {
  if (!isArcherCharacter(player)) {
    return;
  }

  player.bowDrawTime = player.bowDrawDuration ?? 0.13;
  player.bowAimDirection = normalizeVector(direction);
}
