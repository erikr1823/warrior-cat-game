import { clamp } from "../core/MathUtils.js";
import { UITheme, drawPanel, drawTextOutline, drawTextShadow } from "./UITheme.js";

export function computeInRunHudLayout(width, height) {
  const scale = clamp(width / 1920, 0.78, 1.05);
  const margin = Math.round(18 * scale);
  const barWidth = Math.min(Math.round(520 * scale), Math.round(width * 0.38));
  const barHeight = Math.max(14, Math.round(16 * scale));
  const bottomPad = Math.round(18 * scale);

  return {
    scale,
    margin,
    topY: Math.round(14 * scale),
    leftWidth: Math.round(292 * scale),
    rightWidth: Math.round(248 * scale),
    rightX: width - margin - Math.round(248 * scale),
    eventY: Math.round(108 * scale),
    bottom: {
      pad: bottomPad,
      barWidth,
      barHeight,
      hpY: height - bottomPad - barHeight,
      xpY: height - bottomPad - barHeight * 2 - Math.round(10 * scale),
      levelY: height - bottomPad - barHeight * 2 - Math.round(30 * scale),
      cooldownY: height - bottomPad - barHeight * 3 - Math.round(44 * scale),
      centerX: width / 2,
    },
  };
}

export function filterHighlightLoadout(weapons = [], passives = [], evolutionHints = []) {
  const highlighted = [];

  for (const weapon of weapons) {
    if (weapon.isEvolved || weapon.level >= 4) {
      highlighted.push({ ...weapon, loadoutKind: "weapon" });
    }
  }

  for (const passive of passives) {
    if (passive.isEvolved || passive.level >= 3) {
      highlighted.push({ ...passive, loadoutKind: "passive" });
    }
  }

  if (highlighted.length < 4) {
    const filler = [
      ...weapons.map((entry) => ({ ...entry, loadoutKind: "weapon" })),
      ...passives.map((entry) => ({ ...entry, loadoutKind: "passive" })),
    ]
      .filter((entry) => !highlighted.some((item) => item.name === entry.name))
      .sort((a, b) => (b.level ?? 0) - (a.level ?? 0));

    for (const entry of filler) {
      highlighted.push(entry);

      if (highlighted.length >= 5) {
        break;
      }
    }
  }

  const hints = evolutionHints.filter((hint) => hint.eligible).slice(0, 2);

  return {
    items: highlighted.slice(0, 6),
    hints,
  };
}

export function filterActiveSynergies(rows = []) {
  return rows.filter((row) => row.totalRank > 0).slice(0, 3);
}

export function getEventBannerTheme(title = "", subtitle = "") {
  const text = `${title} ${subtitle}`.toLowerCase();

  if (text.includes("blood moon")) {
    return {
      accent: "#ff6a58",
      fill: "rgba(36, 8, 12, 0.9)",
      border: "rgba(255, 90, 72, 0.8)",
      icon: "☾",
    };
  }

  if (text.includes("treasure goblin") || text.includes("treasure")) {
    return {
      accent: "#ffe09a",
      fill: "rgba(28, 20, 6, 0.9)",
      border: "rgba(255, 200, 100, 0.75)",
      icon: "💰",
    };
  }

  if (text.includes("rescue") || text.includes("cat needs")) {
    return {
      accent: "#8ec8ff",
      fill: "rgba(8, 18, 32, 0.9)",
      border: "rgba(120, 190, 255, 0.75)",
      icon: "🐾",
    };
  }

  if (text.includes("boss") || text.includes("phase")) {
    return {
      accent: "#ff5a48",
      fill: "rgba(32, 8, 10, 0.92)",
      border: "rgba(255, 80, 64, 0.85)",
      icon: "☠",
    };
  }

  if (text.includes("magnet")) {
    return {
      accent: "#5eb8ff",
      fill: "rgba(6, 16, 32, 0.9)",
      border: "rgba(67, 169, 255, 0.8)",
      icon: "🧲",
    };
  }

  if (text.includes("merchant")) {
    return {
      accent: "#c9a04d",
      fill: "rgba(18, 14, 8, 0.9)",
      border: "rgba(201, 160, 77, 0.75)",
      icon: "🛒",
    };
  }

  if (text.includes("shrine")) {
    return {
      accent: "#c89bff",
      fill: "rgba(14, 8, 24, 0.9)",
      border: "rgba(200, 155, 255, 0.75)",
      icon: "✦",
    };
  }

  return {
    accent: UITheme.colors.accent,
    fill: "rgba(10, 12, 18, 0.9)",
    border: UITheme.colors.borderSoft,
    icon: "!",
  };
}

export function drawEventBanner(ctx, width, y, payload, options = {}) {
  if (!payload) {
    return;
  }

  const title = payload.title ?? payload.text ?? "";
  const subtitle = payload.subtitle ?? payload.worldName ?? "";
  const alpha = payload.alpha ?? 1;

  if (!title || alpha <= 0.02) {
    return;
  }

  const theme = getEventBannerTheme(title, subtitle);
  const panelWidth = Math.min(720, Math.round(width * 0.56));
  const panelHeight = subtitle ? 88 : 64;
  const x = width / 2 - panelWidth / 2;
  const centerX = width / 2;

  ctx.save();
  ctx.globalAlpha = alpha;

  drawPanel(ctx, x, y, panelWidth, panelHeight, {
    fillStyle: theme.fill,
    borderColor: theme.border,
    borderWidth: 2,
    radius: 10,
    cornerAccent: false,
    shadowBlur: options.large ? 12 : 8,
  });

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (theme.icon) {
    ctx.font = UITheme.fonts.hud;
    ctx.fillStyle = theme.accent;
    ctx.fillText(theme.icon, x + 28, y + panelHeight / 2 - (subtitle ? 6 : 0));
  }

  const titleX = theme.icon ? centerX + 12 : centerX;
  ctx.font = options.large ? UITheme.fonts.heading : UITheme.fonts.subheading;
  drawTextOutline(ctx, title, titleX, y + (subtitle ? 28 : panelHeight / 2), {
    fillStyle: theme.accent,
    strokeStyle: "rgba(0, 0, 0, 0.65)",
    lineWidth: 2,
    align: "center",
    baseline: "middle",
  });

  if (subtitle) {
    ctx.font = UITheme.fonts.body;
    drawTextShadow(ctx, subtitle, centerX, y + 58, {
      fillStyle: UITheme.colors.textSecondary,
      shadowColor: "rgba(0,0,0,0.5)",
      shadowX: 1,
      shadowY: 1,
      align: "center",
      baseline: "middle",
    });
  }

  ctx.restore();
}

export function drawDiscoveryBanner(ctx, width, height, payload) {
  if (!payload) {
    return;
  }

  const title = payload.title ?? "New Discovery";
  const subtitle = payload.subtitle ?? "";
  const detail = payload.detail ?? "";
  const alpha = payload.alpha ?? 1;
  const accent = payload.color ?? "#ffe09a";

  if (!subtitle || alpha <= 0.02) {
    return;
  }

  const panelWidth = Math.min(780, Math.round(width * 0.62));
  const panelHeight = detail ? 132 : 108;
  const x = width / 2 - panelWidth / 2;
  const y = Math.round(height * (payload.yFactor ?? 0.28));
  const centerX = width / 2;
  const pulse = 0.88 + Math.sin(performance.now() * 0.004) * 0.12;

  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.shadowColor = accent;
  ctx.shadowBlur = 18 * pulse;

  drawPanel(ctx, x, y, panelWidth, panelHeight, {
    fillStyle: "rgba(18, 12, 32, 0.92)",
    borderColor: accent,
    borderWidth: 2.5,
    radius: 12,
    cornerAccent: true,
    shadowBlur: 14,
  });

  ctx.shadowBlur = 0;

  const icon = payload.icon ?? "✦";
  ctx.font = UITheme.fonts.heading;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = accent;
  ctx.fillText(icon, centerX, y + 28);

  ctx.font = UITheme.fonts.label;
  drawTextOutline(ctx, title.toUpperCase(), centerX, y + 54, {
    fillStyle: "#f5e6c8",
    strokeStyle: "rgba(0, 0, 0, 0.7)",
    lineWidth: 2,
    align: "center",
    baseline: "middle",
  });

  ctx.font = UITheme.fonts.heading;
  drawTextOutline(ctx, subtitle, centerX, y + 84, {
    fillStyle: accent,
    strokeStyle: "rgba(0, 0, 0, 0.75)",
    lineWidth: 3,
    align: "center",
    baseline: "middle",
  });

  if (detail) {
    ctx.font = UITheme.fonts.body;
    drawTextShadow(ctx, detail, centerX, y + 112, {
      fillStyle: UITheme.colors.textSecondary,
      shadowColor: "rgba(0,0,0,0.55)",
      shadowX: 1,
      shadowY: 1,
      align: "center",
      baseline: "middle",
    });
  }

  ctx.restore();
}

export function drawSubBiomeHud(ctx, width, height, payload) {
  if (!payload) {
    return;
  }

  const alpha = payload.bannerAlpha ?? 1;
  const accent = payload.tintColor ?? "#b06cff";
  const panelWidth = Math.min(640, Math.round(width * 0.5));
  const x = width / 2 - panelWidth / 2;
  const nameY = Math.round(height * 0.1);
  const objectiveY = nameY + 52;

  ctx.save();
  ctx.globalAlpha = alpha;

  drawPanel(ctx, x, nameY, panelWidth, 44, {
    fillStyle: "rgba(12, 16, 28, 0.88)",
    borderColor: accent,
    borderWidth: 2,
    radius: 8,
    cornerAccent: false,
  });

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = UITheme.fonts.subheading;
  drawTextOutline(ctx, payload.name ?? "Hidden Area", width / 2, nameY + 22, {
    fillStyle: accent,
    strokeStyle: "rgba(0,0,0,0.7)",
    lineWidth: 2,
    align: "center",
    baseline: "middle",
  });

  const timeLeft = Math.max(0, (payload.timeLimit ?? 90) - (payload.elapsed ?? 0));
  const objective = payload.portalActive
    ? "Enter the return portal"
    : (payload.objective ?? "Complete the objective");
  const timerLabel = `${Math.ceil(timeLeft)}s`;

  drawPanel(ctx, x, objectiveY, panelWidth, 36, {
    fillStyle: "rgba(8, 12, 20, 0.82)",
    borderColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    radius: 6,
    cornerAccent: false,
  });

  ctx.font = UITheme.fonts.body;
  drawTextShadow(ctx, objective, width / 2 - 24, objectiveY + 18, {
    fillStyle: UITheme.colors.textSecondary,
    shadowColor: "rgba(0,0,0,0.5)",
    shadowX: 1,
    shadowY: 1,
    align: "center",
    baseline: "middle",
  });

  ctx.textAlign = "right";
  ctx.fillStyle = timeLeft < 15 ? "#ff9a7a" : UITheme.colors.textMuted;
  ctx.font = UITheme.fonts.label;
  ctx.fillText(timerLabel, x + panelWidth - 14, objectiveY + 18);
  ctx.textAlign = "center";

  ctx.restore();
}

export function drawWorldSimulationHud(ctx, width, layout, payload) {
  if (!payload) {
    return;
  }

  const scale = layout?.scale ?? 1;
  const margin = layout?.margin ?? 18;
  const panelWidth = Math.round(132 * scale);
  const lineHeight = Math.round(14 * scale);
  const panelHeight = lineHeight * 3 + Math.round(14 * scale);
  const x = width - margin - panelWidth;
  const y = (layout?.topY ?? Math.round(14 * scale)) + Math.round(52 * scale);
  const accent = payload.fullMoon ? "#d8c8ff" : UITheme.colors.accent;

  ctx.save();

  drawPanel(ctx, x, y, panelWidth, panelHeight, {
    fillStyle: "rgba(10, 12, 18, 0.88)",
    borderColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1,
    radius: 8,
    cornerAccent: false,
    shadowBlur: 6,
  });

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = UITheme.fonts.label;

  const iconX = x + 10;
  const textX = x + 30;
  const firstLineY = y + Math.round(10 * scale) + lineHeight / 2;

  ctx.fillStyle = accent;
  ctx.font = UITheme.fonts.body;
  ctx.fillText(payload.weatherIcon ?? "☀", iconX, y + panelHeight / 2);

  ctx.font = UITheme.fonts.label;
  ctx.fillStyle = UITheme.colors.textPrimary;
  ctx.fillText(payload.timeLabel ?? "Morning", textX, firstLineY);

  ctx.fillStyle = UITheme.colors.textSecondary;
  ctx.fillText(payload.weatherLabel ?? "Sunny", textX, firstLineY + lineHeight);

  const seasonLabel = payload.fullMoon
    ? `${payload.seasonLabel ?? "Summer"} · Moon`
    : (payload.seasonLabel ?? "Summer");
  ctx.fillStyle = UITheme.colors.textMuted;
  ctx.fillText(seasonLabel, textX, firstLineY + lineHeight * 2);

  ctx.restore();
}
