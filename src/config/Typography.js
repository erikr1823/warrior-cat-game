/**
 * Shared font stacks and HUD layout tokens for canvas UI.
 * Loaded fonts: Cinzel + Source Sans 3 (see index.html).
 */

export const FontFamily = {
  display: "Cinzel, Georgia, 'Times New Roman', serif",
  body: "'Source Sans 3', 'Segoe UI', system-ui, -apple-system, sans-serif",
};

export function gameFont(size, weight = 600, family = "body") {
  const stack = family === "display" ? FontFamily.display : FontFamily.body;
  return `${weight} ${size}px ${stack}`;
}

export const HUD_LAYOUT = {
  margin: 28,
  panelWidth: 280,
  panelPad: 14,
  lineBody: 22,
  lineHud: 20,
  lineHudSmall: 17,
  lineLabel: 16,
  lineQuest: 19,
  statusHeight: 72,
  sectionGap: 8,
  questRowHeight: 62,
};

export function lineHeight(fontSize, ratio = 1.35) {
  return Math.round(fontSize * ratio);
}

export function truncateText(ctx, text, maxWidth) {
  const value = String(text ?? "");

  if (!value || ctx.measureText(value).width <= maxWidth) {
    return value;
  }

  let trimmed = value;

  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }

  return `${trimmed}…`;
}
