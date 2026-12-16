import { DEFAULT_CHARACTER_ID } from "../config/PlayableCatDefinitions.js";
import { GameConfig } from "../config/GameConfig.js";
import { UITheme, drawPanel as drawThemePanel, drawTextShadow, drawWrappedText as wrapThemeText } from "../config/UITheme.js";
import { DenTheme, drawPanel as drawDenPanel, drawBadge, wrapText, hubFont } from "./WarriorsDenUI.js";
import { PlayableCatSystem } from "./PlayableCatSystem.js";

const fallbackPlayableCatSystem = new PlayableCatSystem();

export class CharacterSelectSystem {
  constructor(context, width) {
    this.context = context;
    this.width = width;
    this.characterButtons = [];
    this.previews = {};
    this.lastGridHeight = 0;
    this.loadedSpriteSetIds = new Set();
  }

  ensurePreview(spriteSetId) {
    if (this.loadedSpriteSetIds.has(spriteSetId)) {
      return;
    }

    const spriteConfig = GameConfig.player.spriteSets[spriteSetId];

    if (!spriteConfig?.preview) {
      return;
    }

    const image = new Image();
    image.src = spriteConfig.preview;
    if (spriteConfig.painted) {
      image.onload = () => {
        const portrait = document.createElement("canvas");
        portrait.width = 260;
        portrait.height = 311;
        portrait.getContext("2d").drawImage(image, 451, 0, 348, 417, 0, 0, 260, 311);
        this.previews[spriteSetId] = portrait;
      };
    } else this.previews[spriteSetId] = image;
    this.loadedSpriteSetIds.add(spriteSetId);
  }

  resolvePlayableCatSystem(playableCatSystem) {
    return playableCatSystem ?? fallbackPlayableCatSystem;
  }

  getSelectedCharacterId(saveData, playableCatSystem) {
    return this.resolvePlayableCatSystem(playableCatSystem).normalizeSelectedCharacter(saveData);
  }

  update(input, saveData, layout = {}, playableCatSystem = null) {
    const system = this.resolvePlayableCatSystem(playableCatSystem);
    const entries = system.getDisplayEntries(saveData);
    this.characterButtons = this.buildCharacterButtons(entries, layout);

    for (const button of this.characterButtons) {
      if (!button.canSelect || !input.isMouseOver(button)) {
        continue;
      }

      if (input.consumeUiClick(button)) {
        system.select(saveData, button.characterId, null);
        return "select";
      }
    }

    return null;
  }

  draw(input, saveData, layout = {}, playableCatSystem = null) {
    const ctx = this.context;
    const system = this.resolvePlayableCatSystem(playableCatSystem);
    const entries = system.getDisplayEntries(saveData);
    const selectedId = this.getSelectedCharacterId(saveData, system);
    this.characterButtons = this.buildCharacterButtons(entries, layout);
    const titleY = layout.titleY ?? 206;
    const showTitle = layout.showTitle !== false;

    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    if (showTitle) {
      ctx.font = layout.useDenTheme ? DenTheme.fonts.section : UITheme.fonts.heading;
      const title = layout.sectionTitle ?? (layout.useDenTheme ? "Choose Your Warrior" : "CHOOSE YOUR WARRIOR");
      const titleColor = layout.useDenTheme ? DenTheme.colors.goldBright : UITheme.colors.textPrimary;

      if (layout.useDenTheme) {
        ctx.textAlign = "left";
        ctx.fillStyle = titleColor;
        ctx.fillText(title, layout.contentX ?? 48, titleY);
      } else {
        drawTextShadow(ctx, title, this.width / 2, titleY, {
          fillStyle: titleColor,
          align: "center",
        });
      }
    }

    for (const button of this.characterButtons) {
      const entry = button.entry;
      const isSelected = button.characterId === selectedId;
      const isHovered = button.canSelect && input.isMouseOver(button);
      this.drawCharacterCard(button, entry, isSelected, isHovered, layout.useDenTheme === true);
    }
  }

  buildCharacterButtons(entries, layout = {}) {
    const columns = layout.columns ?? 3;
    const cardHeight = layout.cardHeight ?? 108;
    const gap = layout.cardGap ?? 10;
    const contentWidth = layout.contentWidth ?? this.width - 80;
    const cardWidth = Math.floor((contentWidth - gap * (columns - 1)) / columns);
    const startX = layout.contentX ?? (this.width - contentWidth) / 2;
    const y = layout.cardY ?? 252;
    const rows = Math.ceil(Math.max(entries.length, 1) / columns);

    this.lastGridHeight = rows * (cardHeight + gap) - gap;

    return entries.map((entry, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);

      return {
        characterId: entry.id,
        entry,
        canSelect: entry.canSelect,
        x: startX + col * (cardWidth + gap),
        y: y + row * (cardHeight + gap),
        width: cardWidth,
        height: cardHeight,
      };
    });
  }

  drawCharacterCard(button, entry, isSelected, isHovered, useDenTheme = false) {
    const ctx = this.context;
    const accent = entry.clanColor ?? (useDenTheme ? DenTheme.colors.gold : UITheme.colors.border);
    const locked = !entry.unlocked;

    if (useDenTheme) {
      if (isSelected) {
        ctx.save();
        ctx.shadowColor = DenTheme.colors.orangeGlow;
        ctx.shadowBlur = 18;
      }

      drawDenPanel(ctx, button, {
        fillStyle: locked
          ? "rgba(0, 0, 0, 0.5)"
          : isSelected
            ? "rgba(255, 154, 60, 0.14)"
            : isHovered
              ? DenTheme.colors.parchment
              : DenTheme.colors.panelInner,
        borderColor: locked
          ? "rgba(255,255,255,0.08)"
          : isSelected
            ? DenTheme.colors.orange
            : isHovered
              ? DenTheme.colors.gold
              : DenTheme.colors.divider,
        borderWidth: isSelected ? 2 : 1,
        radius: 10,
        shadowBlur: isSelected ? 16 : 8,
        goldCorners: isSelected && !locked,
        lift: isHovered ? -1 : 0,
      });

      if (isSelected) {
        ctx.restore();
      }
    } else {
      drawThemePanel(ctx, button.x, button.y, button.width, button.height, {
        fillStyle: locked
          ? "rgba(8, 8, 12, 0.92)"
          : isSelected
            ? "rgba(24, 20, 32, 0.96)"
            : UITheme.colors.panelBgHud,
        borderColor: locked
          ? UITheme.colors.borderSoft
          : isSelected
            ? accent
            : isHovered
              ? UITheme.colors.border
              : UITheme.colors.borderSoft,
        borderWidth: isSelected ? 3 : 2,
        cornerAccent: false,
      });
    }

    const portraitX = button.x + 12;
    const portraitY = button.y + 12;
    const portraitSize = button.height - 24;

    drawDenPanel(
      ctx,
      { x: portraitX, y: portraitY, width: portraitSize, height: portraitSize },
      {
        fillStyle: locked ? "rgba(0,0,0,0.35)" : "rgba(0,0,0,0.22)",
        borderColor: locked ? "rgba(255,255,255,0.08)" : accent,
        borderWidth: 1,
        radius: 8,
      },
    );

    if (locked) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = hubFont(Math.floor(portraitSize * 0.45), 400, "body");
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillText("🐱", portraitX + portraitSize / 2, portraitY + portraitSize / 2);
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
    } else {
      this.ensurePreview(entry.spriteSetId);
      const preview = this.previews[entry.spriteSetId];

      if (preview instanceof HTMLCanvasElement || (preview?.complete && preview.naturalWidth > 0)) {
        ctx.imageSmoothingEnabled = true;
        const previewHeight = portraitSize - 8;
        const previewWidth = (preview.width / preview.height) * previewHeight;
        ctx.drawImage(
          preview,
          portraitX + (portraitSize - previewWidth) / 2,
          portraitY + 4,
          previewWidth,
          previewHeight,
        );
      }
    }

    const large = useDenTheme && button.height >= 150;
    const textX = portraitX + portraitSize + 10;
    const textWidth = button.width - portraitSize - 22;

    ctx.textAlign = "left";
    ctx.fillStyle = locked
      ? (useDenTheme ? DenTheme.colors.textMuted : UITheme.colors.textMuted)
      : (useDenTheme ? DenTheme.colors.textPrimary : UITheme.colors.textPrimary);
    ctx.font = large ? "bold 26px Georgia" : useDenTheme ? DenTheme.fonts.cardTitle : UITheme.fonts.subheading;
    ctx.fillText(locked ? "???" : entry.name, textX, button.y + 14);

    ctx.fillStyle = locked ? DenTheme.colors.textMuted : accent;
    ctx.font = large ? "bold 18px Georgia" : useDenTheme ? DenTheme.fonts.badge : UITheme.fonts.label;
    const clanLine = locked ? "Unknown Clan" : `${entry.clanIcon} ${entry.clanName}`;
    ctx.fillText(clanLine, textX, button.y + (large ? 52 : 34));

    ctx.fillStyle = useDenTheme ? DenTheme.colors.textSecondary : UITheme.colors.textSecondary;
    ctx.font = large ? "18px Arial" : useDenTheme ? DenTheme.fonts.hint : UITheme.fonts.bodySmall;

    if (locked) {
      wrapText(ctx, entry.unlockLabel ?? "Locked", textX, button.y + (large ? 83 : 54), textWidth, 14, 2);
    } else {
      ctx.fillStyle = useDenTheme ? DenTheme.colors.goldBright : UITheme.colors.accent;
      ctx.fillText(entry.passiveLabel, textX, button.y + (large ? 83 : 54), textWidth - 10);
      ctx.fillStyle = useDenTheme ? DenTheme.colors.textMuted : UITheme.colors.textMuted;
      ctx.font = large ? "18px Arial" : useDenTheme ? DenTheme.fonts.hint : UITheme.fonts.label;
      wrapText(ctx, entry.tagline, textX, button.y + (large ? 113 : 72), textWidth, 13, 1);
    }

    if (isSelected && !locked) {
      drawBadge(ctx, button.x + button.width - 62, button.y + 8, "Selected", "owned");
    } else if (!locked) {
      drawBadge(ctx, button.x + button.width - 58, button.y + 8, entry.rarity, "neutral");
    }
  }
}
