/**
 * Warrior's Den hub — dark fantasy camp UI helpers.
 * Adjust colors/fonts in DenTheme below.
 */
import { CLAN_RANKS } from "../config/ClanRankDefinitions.js";
import { CAMP_BUILDINGS } from "../config/CampBuildingDefinitions.js";
import { GameIdentity } from "../config/GameIdentity.js";
import { drawTextShadow } from "../config/UITheme.js";
import { FontFamily, gameFont } from "../config/Typography.js";

/** @deprecated Use FontFamily from Typography.js */
export const HubFontFamily = FontFamily;

export function hubFont(size, weight, family = "body") {
  return gameFont(size, weight, family);
}

export const DenTheme = {
  colors: {
    bgTop: "#030508",
    bgMid: "#060c14",
    bgBottom: "#080604",
    scrim: "rgba(0, 2, 6, 0.72)",
    panelFill: "rgba(5, 9, 15, 0.98)",
    panelInner: "rgba(9, 14, 22, 0.96)",
    panelBorder: "rgba(201, 160, 77, 0.72)",
    panelBorderBright: "rgba(240, 208, 144, 0.95)",
    gold: "#c9a04d",
    goldBright: "#f0d890",
    goldDim: "rgba(201, 160, 77, 0.45)",
    orange: "#ff9a3c",
    orangeGlow: "rgba(255, 154, 60, 0.62)",
    orangeActive: "rgba(255, 154, 60, 0.22)",
    parchment: "rgba(14, 18, 26, 0.97)",
    textPrimary: "#fff8ec",
    textSecondary: "#dce6e0",
    textMuted: "#a8b8c0",
    titleGold: "#f0d890",
    shadow: "rgba(0, 0, 0, 0.82)",
    owned: "#72ee96",
    ownedBg: "rgba(94, 214, 111, 0.16)",
    locked: "#88949c",
    lockedBg: "rgba(16, 20, 26, 0.94)",
    available: "#ff9a3c",
    availableGlow: "rgba(255, 154, 60, 0.2)",
    tabActive: "rgba(255, 154, 60, 0.28)",
    tabHover: "rgba(255, 255, 255, 0.09)",
    tabIdle: "rgba(255, 255, 255, 0.04)",
    buttonFill: "rgba(12, 18, 26, 0.92)",
    buttonFillHover: "rgba(22, 32, 44, 0.96)",
    buttonDisabled: "#222830",
    divider: "rgba(201, 160, 77, 0.42)",
    shardAccent: "#b89cff",
    boneAccent: "#e8dcc8",
  },
  fonts: {
    title: hubFont(44, 700, "display"),
    subtitle: hubFont(17, 500, "body"),
    section: hubFont(18, 700, "display"),
    tab: hubFont(18, 600, "body"),
    cardTitle: hubFont(15, 600, "body"),
    cardBody: hubFont(14, 400, "body"),
    cardBodyStrong: hubFont(14, 600, "body"),
    badge: hubFont(11, 700, "body"),
    button: hubFont(12, 700, "display"),
    resource: hubFont(14, 600, "body"),
    timeline: hubFont(13, 500, "body"),
    hint: hubFont(13, 500, "body"),
  },
  sizes: {
    cardHeight: 124,
    cardPad: 14,
    cardGap: 20,
    cardBtnW: 90,
    cardBtnH: 28,
    badgeH: 19,
    tabHeight: 40,
    resourcePillH: 36,
    cornerRadius: 12,
    cardRadius: 10,
    iconSize: 22,
    clanIconSize: 30,
    emblemW: 50,
    emblemH: 66,
  },
};

export function getDenTabRowCount(buildingCount = CAMP_BUILDINGS.length) {
  return buildingCount > 6 ? 2 : 1;
}

export function computeDenLayout(width, height, buildingCount = CAMP_BUILDINGS.length) {
  const margin = Math.round(Math.max(28, Math.min(48, width * 0.025)));
  const audioReserve = 72;
  const navBtnW = 142;
  const navBtnH = 34;
  const headerCenterX = width / 2;
  const titleY = margin;
  const subtitleY = titleY + 44;
  const resourceY = subtitleY + 22;
  const tabY = resourceY + 48;
  const tabHeight = DenTheme.sizes.tabHeight;
  const tabRowCount = getDenTabRowCount(buildingCount);
  const tabRowGap = 6;
  const contentY = tabY + tabHeight * tabRowCount + tabRowGap * Math.max(0, tabRowCount - 1) + 14;
  const contentBottom = height - audioReserve;

  return {
    width,
    height,
    margin,
    headerCenterX,
    titleY,
    subtitleY,
    resourceY,
    tabY,
    tabHeight,
    tabRowCount,
    tabRowGap,
    contentRect: {
      x: margin,
      y: contentY,
      width: width - margin * 2,
      height: Math.max(240, contentBottom - contentY),
    },
    contentPad: 20,
    cardHeight: DenTheme.sizes.cardHeight,
    cardGap: DenTheme.sizes.cardGap,
    gridColumns: width >= 960 ? 2 : 1,
    backButton: { x: margin, y: margin, width: navBtnW, height: navBtnH },
    mainMenuButton: { x: width - margin - navBtnW, y: margin, width: navBtnW, height: navBtnH },
  };
}

export function computeLeaderLayout(x, y, width, height) {
  const pad = 14;
  const leftW = Math.round(Math.max(168, Math.min(210, width * 0.15)));
  const rightW = Math.round(Math.max(148, Math.min(188, width * 0.13)));
  const gap = 12;
  const innerH = height - pad * 2;
  const detailH = Math.min(200, Math.round(innerH * 0.34));
  const resourceH = 96;
  const rewardsH = innerH - detailH - gap - resourceH - gap;

  const leftCol = { x: x + pad, y: y + pad, width: leftW, height: innerH };
  const centerX = leftCol.x + leftW + gap;
  const centerW = width - pad * 2 - leftW - rightW - gap * 2;
  const rightCol = {
    x: centerX + centerW + gap,
    y: y + pad,
    width: rightW,
    height: detailH + gap + Math.min(280, innerH - detailH - gap),
  };
  const detailRect = { x: centerX, y: y + pad, width: centerW, height: detailH };
  const rewardsRect = {
    x: centerX,
    y: detailRect.y + detailH + gap,
    width: centerW + rightW + gap - resourceH - 20,
    height: Math.max(120, rewardsH),
  };
  const resourcesRect = {
    x: x + width - pad - 200,
    y: y + height - pad - resourceH,
    width: 200,
    height: resourceH,
  };

  return { pad, leftCol, detailRect, rightCol, rewardsRect, resourcesRect, detailH };
}

function starFade(index) {
  const value = Math.sin(index * 127.1) * 43758.5453;
  return value - Math.floor(value);
}

function drawCampTree(ctx, x, groundY, height, lean = 0) {
  ctx.fillStyle = "#07110c";
  ctx.beginPath();
  ctx.moveTo(x + lean, groundY - height);
  ctx.lineTo(x - height * 0.28, groundY);
  ctx.lineTo(x + height * 0.28, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 4, groundY - height * 0.16, 8, height * 0.16);
}

export function drawDenBackground(ctx, width, height) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "#070b18");
  gradient.addColorStop(0.42, "#10182a");
  gradient.addColorStop(0.78, "#1a140e");
  gradient.addColorStop(1, "#120c08");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const moonX = width * 0.78;
  const moonY = height * 0.16;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 180);
  moonGlow.addColorStop(0, "rgba(220, 228, 255, 0.28)");
  moonGlow.addColorStop(1, "rgba(220, 228, 255, 0)");
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f4f1e4";
  ctx.beginPath();
  ctx.arc(moonX, moonY, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f6f3ea";
  for (let index = 0; index < 48; index += 1) {
    const fade = starFade(index + 3);
    ctx.globalAlpha = 0.25 + fade * 0.55;
    ctx.fillRect((fade * width * 0.92) % width, (starFade(index * 9) * height * 0.42), fade > 0.8 ? 2 : 1, fade > 0.8 ? 2 : 1);
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = "#0c1218";
  ctx.beginPath();
  ctx.moveTo(0, height * 0.72);
  ctx.quadraticCurveTo(width * 0.28, height * 0.6, width * 0.55, height * 0.7);
  ctx.quadraticCurveTo(width * 0.78, height * 0.78, width, height * 0.64);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  drawCampTree(ctx, width * 0.08, height * 0.78, 150, -8);
  drawCampTree(ctx, width * 0.16, height * 0.8, 110, 6);
  drawCampTree(ctx, width * 0.9, height * 0.76, 170, 10);
  drawCampTree(ctx, width * 0.82, height * 0.8, 120, -4);

  const flicker = 0.85 + Math.sin(performance.now() / 180) * 0.15;
  const fireX = width / 2;
  const fireY = height * 0.9;
  const fireGlow = ctx.createRadialGradient(fireX, fireY, 10, fireX, fireY, 280);
  fireGlow.addColorStop(0, `rgba(255, 150, 50, ${0.45 * flicker})`);
  fireGlow.addColorStop(0.45, `rgba(255, 90, 20, ${0.16 * flicker})`);
  fireGlow.addColorStop(1, "rgba(255, 90, 20, 0)");
  ctx.fillStyle = fireGlow;
  ctx.beginPath();
  ctx.arc(fireX, fireY, 280, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#2a160c";
  ctx.fillRect(fireX - 28, fireY + 8, 56, 8);
  ctx.fillStyle = "#ffb15a";
  ctx.beginPath();
  ctx.moveTo(fireX, fireY - 26 * flicker);
  ctx.lineTo(fireX - 12, fireY + 8);
  ctx.lineTo(fireX + 12, fireY + 8);
  ctx.closePath();
  ctx.fill();

  const vignette = ctx.createRadialGradient(width / 2, height * 0.45, height * 0.2, width / 2, height * 0.45, height * 0.95);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

export function drawCampVista(ctx, x, y, width, height) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();

  const sky = ctx.createLinearGradient(x, y, x, y + height);
  sky.addColorStop(0, "#12182a");
  sky.addColorStop(0.55, "#243044");
  sky.addColorStop(1, "#3a2a18");
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, width, height);

  ctx.fillStyle = "#f4f1e4";
  ctx.beginPath();
  ctx.arc(x + width * 0.82, y + height * 0.28, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#0d141c";
  ctx.beginPath();
  ctx.moveTo(x, y + height * 0.72);
  ctx.lineTo(x + width * 0.18, y + height * 0.48);
  ctx.lineTo(x + width * 0.34, y + height * 0.7);
  ctx.lineTo(x + width * 0.7, y + height * 0.42);
  ctx.lineTo(x + width, y + height * 0.66);
  ctx.lineTo(x + width, y + height);
  ctx.lineTo(x, y + height);
  ctx.closePath();
  ctx.fill();

  const flicker = 0.8 + Math.sin(performance.now() / 160) * 0.2;
  const fireX = x + width * 0.5;
  const fireY = y + height * 0.78;
  const glow = ctx.createRadialGradient(fireX, fireY, 4, fireX, fireY, 70);
  glow.addColorStop(0, `rgba(255, 170, 70, ${0.7 * flicker})`);
  glow.addColorStop(1, "rgba(255, 120, 30, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(fireX, fireY, 70, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#2a160c";
  ctx.fillRect(fireX - 16, fireY + 4, 32, 5);
  ctx.fillStyle = "#ffb15a";
  ctx.beginPath();
  ctx.moveTo(fireX, fireY - 16 * flicker);
  ctx.lineTo(fireX - 7, fireY + 4);
  ctx.lineTo(fireX + 7, fireY + 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#1a120c";
  ctx.beginPath();
  ctx.ellipse(fireX - 42, fireY + 6, 10, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(fireX + 46, fireY + 8, 9, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(240, 208, 144, 0.7)";
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  ctx.restore();
}

export function drawContentScrim(ctx, width, height, contentRect) {
  const pad = 10;
  const left = contentRect.x - pad;
  const top = contentRect.y - pad;
  const right = contentRect.x + contentRect.width + pad;
  const bottom = contentRect.y + contentRect.height + pad;

  ctx.save();
  ctx.fillStyle = DenTheme.colors.scrim;
  ctx.fillRect(0, 0, width, Math.max(0, top));
  ctx.fillRect(0, top, Math.max(0, left), height - top);
  ctx.fillRect(right, top, Math.max(0, width - right), height - top);
  ctx.fillRect(0, bottom, width, Math.max(0, height - bottom));

  ctx.shadowColor = "rgba(0,0,0,0.85)";
  ctx.shadowBlur = 40;
  ctx.fillStyle = "rgba(0,0,0,0.01)";
  if (typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(contentRect.x, contentRect.y, contentRect.width, contentRect.height, DenTheme.sizes.cornerRadius);
    ctx.fill();
  }

  const glow = ctx.createRadialGradient(
    contentRect.x + contentRect.width / 2,
    contentRect.y + contentRect.height * 0.3,
    30,
    contentRect.x + contentRect.width / 2,
    contentRect.y + contentRect.height * 0.3,
    Math.max(contentRect.width, contentRect.height) * 0.65,
  );
  glow.addColorStop(0, "rgba(240, 148, 56, 0.07)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.shadowBlur = 0;
  ctx.fillStyle = glow;
  ctx.fillRect(contentRect.x - 40, contentRect.y - 20, contentRect.width + 80, contentRect.height + 40);
  ctx.restore();
}

function drawGoldCorners(ctx, x, y, width, height, radius = 10) {
  const corner = Math.min(18, radius + 5);
  ctx.save();
  ctx.strokeStyle = DenTheme.colors.goldBright;
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.9;

  const corners = [
    [x + 5, y + 5 + corner, x + 5, y + 5, x + 5 + corner, y + 5],
    [x + width - 5 - corner, y + 5, x + width - 5, y + 5, x + width - 5, y + 5 + corner],
    [x + 5, y + height - 5 - corner, x + 5, y + height - 5, x + 5 + corner, y + height - 5],
    [x + width - 5 - corner, y + height - 5, x + width - 5, y + height - 5, x + width - 5, y + height - 5 - corner],
  ];

  for (const [x1, y1, x2, y2, x3, y3] of corners) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.stroke();
  }

  const dots = [
    [x + 5, y + 5],
    [x + width - 5, y + 5],
    [x + 5, y + height - 5],
    [x + width - 5, y + height - 5],
  ];
  ctx.fillStyle = DenTheme.colors.gold;
  for (const [dx, dy] of dots) {
    ctx.beginPath();
    ctx.arc(dx, dy, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawOrnamentDivider(ctx, x, y, width) {
  const mid = x + width / 2;
  ctx.strokeStyle = DenTheme.colors.divider;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(mid - 10, y);
  ctx.moveTo(mid + 10, y);
  ctx.lineTo(x + width, y);
  ctx.stroke();

  ctx.fillStyle = DenTheme.colors.gold;
  ctx.beginPath();
  ctx.moveTo(mid, y - 4);
  ctx.lineTo(mid + 5, y);
  ctx.lineTo(mid, y + 4);
  ctx.lineTo(mid - 5, y);
  ctx.closePath();
  ctx.fill();
}

export function drawPanel(ctx, rect, options = {}) {
  const { x, y, width, height } = rect;
  const {
    fillStyle = DenTheme.colors.panelFill,
    borderColor = DenTheme.colors.panelBorder,
    borderWidth = 1.5,
    radius = DenTheme.sizes.cornerRadius,
    innerGlow = false,
    goldCorners = false,
    shadowBlur = 18,
    lift = 0,
    doubleBorder = false,
  } = options;

  const drawY = y + lift;

  ctx.save();
  ctx.shadowColor = DenTheme.colors.shadow;
  ctx.shadowBlur = shadowBlur;
  ctx.shadowOffsetY = 6;

  ctx.fillStyle = fillStyle;
  if (radius > 0 && typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(x, drawY, width, height, radius);
    ctx.fill();
  } else {
    ctx.fillRect(x, drawY, width, height);
  }

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  if (borderWidth > 0) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = borderWidth;
    if (radius > 0 && typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x + 0.5, drawY + 0.5, width - 1, height - 1, radius);
      ctx.stroke();
    } else {
      ctx.strokeRect(x + 0.5, drawY + 0.5, width - 1, height - 1);
    }
  }

  if (innerGlow) {
    const glow = ctx.createLinearGradient(x, drawY, x, drawY + 14);
    glow.addColorStop(0, "rgba(255, 224, 154, 0.14)");
    glow.addColorStop(1, "rgba(255, 224, 154, 0)");
    ctx.fillStyle = glow;
    if (radius > 0 && typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x + 1, drawY + 1, width - 2, 14, [radius, radius, 0, 0]);
      ctx.fill();
    }
  }

  if (doubleBorder && radius > 0 && typeof ctx.roundRect === "function") {
    ctx.strokeStyle = "rgba(201, 160, 77, 0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x + 3, drawY + 3, width - 6, height - 6, Math.max(2, radius - 2));
    ctx.stroke();
  }

  if (goldCorners) {
    drawGoldCorners(ctx, x, drawY, width, height, radius);
  }

  ctx.restore();
}

export function measureWrapHeight(ctx, text, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text ?? "").split(" ");
  let line = "";
  let lines = 1;

  for (const word of words) {
    const testLine = line.length > 0 ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      lines += 1;
      line = word;
      if (lines >= maxLines) {
        break;
      }
    } else {
      line = testLine;
    }
  }

  return Math.max(1, lines) * lineHeight;
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text ?? "").split(" ");
  let line = "";
  let drawY = y;
  let linesDrawn = 0;

  for (const word of words) {
    const testLine = line.length > 0 ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, drawY);
      line = word;
      drawY += lineHeight;
      linesDrawn += 1;
      if (linesDrawn >= maxLines - 1) {
        ctx.fillText(`${line}…`, x, drawY);
        return drawY + lineHeight;
      }
    } else {
      line = testLine;
    }
  }

  if (line.length > 0 && linesDrawn < maxLines) {
    ctx.fillText(line, x, drawY);
    drawY += lineHeight;
  }

  return drawY;
}

export function drawBadge(ctx, x, y, label, variant = "neutral") {
  const colors = {
    owned: { fill: DenTheme.colors.ownedBg, text: DenTheme.colors.owned, border: "rgba(110, 232, 138, 0.55)" },
    locked: { fill: DenTheme.colors.lockedBg, text: DenTheme.colors.locked, border: "rgba(90, 98, 104, 0.55)" },
    available: { fill: DenTheme.colors.availableGlow, text: DenTheme.colors.available, border: "rgba(240, 148, 56, 0.65)" },
    neutral: { fill: "rgba(255,255,255,0.07)", text: DenTheme.colors.textMuted, border: DenTheme.colors.divider },
  };
  const style = colors[variant] ?? colors.neutral;
  const display = String(label).toUpperCase();
  ctx.font = DenTheme.fonts.badge;
  const padX = 9;
  const w = Math.min(96, ctx.measureText(display).width + padX * 2);
  const h = DenTheme.sizes.badgeH;

  drawPanel(ctx, { x, y, width: w, height: h }, {
    fillStyle: style.fill,
    borderColor: style.border,
    borderWidth: 1,
    radius: 4,
    shadowBlur: 6,
  });

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = style.text;
  ctx.fillText(display, x + w / 2, y + h / 2 + 0.5);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  return { x, y, width: w, height: h };
}

export function drawProgressBar(ctx, x, y, width, height, percent, options = {}) {
  const {
    trackColor = "rgba(255,255,255,0.08)",
    fillColor = DenTheme.colors.orange,
    borderColor = DenTheme.colors.panelBorder,
    label = "",
    labelRight = "",
  } = options;
  const clamped = Math.max(0, Math.min(1, percent));

  drawPanel(ctx, { x, y, width, height }, {
    fillStyle: trackColor,
    borderColor,
    borderWidth: 1,
    radius: Math.max(3, height / 2),
  });

  if (clamped > 0) {
    const fillW = Math.max(height, (width - 4) * clamped);
    if (fillColor === DenTheme.colors.orange) {
      const barGrad = ctx.createLinearGradient(x, y, x + fillW, y);
      barGrad.addColorStop(0, DenTheme.colors.orange);
      barGrad.addColorStop(1, "#ffc06a");
      ctx.fillStyle = barGrad;
    } else {
      ctx.fillStyle = fillColor;
    }
    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, fillW, height - 4, Math.max(2, (height - 4) / 2));
      ctx.fill();
    } else {
      ctx.fillRect(x + 2, y + 2, fillW, height - 4);
    }

    ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
    ctx.fillRect(x + 2, y + 2, fillW, Math.max(2, (height - 4) * 0.42));
  }

  if (label || labelRight) {
    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = DenTheme.colors.textPrimary;
    if (label) {
      ctx.fillText(label, x + 10, y + Math.max(0, (height - 13) / 2));
    }
    if (labelRight) {
      ctx.textAlign = "right";
      ctx.fillStyle = DenTheme.colors.goldBright;
      ctx.fillText(labelRight, x + width - 10, y + Math.max(0, (height - 13) / 2));
      ctx.textAlign = "left";
    }
  }
}

export function drawResourcePill(ctx, x, y, icon, label, value, options = {}) {
  const { accent = DenTheme.colors.goldBright } = options;
  const pillH = DenTheme.sizes.resourcePillH;
  ctx.font = DenTheme.fonts.resource;
  const w = Math.max(168, ctx.measureText(label).width + ctx.measureText(String(value)).width + 72);

  drawPanel(ctx, { x, y, width: w, height: pillH }, {
    fillStyle: "rgba(6, 10, 16, 0.95)",
    borderColor: DenTheme.colors.panelBorder,
    borderWidth: 1.5,
    radius: pillH / 2,
    shadowBlur: 12,
    innerGlow: true,
    doubleBorder: true,
  });

  const iconR = 13;
  const iconCx = x + 18 + iconR;
  const iconCy = y + pillH / 2;
  ctx.beginPath();
  ctx.arc(iconCx, iconCy, iconR, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = hubFont(15, 400, "body");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = accent;
  ctx.fillText(icon, iconCx, iconCy + 1);

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = DenTheme.fonts.resource;
  ctx.fillStyle = DenTheme.colors.textSecondary;
  ctx.fillText(label, x + 40, y + 10);
  ctx.textAlign = "right";
  ctx.fillStyle = DenTheme.colors.textPrimary;
  ctx.font = hubFont(15, 700, "body");
  ctx.fillText(String(value), x + w - 14, y + 9);
  ctx.textAlign = "left";
  ctx.font = DenTheme.fonts.resource;
  return { x, y, width: w, height: pillH };
}

export function drawResourceBar(ctx, centerX, y, currencies) {
  const pills = [
    { icon: "🪙", label: GameIdentity.memoryCoinLabel, value: currencies.coins, accent: DenTheme.colors.goldBright },
    { icon: "✦", label: "Spirit Shards", value: currencies.spiritShards, accent: DenTheme.colors.shardAccent },
    { icon: "🦴", label: "Ancient Bones", value: currencies.ancientBones, accent: DenTheme.colors.boneAccent },
  ];

  const gap = 18;
  let totalW = 0;
  ctx.font = DenTheme.fonts.resource;
  const widths = pills.map((pill) => {
    const w = Math.max(168, ctx.measureText(pill.label).width + ctx.measureText(String(pill.value)).width + 72);
    totalW += w;
    return w;
  });
  totalW += gap * (pills.length - 1);

  let x = centerX - totalW / 2;
  const rects = [];
  for (let i = 0; i < pills.length; i += 1) {
    rects.push(drawResourcePill(ctx, x, y, pills[i].icon, pills[i].label, pills[i].value, { accent: pills[i].accent }));
    x += widths[i] + gap;
  }
  return rects;
}

export function drawButton(ctx, button, options = {}) {
  const { hovered = false, disabled = false, accent = false, outline = false, label = button.label ?? "" } = options;
  const { x, y, width, height } = button;
  const lift = hovered && !disabled ? -1 : 0;
  const drawY = y + lift;

  let fill = disabled ? DenTheme.colors.buttonDisabled : accent ? DenTheme.colors.orange : DenTheme.colors.buttonFill;
  let border = disabled ? "rgba(80,88,92,0.4)" : accent ? DenTheme.colors.goldBright : DenTheme.colors.panelBorder;

  if (outline && !accent) {
    fill = hovered ? DenTheme.colors.buttonFillHover : DenTheme.colors.buttonFill;
    border = hovered ? DenTheme.colors.goldBright : DenTheme.colors.panelBorder;
  }

  if (hovered && !disabled && accent) {
    fill = "#ffb04a";
  }

  drawPanel(ctx, { x, y: drawY, width, height }, {
    fillStyle: fill,
    borderColor: border,
    borderWidth: outline || accent ? 1.5 : 1,
    radius: 6,
    shadowBlur: hovered && !disabled ? 14 : 8,
    goldCorners: outline,
  });

  if (hovered && !disabled) {
    ctx.fillStyle = "rgba(255, 232, 168, 0.18)";
    ctx.fillRect(x + 2, drawY + 2, width - 4, 2);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = accent && width >= 320 ? hubFont(21,700,"display") : DenTheme.fonts.button;
  ctx.fillStyle = disabled ? DenTheme.colors.locked : accent ? "#20121a" : outline ? DenTheme.colors.goldBright : DenTheme.colors.textPrimary;
  ctx.fillText(label, x + width / 2, drawY + height / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
}

export function drawTabs(ctx, buildings, activeId, input, layout) {
  const { tabY, tabHeight, width, margin, tabRowCount = 1, tabRowGap = 6 } = layout;
  const gap = 5;
  const perRow = Math.ceil(buildings.length / tabRowCount);
  const tabWidth = Math.floor((width - margin * 2 - gap * (perRow - 1)) / perRow);
  const gridWidth = tabWidth * perRow + gap * (perRow - 1);
  const startX = (width - gridWidth) / 2;
  const buttons = [];

  for (let index = 0; index < buildings.length; index += 1) {
    const building = buildings[index];
    const row = Math.floor(index / perRow);
    const col = index % perRow;
    const x = startX + col * (tabWidth + gap);
    const y = tabY + row * (tabHeight + tabRowGap);
    const active = building.id === activeId;
    const rect = { x, y, width: tabWidth, height: tabHeight };
    const hovered = input.isMouseOver(rect);
    const lift = active || hovered ? -1 : 0;
    const drawRect = { ...rect, y: y + lift };

    ctx.save();
    if (active) {
      ctx.shadowColor = DenTheme.colors.orangeGlow;
      ctx.shadowBlur = 22;
    } else if (hovered) {
      ctx.shadowColor = "rgba(201, 160, 77, 0.2)";
      ctx.shadowBlur = 10;
    }

    drawPanel(ctx, drawRect, {
      fillStyle: active ? DenTheme.colors.tabActive : hovered ? DenTheme.colors.tabHover : DenTheme.colors.tabIdle,
      borderColor: active ? DenTheme.colors.goldBright : hovered ? DenTheme.colors.gold : DenTheme.colors.divider,
      borderWidth: active ? 2 : 1,
      radius: 8,
      innerGlow: active,
      shadowBlur: active ? 18 : 10,
      goldCorners: active,
    });
    ctx.restore();

    if (active) {
      ctx.fillStyle = DenTheme.colors.orange;
      ctx.fillRect(x + 8, y + lift + tabHeight - 3, tabWidth - 16, 3);
    }

    ctx.font = DenTheme.fonts.tab;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const tabLabel = `${building.icon} ${building.shortName}`;
    const labelY = y + lift + tabHeight / 2;
    if (active) {
      drawTextShadow(ctx, tabLabel, x + tabWidth / 2, labelY, {
        fillStyle: DenTheme.colors.goldBright,
        align: "center",
        baseline: "middle",
        shadowColor: DenTheme.colors.orangeGlow,
        shadowX: 0,
        shadowY: 0,
      });
    } else {
      ctx.fillStyle = hovered ? DenTheme.colors.textPrimary : DenTheme.colors.textMuted;
      ctx.fillText(tabLabel, x + tabWidth / 2, labelY);
    }
    buttons.push({ ...rect, id: building.id });
  }

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  return buttons;
}

export function computeTabButtons(buildings, layout) {
  const { tabY, tabHeight, width, margin, tabRowCount = 1, tabRowGap = 6 } = layout;
  const gap = 5;
  const perRow = Math.ceil(buildings.length / tabRowCount);
  const tabWidth = Math.floor((width - margin * 2 - gap * (perRow - 1)) / perRow);
  const gridWidth = tabWidth * perRow + gap * (perRow - 1);
  const startX = (width - gridWidth) / 2;
  const buttons = [];

  for (let index = 0; index < buildings.length; index += 1) {
    const building = buildings[index];
    const row = Math.floor(index / perRow);
    const col = index % perRow;
    const x = startX + col * (tabWidth + gap);
    const y = tabY + row * (tabHeight + tabRowGap);
    buttons.push({ x, y, width: tabWidth, height: tabHeight, id: building.id });
  }

  return buttons;
}

export function drawCard(ctx, rect, options = {}) {
  const { x, y, width, height } = rect;
  const {
    title = "",
    body = "",
    icon = "",
    accentColor = DenTheme.colors.gold,
    state = "neutral",
    bodyMaxLines = 2,
    pad = DenTheme.sizes.cardPad,
    hovered = false,
  } = options;

  const stateStyles = {
    purchased: { fill: DenTheme.colors.ownedBg, border: "rgba(110, 232, 138, 0.55)", desaturate: false },
    locked: { fill: DenTheme.colors.lockedBg, border: "rgba(60, 68, 76, 0.6)", desaturate: true },
    available: { fill: DenTheme.colors.availableGlow, border: DenTheme.colors.orange, desaturate: false },
    neutral: { fill: DenTheme.colors.parchment, border: DenTheme.colors.panelBorder, desaturate: false },
  };
  const style = stateStyles[state] ?? stateStyles.neutral;
  const lift = hovered ? -1 : 0;
  const drawRect = { x, y: y + lift, width, height };
  const iconSlot = icon ? 36 : 0;

  ctx.save();
  if (state === "available" || hovered) {
    ctx.shadowColor = state === "available" ? DenTheme.colors.orangeGlow : "rgba(255,255,255,0.1)";
    ctx.shadowBlur = state === "available" ? 12 : 8;
  }

  drawPanel(ctx, drawRect, {
    fillStyle: hovered && !style.desaturate ? "rgba(20, 28, 36, 0.98)" : style.fill,
    borderColor: hovered ? DenTheme.colors.goldBright : style.border,
    borderWidth: state === "available" || state === "purchased" ? 1.5 : 1,
    radius: DenTheme.sizes.cardRadius,
    shadowBlur: hovered || state === "available" ? 16 : 12,
    goldCorners: state !== "locked",
    doubleBorder: state === "available" || state === "purchased",
  });
  ctx.restore();

  if (state === "locked") {
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = "#000";
    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(drawRect.x + 1, drawRect.y + 1, drawRect.width - 2, drawRect.height - 2, DenTheme.sizes.cardRadius);
      ctx.fill();
    } else {
      ctx.fillRect(drawRect.x + 1, drawRect.y + 1, drawRect.width - 2, drawRect.height - 2);
    }
    ctx.restore();
  }

  const textX = drawRect.x + pad + iconSlot;
  const textW = width - pad * 2 - iconSlot - 8;

  if (icon) {
    const iconBox = {
      x: drawRect.x + pad,
      y: drawRect.y + pad,
      width: 32,
      height: 32,
    };
    drawPanel(ctx, iconBox, {
      fillStyle: style.desaturate ? "rgba(30,34,38,0.9)" : "rgba(0,0,0,0.35)",
      borderColor: style.desaturate ? DenTheme.colors.locked : accentColor,
      borderWidth: 1.5,
      radius: 8,
      shadowBlur: 6,
    });
    ctx.font = hubFont(DenTheme.sizes.iconSize, 400, "body");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = style.desaturate ? DenTheme.colors.locked : accentColor;
    ctx.fillText(icon, iconBox.x + iconBox.width / 2, iconBox.y + iconBox.height / 2 + 1);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
  }

  ctx.font = DenTheme.fonts.cardTitle;
  ctx.fillStyle = style.desaturate ? DenTheme.colors.locked : DenTheme.colors.textPrimary;
  ctx.fillText(title.length > 28 ? `${title.slice(0, 27)}…` : title, textX, drawRect.y + pad);

  ctx.font = DenTheme.fonts.cardBody;
  ctx.fillStyle = style.desaturate ? DenTheme.colors.locked : DenTheme.colors.textSecondary;
  const bodyBottom = wrapText(ctx, body, textX, drawRect.y + pad + 22, textW, 17, bodyMaxLines);

  const reservedBottom = drawRect.y + height - pad - DenTheme.sizes.cardBtnH;
  return {
    textArea: { x: textX, y: drawRect.y + pad, width: textW, bottom: Math.min(bodyBottom, reservedBottom - 4) },
    actionArea: {
      x: drawRect.x + width - pad - DenTheme.sizes.cardBtnW,
      y: drawRect.y + height - pad - DenTheme.sizes.cardBtnH,
      width: DenTheme.sizes.cardBtnW,
      height: DenTheme.sizes.cardBtnH,
    },
    badgeArea: { x: drawRect.x + width - pad - 76, y: drawRect.y + pad },
    drawRect,
  };
}

export function drawDenTitle(ctx, centerX, titleY, subtitleY, title, subtitle) {
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = DenTheme.fonts.title;
  drawTextShadow(ctx, `🐾  ${title}`, centerX, titleY, {
    fillStyle: DenTheme.colors.titleGold,
    align: "center",
    shadowColor: "rgba(0,0,0,0.8)",
    shadowX: 2,
    shadowY: 2,
  });

  ctx.font = DenTheme.fonts.subtitle;
  ctx.fillStyle = DenTheme.colors.textSecondary;
  ctx.fillText(subtitle, centerX, subtitleY);
  ctx.textAlign = "left";
}

export function drawSectionHeader(ctx, x, y, title, subtitle = "") {
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = DenTheme.fonts.section;
  drawTextShadow(ctx, title.toUpperCase(), x, y, {
    fillStyle: DenTheme.colors.goldBright,
    shadowColor: "rgba(0,0,0,0.7)",
    shadowX: 1,
    shadowY: 1,
  });

  drawOrnamentDivider(ctx, x, y + 24, Math.min(280, title.length * 11 + 80));

  if (subtitle) {
    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = DenTheme.colors.textMuted;
    ctx.fillText(subtitle, x, y + 34);
    return y + 52;
  }
  return y + 36;
}

export function drawBuildingHeader(ctx, x, y, building) {
  const rowY = drawSectionHeader(ctx, x, y, `${building.icon} ${building.name}`, building.tagline);
  drawOrnamentDivider(ctx, x, rowY, 520);
  return rowY + 12;
}

export function drawRankTimeline(ctx, rect, currentRankId, clanColor) {
  const { x, y, width, height } = rect;
  drawPanel(ctx, rect, {
    fillStyle: DenTheme.colors.panelInner,
    borderColor: DenTheme.colors.divider,
    radius: 8,
    goldCorners: true,
    shadowBlur: 12,
  });

  drawSectionHeader(ctx, x + 10, y + 8, "Rank Path");

  const itemH = Math.min(26, (height - 52) / CLAN_RANKS.length);
  let rowY = y + 44;

  for (const rank of CLAN_RANKS) {
    const active = rank.id === currentRankId;
    const reached = CLAN_RANKS.findIndex((r) => r.id === currentRankId) >= CLAN_RANKS.findIndex((r) => r.id === rank.id);

    if (active) {
      ctx.save();
      ctx.shadowColor = DenTheme.colors.orangeGlow;
      ctx.shadowBlur = 10;
      drawPanel(ctx, { x: x + 6, y: rowY - 2, width: width - 12, height: itemH }, {
        fillStyle: DenTheme.colors.orangeActive,
        borderColor: clanColor,
        borderWidth: 1.5,
        radius: 5,
        shadowBlur: 8,
      });
      ctx.restore();
    }

    ctx.font = DenTheme.fonts.timeline;
    ctx.fillStyle = active ? DenTheme.colors.goldBright : reached ? DenTheme.colors.textSecondary : DenTheme.colors.locked;
    const marker = active ? "◆" : reached ? "●" : "○";
    ctx.fillText(`${marker} ${rank.name}`, x + 12, rowY + 6);
    rowY += itemH;
  }
}

export function computeCardGrid(rect, columns, cardHeight, gap, itemCount) {
  const cardWidth = Math.floor((rect.width - gap * (columns - 1)) / columns);
  const rows = Math.ceil(itemCount / columns);
  return { cardWidth, cardHeight, gap, columns, rows, totalHeight: rows * (cardHeight + gap) - gap };
}

export function getCardPosition(grid, rect, index) {
  const col = index % grid.columns;
  const row = Math.floor(index / grid.columns);
  return {
    x: rect.x + col * (grid.cardWidth + grid.gap),
    y: rect.y + row * (grid.cardHeight + grid.gap),
    width: grid.cardWidth,
    height: grid.cardHeight,
  };
}
