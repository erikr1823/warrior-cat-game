/** Shared dark-fantasy UI palette, fonts, and canvas draw helpers. */

import { FontFamily, gameFont } from "./Typography.js";

export { FontFamily, gameFont };

export const UITheme = {
  fonts: {
    title: gameFont(64, 900, "display"),
    titleMedium: gameFont(54, 900, "display"),
    titleSmall: gameFont(42, 900, "display"),
    heading: gameFont(28, 700, "display"),
    subheading: gameFont(22, 700, "display"),
    button: gameFont(28, 800, "display"),
    buttonLarge: gameFont(42, 900, "display"),
    body: gameFont(20, 600, "body"),
    bodySmall: gameFont(16, 500, "body"),
    label: gameFont(14, 700, "body"),
    hud: gameFont(17, 600, "body"),
    hudSmall: gameFont(14, 600, "body"),
    debug: gameFont(13, 500, "body"),
  },
  colors: {
    textPrimary: "#fff4dc",
    textSecondary: "#d9e8e2",
    textMuted: "#9eb0aa",
    textDim: "#7a8a86",
    accent: "#ffe09a",
    accentBright: "#fff6d4",
    border: "#ffd27e",
    borderSoft: "rgba(255, 222, 161, 0.32)",
    panelBg: "rgba(12, 14, 20, 0.92)",
    panelBgLight: "rgba(15, 18, 24, 0.88)",
    panelBgHud: "rgba(8, 10, 14, 0.78)",
    overlay: "rgba(5, 6, 9, 0.72)",
    shadow: "rgba(8, 9, 12, 0.85)",
    warning: "#e45a4f",
    success: "#5ed66f",
    xp: "#43a9ff",
    hpLow: "#e45a4f",
    hpMid: "#5ed66f",
    hpTrack: "#46262c",
    buttonPrimary: "#b94f42",
    buttonPrimaryHover: "#ffe09a",
    buttonSecondary: "#4a7058",
    buttonInner: "#2a1e28",
    buttonShadow: "#0b0e14",
    rarityCommon: "#9eb0aa",
    rarityRare: "#7ec8ff",
    rarityEpic: "#c89bff",
    rarityLegendary: "#ffe09a",
    rarityEvolved: "#ffb347",
    debug: "#a0ffa0",
  },
  spacing: {
    panelPad: 14,
    lineHeight: 22,
    lineHeightSmall: 18,
  },
};

export function font(size, weight = 600, family = "sans") {
  return gameFont(size, weight, family === "serif" ? "display" : "body");
}

export function drawTextShadow(ctx, text, x, y, options = {}) {
  const {
    fillStyle = UITheme.colors.textPrimary,
    shadowColor = UITheme.colors.shadow,
    shadowX = 2,
    shadowY = 2,
    align = ctx.textAlign ?? "left",
    baseline = ctx.textBaseline ?? "top",
  } = options;

  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillStyle = shadowColor;
  ctx.fillText(text, x + shadowX, y + shadowY);
  ctx.fillStyle = fillStyle;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawTextOutline(ctx, text, x, y, options = {}) {
  const {
    fillStyle = UITheme.colors.accent,
    strokeStyle = UITheme.colors.shadow,
    lineWidth = 3,
    align = ctx.textAlign ?? "left",
    baseline = ctx.textBaseline ?? "top",
  } = options;

  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = strokeStyle;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fillStyle;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawWrappedText(ctx, text, x, y, maxWidth, lineHeightPx, maxLines = 99) {
  const words = String(text ?? "").split(" ");
  let line = "";
  let drawY = y;
  let linesDrawn = 0;

  for (const word of words) {
    const testLine = line.length > 0 ? `${line} ${word}` : word;
    const width = ctx.measureText(testLine).width;

    if (width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, drawY);
      line = word;
      drawY += lineHeightPx;
      linesDrawn += 1;

      if (linesDrawn >= maxLines) {
        return drawY;
      }
    } else {
      line = testLine;
    }
  }

  if (line.length > 0 && linesDrawn < maxLines) {
    ctx.fillText(line, x, drawY);
    drawY += lineHeightPx;
  }

  return drawY;
}

export function drawPanel(ctx, x, y, width, height, options = {}) {
  const {
    fillStyle = UITheme.colors.panelBg,
    borderColor = UITheme.colors.borderSoft,
    borderWidth = 2,
    radius = 10,
    cornerAccent = true,
    innerGlow = false,
    shadowBlur = 0,
  } = options;

  ctx.save();

  if (shadowBlur > 0) {
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = shadowBlur;
  }

  if (typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = fillStyle;
    ctx.fill();

    if (borderWidth > 0) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = borderWidth;
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = fillStyle;
    ctx.fillRect(x, y, width, height);

    if (borderWidth > 0) {
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = borderWidth;
      ctx.strokeRect(x + borderWidth / 2, y + borderWidth / 2, width - borderWidth, height - borderWidth);
    }
  }

  if (innerGlow) {
    const gradient = ctx.createLinearGradient(x, y, x, y + height);
    gradient.addColorStop(0, "rgba(255, 255, 255, 0.06)");
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = gradient;

    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x + 1, y + 1, width - 2, height * 0.45, radius);
      ctx.fill();
    }
  }

  if (cornerAccent) {
    ctx.strokeStyle = "rgba(255, 222, 161, 0.22)";
    ctx.lineWidth = 1;
    const corner = 10;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + corner);
    ctx.lineTo(x + 4, y + 4);
    ctx.lineTo(x + corner, y + 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + width - corner, y + 4);
    ctx.lineTo(x + width - 4, y + 4);
    ctx.lineTo(x + width - 4, y + corner);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawProgressBar(ctx, x, y, width, height, percent, options = {}) {
  const {
    trackColor = UITheme.colors.hpTrack,
    fillColor = UITheme.colors.hpMid,
    borderColor = "rgba(255, 255, 255, 0.12)",
    label = "",
    labelColor = UITheme.colors.textPrimary,
    fontStyle = UITheme.fonts.label,
  } = options;
  const clamped = Math.max(0, Math.min(1, percent));

  ctx.save();

  if (typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, height / 2);
    ctx.fillStyle = trackColor;
    ctx.fill();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1;
    ctx.stroke();

    if (clamped > 0) {
      ctx.beginPath();
      ctx.roundRect(x, y, Math.max(height, width * clamped), height, height / 2);
      ctx.fillStyle = fillColor;
      ctx.fill();
    }
  } else {
    ctx.fillStyle = trackColor;
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = fillColor;
    ctx.fillRect(x, y, Math.max(1, width * clamped), height);
  }

  if (label) {
    ctx.font = fontStyle;
    ctx.fillStyle = labelColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + width / 2, y + height / 2 + 1);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
  }

  ctx.restore();
}

export function drawButton(ctx, button, options = {}) {
  const {
    hovered = false,
    disabled = false,
    accent = false,
    outline = false,
    danger = false,
    fontStyle = UITheme.fonts.button,
    label = button.label ?? "",
  } = options;

  const fillStyle = disabled
    ? UITheme.colors.buttonInner
    : danger
      ? UITheme.colors.buttonPrimary
      : accent
        ? UITheme.colors.buttonPrimaryHover
        : outline
          ? "rgba(12, 18, 26, 0.92)"
          : hovered
            ? UITheme.colors.buttonSecondary
            : UITheme.colors.buttonInner;

  drawPanel(ctx, button.x, button.y, button.width, button.height, {
    fillStyle,
    borderColor: accent ? UITheme.colors.accent : hovered ? UITheme.colors.border : UITheme.colors.borderSoft,
    borderWidth: accent ? 2 : 1.5,
    radius: 8,
    cornerAccent: false,
  });

  ctx.font = fontStyle;
  ctx.fillStyle = disabled ? UITheme.colors.textMuted : UITheme.colors.textPrimary;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, button.x + button.width / 2, button.y + button.height / 2 + 1);
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
}

export function getRarityColor(rarity) {
  switch (rarity) {
    case "legendary":
      return UITheme.colors.rarityLegendary;
    case "epic":
      return UITheme.colors.rarityEpic;
    case "rare":
      return UITheme.colors.rarityRare;
    case "evolved":
      return UITheme.colors.rarityEvolved;
    default:
      return UITheme.colors.rarityCommon;
  }
}
