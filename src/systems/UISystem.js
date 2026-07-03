import { clamp, formatTime } from "../core/MathUtils.js";
import { GameConfig } from "../config/GameConfig.js";
import { GameIdentity } from "../config/GameIdentity.js";
import {
  UITheme,
  drawButton as drawThemeButton,
  drawPanel,
  drawProgressBar,
  drawTextShadow,
  drawTextOutline,
  drawWrappedText as wrapThemeText,
  getRarityColor,
} from "../config/UITheme.js";
import { HUD_LAYOUT, truncateText } from "../config/Typography.js";
import {
  computeInRunHudLayout,
  drawDiscoveryBanner,
  drawEventBanner,
  drawSubBiomeHud,
  filterActiveSynergies,
  filterHighlightLoadout,
} from "../config/InRunHUD.js";
import { enrichOfferDescription, canPurchaseOffer, canAffordOffer } from "../config/MerchantOfferDefinitions.js";
import { formatBuildFamilyTags } from "../config/BuildFamilyDefinitions.js";
import { getBuildFamiliesForChoice } from "../config/BuildFamilyTags.js";

function summarizeChoiceEffects(choice) {
  const tags = [];

  for (const effect of choice.effects ?? []) {
    if (effect.type === "reputation" && effect.amount > 0) {
      tags.push(`+${effect.amount} rep`);
    } else if (effect.type === "reputation" && effect.amount < 0) {
      tags.push(`${effect.amount} rep`);
    } else if (effect.type === "coins" && effect.amount > 0) {
      tags.push(`+${effect.amount} coins`);
    } else if (effect.type === "coins" && effect.amount < 0) {
      tags.push(`${effect.amount} coins`);
    } else if (effect.type === "chest") {
      tags.push(`${effect.tier ?? "common"} chest`);
    } else if (effect.type === "buff") {
      tags.push("temporary buff");
    } else if (effect.type === "curse") {
      tags.push("risk / curse");
    } else if (effect.type === "startEvent") {
      tags.push("triggers event");
    } else if (effect.type === "legendaryChance") {
      tags.push("legendary chance");
    } else if (effect.type === "merchantDiscount") {
      tags.push("merchant discount");
    } else if (effect.type === "heal") {
      tags.push("healing");
    } else if (effect.type === "nothing") {
      tags.push("no change");
    }
  }

  return tags.length > 0 ? tags.join(" · ") : "Unknown outcome";
}

export class UISystem {
  constructor(context, width, height) {
    this.context = context;
    this.width = width;
    this.height = height;
    this.upgradeChoiceCards = [];
    this.merchantChoiceCards = [];
    this.shrineChoiceCards = [];
    this.clanEncounterChoiceCards = [];
    this.rescueChoiceCards = [];
    this.chestContinueButton = null;
    this.merchantSkipButton = null;
    this.shrineSkipButton = null;
    this.gameOverShopButton = null;
    this.gameOverDenButton = null;
    this.gameOverRestartButton = null;
    this.gameOverMainMenuButton = null;
    this.gameOverSubmitButton = null;
    this.pauseButton = {
      x: width - 76,
      y: 18,
      width: 52,
      height: 40,
    };
    this.muteButton = {
      x: 18,
      y: height - 58,
      width: 52,
      height: 40,
    };
    this.volumeSlider = {
      x: 78,
      y: height - 58,
      width: 200,
      height: 40,
    };
    this.volumeDragging = false;
    this.questExpanded = true;
    this.questToggleButton = null;
    this.hudLayout = computeInRunHudLayout(width, height);
    this.playerStatusCard = {
      x: this.hudLayout.margin,
      y: this.hudLayout.margin,
      width: this.hudLayout.leftWidth,
      height: HUD_LAYOUT.statusHeight,
    };
    this.showPerfStats = false;
    this.levelUpAnim = 0;
    this.buildFamilyPanelHeight = 0;
    this.questPanelHeight = 0;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.hudLayout = computeInRunHudLayout(width, height);
    this.playerStatusCard = {
      x: this.hudLayout.margin,
      y: this.hudLayout.margin,
      width: this.hudLayout.leftWidth,
      height: HUD_LAYOUT.statusHeight,
    };
    this.pauseButton.x = width - 76;
    this.pauseButton.y = 18;
    this.muteButton.y = height - 58;
    this.volumeSlider.y = height - 58;
  }

  handleHudInput(input) {
    if (this.questToggleButton && input.consumeUiClick(this.questToggleButton)) {
      this.questExpanded = !this.questExpanded;
      return true;
    }

    return false;
  }

  beginLevelUpPresentation() {
    this.levelUpAnim = 0;
  }

  tickLevelUpPresentation(deltaTime) {
    this.levelUpAnim = Math.min(1, this.levelUpAnim + deltaTime * 3.2);
  }

  draw({
    title,
    fps,
    playerPosition,
    playerHealth,
    playerMaxHealth,
    killCount,
    survivalTime,
    enemyCount,
    playerLevel,
    playerXP,
    playerXPToNextLevel,
    weapons = [],
    passives = [],
    evolutionHints = [],
    coins = 0,
    wave = null,
    waveAnnouncement = null,
    runEventNotification = null,
    discoveryNotification = null,
    subBiomeHud = null,
    muted = false,
    volume = 1,
    lowHealthPulse = 0,
    dashCooldownProgress = 1,
    manualShotCooldownProgress = 1,
    projectileCount = 0,
    particleCount = 0,
    pickupCount = 0,
    showPauseButton = true,
    showPerfStats = false,
    buildFamilyRows = [],
    evolutionProgress = [],
    questTracker = null,
  }) {
    const ctx = this.context;
    this.hudLayout = computeInRunHudLayout(this.width, this.height);
    this.playerStatusCard.width = this.hudLayout.leftWidth;

    ctx.save();
    ctx.textBaseline = "top";

    this.drawTopCenterHeader(wave, survivalTime, playerLevel);
    this.drawCompactStatsPanel({ killCount, coins });
    this.drawQuestTracker(questTracker);
    this.drawCompactLoadoutPanel(weapons, passives, evolutionHints, buildFamilyRows, evolutionProgress);
    this.drawBottomHudCluster({
      playerHealth,
      playerMaxHealth,
      playerLevel,
      playerXP,
      playerXPToNextLevel,
      dashCooldownProgress,
      manualShotCooldownProgress,
      lowHealthPulse,
    });
    this.drawWaveAnnouncement(waveAnnouncement);
    this.drawRunEventNotification(
      runEventNotification,
      waveAnnouncement ? this.hudLayout.eventY + 96 : this.hudLayout.eventY,
    );
    if (discoveryNotification) {
      this.drawDiscoveryNotification(discoveryNotification);
    }
    if (subBiomeHud) {
      this.drawSubBiomeHud(subBiomeHud);
    }
    if (showPauseButton) {
      this.drawPauseButton();
    }
    this.drawAudioControls(muted, volume);
    if (showPerfStats) {
      this.drawPerfStats({
        fps,
        enemyCount,
        projectileCount,
        particleCount,
        pickupCount,
      });
    }
    ctx.restore();
  }

  drawTopCenterHeader(wave, survivalTime, playerLevel) {
    if (!wave) {
      return;
    }

    const ctx = this.context;
    const centerX = this.width / 2;
    const topY = this.hudLayout.topY;
    const biome = wave.waveName ?? wave.worldName ?? "Patrol";
    const floorLabel = wave.worldSubtitle
      ? wave.worldSubtitle
      : `Minute ${wave.minute ?? 1}`;

    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = UITheme.colors.textMuted;
    ctx.fillText(biome.toUpperCase(), centerX, topY);

    ctx.font = UITheme.fonts.heading;
    drawTextShadow(ctx, formatTime(survivalTime), centerX, topY + 18, {
      fillStyle: UITheme.colors.textPrimary,
      align: "center",
    });

    ctx.font = UITheme.fonts.hudSmall;
    ctx.fillStyle = UITheme.colors.accent;
    ctx.fillText(`Level ${playerLevel}  ·  ${floorLabel}`, centerX, topY + 50);
    ctx.restore();
  }

  drawCompactStatsPanel({ killCount, coins }) {
    const ctx = this.context;
    const card = this.playerStatusCard;
    const pad = HUD_LAYOUT.panelPad;

    drawPanel(ctx, card.x, card.y, card.width, card.height, {
      fillStyle: "rgba(8, 10, 14, 0.68)",
      borderWidth: 1,
      radius: 8,
      cornerAccent: false,
    });

    ctx.font = UITheme.fonts.hud;
    ctx.fillStyle = UITheme.colors.textSecondary;
    ctx.fillText(`Vanquished ${killCount}`, card.x + pad, card.y + pad);
    ctx.fillStyle = UITheme.colors.accent;
    ctx.fillText(`${GameIdentity.memoryCoinLabel} ${coins}`, card.x + pad, card.y + pad + HUD_LAYOUT.lineHud);
  }

  drawPlayerStatusCard({ playerHealth, playerMaxHealth, survivalTime, killCount, coins }) {
    this.drawCompactStatsPanel({ killCount, coins });
  }

  drawBuildFamilyPanel() {
    this.buildFamilyPanelHeight = 0;
  }

  drawBottomHudCluster({
    playerHealth,
    playerMaxHealth,
    playerLevel,
    playerXP,
    playerXPToNextLevel,
    dashCooldownProgress,
    manualShotCooldownProgress,
    lowHealthPulse = 0,
  }) {
    const ctx = this.context;
    const bottom = this.hudLayout.bottom;
    const barX = bottom.centerX - bottom.barWidth / 2;
    const hpPercent = playerMaxHealth > 0 ? playerHealth / playerMaxHealth : 0;
    const xpPercent = playerXPToNextLevel > 0 ? playerXP / playerXPToNextLevel : 0;

    drawPanel(ctx, barX - 8, bottom.cooldownY - 8, bottom.barWidth + 16, bottom.hpY - bottom.cooldownY + bottom.barHeight + 16, {
      fillStyle: "rgba(6, 8, 12, 0.55)",
      borderWidth: 1,
      radius: 12,
      cornerAccent: false,
    });

    this.drawCooldownSlot(
      ctx,
      bottom.centerX - bottom.barWidth / 2,
      bottom.cooldownY,
      bottom.barWidth / 2 - 8,
      8,
      dashCooldownProgress,
      "DASH",
    );
    this.drawCooldownSlot(
      ctx,
      bottom.centerX + 8,
      bottom.cooldownY,
      bottom.barWidth / 2 - 8,
      8,
      manualShotCooldownProgress,
      "AIM",
    );

    ctx.textAlign = "center";
    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = UITheme.colors.accent;
    ctx.fillText(`LEVEL ${playerLevel}`, bottom.centerX, bottom.levelY);

    const hpFill = hpPercent > 0.35 ? UITheme.colors.hpMid : UITheme.colors.hpLow;
    if (lowHealthPulse > 0) {
      ctx.globalAlpha = 0.25 + lowHealthPulse * 0.35;
      drawPanel(ctx, barX - 2, bottom.hpY - 2, bottom.barWidth + 4, bottom.barHeight + 4, {
        fillStyle: UITheme.colors.hpLow,
        borderWidth: 0,
        cornerAccent: false,
      });
      ctx.globalAlpha = 1;
    }

    drawProgressBar(ctx, barX, bottom.hpY, bottom.barWidth, bottom.barHeight, hpPercent, {
      trackColor: "#2a1418",
      fillColor: hpFill,
      label: `${Math.ceil(playerHealth)} / ${playerMaxHealth}`,
      fontStyle: UITheme.fonts.label,
    });

    drawProgressBar(ctx, barX, bottom.xpY, bottom.barWidth, bottom.barHeight, xpPercent, {
      trackColor: "#15243a",
      fillColor: UITheme.colors.xp,
      label: `${GameIdentity.xpLabel} ${playerXP} / ${playerXPToNextLevel}`,
      fontStyle: UITheme.fonts.label,
    });

    ctx.textAlign = "left";
  }

  drawCompactLoadoutPanel(weapons, passives, evolutionHints, buildFamilyRows, evolutionProgress) {
    const ctx = this.context;
    const layout = this.hudLayout;
    const panelX = layout.rightX;
    const panelY = layout.margin;
    const panelWidth = layout.rightWidth;
    const { items, hints } = filterHighlightLoadout(weapons, passives, evolutionHints);
    const synergies = filterActiveSynergies(buildFamilyRows);
    const eligibleEvolutions = (evolutionProgress ?? []).filter((entry) => entry.eligible).slice(0, 1);
    const rowHeight = 22;
    const headerHeight = 28;
    const synergyHeight = synergies.length > 0 ? 18 + synergies.length * 16 : 0;
    const hintHeight = hints.length > 0 ? 16 + hints.length * 18 : 0;
    const evoHeight = eligibleEvolutions.length > 0 ? 18 + eligibleEvolutions.length * 18 : 0;
    const contentHeight = items.length * rowHeight;
    const panelHeight = headerHeight + contentHeight + synergyHeight + hintHeight + evoHeight + 12;

    if (items.length === 0 && synergies.length === 0 && hints.length === 0 && eligibleEvolutions.length === 0) {
      return;
    }

    drawPanel(ctx, panelX, panelY, panelWidth, panelHeight, {
      fillStyle: "rgba(8, 10, 14, 0.62)",
      borderWidth: 1,
      radius: 8,
      cornerAccent: false,
    });

    let rowY = panelY + 10;
    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = UITheme.colors.textMuted;
    ctx.fillText("Active Build", panelX + 12, rowY);
    rowY += 20;
    ctx.font = UITheme.fonts.hudSmall;

    for (const item of items) {
      ctx.fillStyle = item.color ?? UITheme.colors.textSecondary;
      ctx.beginPath();
      ctx.arc(panelX + 18, rowY + 7, 3, 0, Math.PI * 2);
      ctx.fill();

      const prefix = item.loadoutKind === "passive" ? "◆" : "•";
      const rank = item.rankLabel ?? (item.isEvolved ? "EVO" : `R${item.level}`);
      const name = truncateText(ctx, item.name, panelWidth - 72);
      ctx.fillStyle = item.isEvolved ? item.color ?? UITheme.colors.accent : UITheme.colors.textSecondary;
      ctx.fillText(`${prefix} ${name}`, panelX + 26, rowY);
      ctx.textAlign = "right";
      ctx.fillStyle = UITheme.colors.textMuted;
      ctx.fillText(rank, panelX + panelWidth - 12, rowY);
      ctx.textAlign = "left";
      rowY += rowHeight;
    }

    if (synergies.length > 0) {
      rowY += 4;
      ctx.fillStyle = UITheme.colors.textMuted;
      ctx.font = UITheme.fonts.label;
      ctx.fillText("Synergy", panelX + 12, rowY);
      rowY += 14;
      ctx.font = UITheme.fonts.hudSmall;

      for (const row of synergies) {
        ctx.fillStyle = row.color ?? UITheme.colors.accent;
        ctx.fillText(`${row.name} R${row.totalRank}`, panelX + 12, rowY);
        rowY += 16;
      }
    }

    for (const hint of hints) {
      ctx.fillStyle = UITheme.colors.accent;
      ctx.fillText(`✦ ${truncateText(ctx, hint.name, panelWidth - 24)}`, panelX + 12, rowY);
      rowY += 18;
    }

    for (const entry of eligibleEvolutions) {
      ctx.fillStyle = UITheme.colors.accentBright;
      ctx.fillText(`↑ ${truncateText(ctx, entry.name, panelWidth - 24)}`, panelX + 12, rowY);
      rowY += 18;
    }
  }

  drawLoadoutPanel(weapons, passives, evolutionHints = []) {
    this.drawCompactLoadoutPanel(weapons, passives, evolutionHints, [], []);
  }

  summarizeQuestRewards(rewards = []) {
    const labels = [];

    for (const reward of rewards) {
      switch (reward.type) {
        case "spiritShards":
          labels.push(`${reward.amount ?? 0} shards`);
          break;
        case "coins":
          labels.push(`${reward.amount ?? 0} coins`);
          break;
        case "clanReputation":
          labels.push("clan rep");
          break;
        case "rareChest":
          labels.push(`${reward.tier ?? "rare"} chest`);
          break;
        case "magnet":
          labels.push("magnet");
          break;
        case "evolutionPoints":
          labels.push("evo point");
          break;
        case "ancientBones":
          labels.push("ancient bones");
          break;
        case "unlockProgress":
          labels.push("unlock progress");
          break;
        case "legendaryRelicChance":
          labels.push("legendary chance");
          break;
        case "merchantDiscount":
          labels.push("shop discount");
          break;
        default:
          break;
      }
    }

    return labels.join(" · ");
  }

  drawQuestTracker(tracker) {
    const ctx = this.context;
    const card = this.playerStatusCard;
    const panelX = card.x;
    const panelY = card.y + card.height + HUD_LAYOUT.sectionGap;
    const panelWidth = card.width;
    this.questToggleButton = null;

    if (!tracker || (tracker.active.length === 0 && tracker.finished.length === 0)) {
      this.questPanelHeight = 0;
      return;
    }

    const activeCount = tracker.active.length;
    const collapsedHeight = 34;
    const rowHeight = HUD_LAYOUT.questRowHeight;
    const expandedHeight = 30 + activeCount * rowHeight + (tracker.finished.length > 0 ? 20 + tracker.finished.length * 14 : 0) + 8;
    const panelHeight = this.questExpanded ? expandedHeight : collapsedHeight;
    this.questPanelHeight = panelHeight + HUD_LAYOUT.sectionGap;

    drawPanel(ctx, panelX, panelY, panelWidth, panelHeight, {
      fillStyle: "rgba(8, 10, 14, 0.72)",
      borderWidth: 1,
      cornerAccent: false,
    });

    const toggleLabel = this.questExpanded ? "▼" : "▶";
    const headerText = `Quests (${activeCount})`;
    this.questToggleButton = {
      x: panelX,
      y: panelY,
      width: panelWidth,
      height: collapsedHeight,
      label: headerText,
    };

    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = UITheme.colors.accentBright;
    ctx.fillText(headerText, panelX + 12, panelY + 10);
    ctx.textAlign = "right";
    ctx.fillStyle = UITheme.colors.textMuted;
    ctx.fillText(toggleLabel, panelX + panelWidth - 12, panelY + 10);
    ctx.textAlign = "left";

    if (!this.questExpanded) {
      if (tracker.active[0]) {
        const quest = tracker.active[0];
        ctx.font = UITheme.fonts.hud;
        ctx.fillStyle = quest.rarityColor ?? UITheme.colors.textSecondary;
        ctx.fillText(truncateText(ctx, quest.name, panelWidth - 24), panelX + 12, panelY + 22);
      }
      return;
    }

    let rowY = panelY + 30;

    for (const quest of tracker.active) {
      ctx.font = UITheme.fonts.hud;
      ctx.fillStyle = quest.rarityColor ?? UITheme.colors.textPrimary;
      ctx.fillText(truncateText(ctx, quest.name, panelWidth - 24), panelX + 12, rowY);

      ctx.fillStyle = UITheme.colors.textSecondary;
      ctx.font = UITheme.fonts.bodySmall;
      const desc = truncateText(ctx, quest.description, panelWidth - 24);
      ctx.fillText(desc, panelX + 12, rowY + 18);

      const rewardPreview = this.summarizeQuestRewards(quest.rewards);
      if (rewardPreview) {
        ctx.fillStyle = UITheme.colors.accent;
        ctx.font = UITheme.fonts.hudSmall;
        ctx.fillText(`Reward: ${rewardPreview}`, panelX + 12, rowY + 34);
      }

      drawProgressBar(ctx, panelX + 12, rowY + 48, panelWidth - 24, 8, quest.progress, {
        trackColor: "rgba(255,255,255,0.08)",
        fillColor: quest.rarityColor ?? UITheme.colors.accent,
      });

      ctx.fillStyle = UITheme.colors.textMuted;
      ctx.font = UITheme.fonts.hudSmall;
      ctx.textAlign = "right";
      ctx.fillText(`${Math.floor(quest.current)}/${quest.target}`, panelX + panelWidth - 12, rowY + 34);
      ctx.textAlign = "left";

      rowY += rowHeight;
    }

    for (const anim of tracker.completionAnimations ?? []) {
      const alpha = Math.min(1, anim.time / 0.6);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#ffe09a";
      ctx.font = UITheme.fonts.subheading;
      ctx.textAlign = "center";
      ctx.fillText(`Quest Complete: ${anim.label}`, panelX + panelWidth / 2, panelY + panelHeight - 8);
      ctx.restore();
    }

    if (tracker.finished.length > 0) {
      rowY += 4;
      ctx.font = UITheme.fonts.hudSmall;
      ctx.fillStyle = UITheme.colors.textMuted;
      ctx.fillText("Finished", panelX + 12, rowY);
      rowY += 14;

      for (const quest of tracker.finished) {
        ctx.fillStyle = quest.rarityColor ?? UITheme.colors.accent;
        ctx.fillText(`✓ ${truncateText(ctx, quest.name, panelWidth - 28)}`, panelX + 16, rowY);
        rowY += 14;
      }
    }
  }

  drawPerfStats({ fps, enemyCount, projectileCount, particleCount, pickupCount }) {
    const ctx = this.context;
    const card = this.playerStatusCard;
    const panelX = card.x;
    const panelY = card.y + card.height + HUD_LAYOUT.sectionGap + (this.buildFamilyPanelHeight ?? 0) + (this.questPanelHeight ?? 0);
    const panelWidth = card.width;
    const line = HUD_LAYOUT.lineLabel;
    const panelHeight = 14 + line * 5;

    drawPanel(ctx, panelX, panelY, panelWidth, panelHeight, {
      fillStyle: "rgba(8, 10, 14, 0.65)",
      borderWidth: 1,
      cornerAccent: false,
    });

    ctx.font = UITheme.fonts.debug;
    ctx.fillStyle = UITheme.colors.debug;
    ctx.fillText("DEBUG", panelX + 10, panelY + 8);
    ctx.fillStyle = UITheme.colors.textMuted;
    let rowY = panelY + 8 + line;
    ctx.fillText(`FPS ${Math.round(fps)}`, panelX + 10, rowY);
    rowY += line;
    ctx.fillText(`Enemies ${enemyCount}`, panelX + 10, rowY);
    rowY += line;
    ctx.fillText(`Proj ${projectileCount} · Fx ${particleCount}`, panelX + 10, rowY);
    rowY += line;
    ctx.fillText(`Pickups ${pickupCount}`, panelX + 10, rowY);
  }

  drawPauseButton() {
    const ctx = this.context;
    const button = this.pauseButton;

    drawPanel(ctx, button.x, button.y, button.width, button.height, {
      fillStyle: UITheme.colors.panelBgHud,
      borderWidth: 1.5,
      cornerAccent: false,
    });

    ctx.fillStyle = UITheme.colors.textPrimary;
    ctx.font = UITheme.fonts.hud;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("☰", button.x + button.width / 2, button.y + button.height / 2 + 1);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
  }

  consumePauseClick(input) {
    return input.consumeUiClick(this.pauseButton);
  }

  drawAudioControls(muted, volume) {
    this.drawVolumeSlider(volume);
    this.drawMuteButton(muted);
  }

  getVolumeTrackBounds() {
    const slider = this.volumeSlider;

    return {
      left: slider.x + 46,
      right: slider.x + slider.width - 14,
      centerY: slider.y + slider.height / 2,
    };
  }

  volumeFromX(x) {
    const track = this.getVolumeTrackBounds();
    const span = track.right - track.left;

    if (span <= 0) {
      return 0;
    }

    return clamp((x - track.left) / span, 0, 1);
  }

  drawVolumeSlider(volume) {
    const ctx = this.context;
    const slider = this.volumeSlider;
    const track = this.getVolumeTrackBounds();
    const level = clamp(volume, 0, 1);

    drawPanel(ctx, slider.x, slider.y, slider.width, slider.height, {
      fillStyle: UITheme.colors.panelBgHud,
      borderWidth: 1.5,
      cornerAccent: false,
    });

    ctx.fillStyle = UITheme.colors.textPrimary;
    ctx.font = UITheme.fonts.label;
    ctx.fillText("VOL", slider.x + 12, slider.y + 13);

    ctx.strokeStyle = "rgba(255, 222, 161, 0.35)";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(track.left, track.centerY);
    ctx.lineTo(track.right, track.centerY);
    ctx.stroke();

    const fillWidth = (track.right - track.left) * level;
    ctx.strokeStyle = "rgba(255, 222, 161, 0.85)";
    ctx.beginPath();
    ctx.moveTo(track.left, track.centerY);
    ctx.lineTo(track.left + fillWidth, track.centerY);
    ctx.stroke();

    const knobX = track.left + fillWidth;
    ctx.fillStyle = UITheme.colors.textPrimary;
    ctx.beginPath();
    ctx.arc(knobX, track.centerY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 222, 161, 0.32)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  handleVolumeSlider(input, currentVolume, onVolumeChange) {
    const onSlider = input.isMouseOver(this.volumeSlider);

    if (input.isPointerHeld()) {
      if (!this.volumeDragging && onSlider) {
        this.volumeDragging = true;
        input.consumeClick();
      }

      if (this.volumeDragging) {
        const nextVolume = this.volumeFromX(input.mousePosition.x);

        if (Math.abs(nextVolume - currentVolume) >= 0.005) {
          onVolumeChange(nextVolume);
        }
      }

      return;
    }

    this.volumeDragging = false;
  }

  drawMuteButton(muted) {
    const ctx = this.context;
    const button = this.muteButton;

    drawPanel(ctx, button.x, button.y, button.width, button.height, {
      fillStyle: UITheme.colors.panelBgHud,
      borderWidth: 1.5,
      cornerAccent: false,
    });

    ctx.fillStyle = UITheme.colors.textPrimary;
    ctx.font = UITheme.fonts.hud;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(muted ? "🔇" : "🔊", button.x + button.width / 2, button.y + button.height / 2 + 1);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
  }

  consumeMuteClick(input) {
    return input.consumeUiClick(this.muteButton);
  }

  drawWaveInfo() {
    // Top-center header replaces legacy wave info strip.
  }

  drawWaveAnnouncement(announcement) {
    drawEventBanner(this.context, this.width, this.hudLayout.eventY, announcement, { large: true });
  }

  drawRunEventNotification(notification, y = null) {
    drawEventBanner(
      this.context,
      this.width,
      y ?? this.hudLayout.eventY,
      notification,
    );
  }

  drawDiscoveryNotification(notification) {
    drawDiscoveryBanner(this.context, this.width, this.height, notification);
  }

  drawSubBiomeHud(payload) {
    drawSubBiomeHud(this.context, this.width, this.height, payload);
  }

  drawPlayerHealthBar(current, max, x, y, width, height) {
    const percent = clamp(current / max, 0, 1);

    drawProgressBar(this.context, x, y, width, height, percent, {
      fillColor: percent > 0.35 ? UITheme.colors.hpMid : UITheme.colors.hpLow,
      label: `HP ${Math.ceil(current)} / ${max}`,
      fontStyle: UITheme.fonts.label,
    });
  }

  drawXPBar(level, xp, xpToNextLevel) {
    const ctx = this.context;
    const x = 420;
    const y = this.height - 52;
    const width = this.width - 840;
    const height = 22;
    const percent = xpToNextLevel > 0 ? xp / xpToNextLevel : 0;
    const label = `LEVEL ${level}  ·  SHARDS ${xp} / ${xpToNextLevel}`;

    drawPanel(ctx, x - 6, y - 6, width + 12, height + 12, {
      fillStyle: UITheme.colors.panelBgHud,
      borderWidth: 1.5,
      cornerAccent: false,
    });

    drawProgressBar(ctx, x, y, width, height, percent, {
      trackColor: "#17243a",
      fillColor: UITheme.colors.xp,
      label: "",
    });

    ctx.textAlign = "center";
    ctx.font = UITheme.fonts.hudSmall;
    drawTextShadow(ctx, label, this.width / 2, y - 24, {
      fillStyle: UITheme.colors.textPrimary,
      align: "center",
    });
    ctx.textAlign = "left";
  }

  drawAbilityCooldowns(dashProgress, manualShotProgress) {
    const ctx = this.context;
    const centerX = this.width / 2;
    const y = this.height - 96;
    const slotWidth = 88;
    const slotHeight = 10;
    const gap = 24;

    this.drawCooldownSlot(ctx, centerX - slotWidth - gap / 2, y, slotWidth, slotHeight, dashProgress, "DASH");
    this.drawCooldownSlot(
      ctx,
      centerX + gap / 2,
      y,
      slotWidth,
      slotHeight,
      manualShotProgress,
      "AIM",
    );
  }

  drawCooldownSlot(ctx, x, y, width, height, progress, label) {
    const slotPad = height <= 10 ? 14 : 20;
    drawPanel(ctx, x - 4, y - slotPad, width + 8, height + slotPad + 4, {
      fillStyle: "rgba(8, 10, 14, 0.45)",
      borderWidth: 1,
      cornerAccent: false,
    });

    drawProgressBar(ctx, x, y, width, height, progress, {
      trackColor: "#17243a",
      fillColor: progress >= 1 ? UITheme.colors.success : UITheme.colors.accent,
      label: "",
    });

    ctx.font = UITheme.fonts.hudSmall;
    ctx.fillStyle = UITheme.colors.textMuted;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(label, x + width / 2, y - 4);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
  }

  drawLevelUp(choices, input = null) {
    this.layoutUpgradeChoiceCards(choices);

    const ctx = this.context;
    const basePanelX = this.width / 2 - 650;
    const basePanelY = this.height / 2 - 300;
    const ease = 1 - (1 - this.levelUpAnim) ** 3;
    const panelX = basePanelX;
    const panelY = basePanelY + (1 - ease) * 72;
    const panelAlpha = 0.55 + ease * 0.45;

    ctx.save();
    ctx.globalAlpha = panelAlpha;
    ctx.fillStyle = UITheme.colors.overlay;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.globalAlpha = 1;

    drawPanel(ctx, panelX, panelY, 1300, 600, {
      fillStyle: UITheme.colors.panelBg,
      borderColor: UITheme.colors.border,
      borderWidth: 3,
      radius: 14,
    });

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = UITheme.fonts.title;
    drawTextShadow(ctx, "INSIGHT GAINED", this.width / 2, panelY + 42, {
      fillStyle: UITheme.colors.textPrimary,
      align: "center",
    });

    ctx.font = UITheme.fonts.body;
    ctx.fillStyle = UITheme.colors.textSecondary;
    ctx.fillText("Choose one insight", this.width / 2, panelY + 112);

    choices.forEach((choice, index) => {
      const card = this.upgradeChoiceCards[index];
      const cardEase = Math.min(1, Math.max(0, this.levelUpAnim - index * 0.08) * 1.35);
      const cardLift = (1 - (1 - cardEase) ** 2) * 18;
      const hovered = input?.isMouseOver(card) ?? false;
      const hoverLift = hovered ? 10 : 0;

      ctx.save();
      ctx.translate(0, -cardLift - hoverLift);
      this.drawUpgradeCard(choice, card, index, cardEase, hovered);
      ctx.restore();
    });

    ctx.restore();
  }

  layoutUpgradeChoiceCards(choices) {
    const panelX = this.width / 2 - 650;
    const panelY = this.height / 2 - 300;
    const cardWidth = 390;
    const cardHeight = 360;
    const gap = 34;

    this.upgradeChoiceCards = choices.map((_, index) => ({
      x: panelX + 34 + index * (cardWidth + gap),
      y: panelY + 170,
      width: cardWidth,
      height: cardHeight,
    }));
  }

  drawUpgradeCard(choice, card, index, reveal = 1, hovered = false) {
    const ctx = this.context;
    const rankText = getUpgradeRankText(choice);
    const categoryText = getUpgradeCategoryText(choice);
    const accentColor = getUpgradeAccentColor(choice);
    const isEvolution =
      choice.type === "buildEvolution" || choice.type === "buildEvolutionUpgrade";
    const isSpecial =
      choice.type === "trait" ||
      choice.type === "synergy" ||
      isEvolution;
    const scale = 0.92 + reveal * 0.08;

    ctx.save();
    ctx.translate(card.x + card.width / 2, card.y + card.height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-(card.x + card.width / 2), -(card.y + card.height / 2));

    if (isEvolution) {
      ctx.shadowColor = accentColor;
      ctx.shadowBlur = 22;
    }

    drawPanel(ctx, card.x, card.y, card.width, card.height, {
      fillStyle: hovered ? "rgba(20, 24, 32, 0.96)" : UITheme.colors.panelBgLight,
      borderColor: accentColor,
      borderWidth: isEvolution ? 4 : isSpecial ? 3 : 2,
      radius: 12,
    });

    ctx.shadowBlur = 0;

    if (isEvolution) {
      ctx.strokeStyle = `${accentColor}55`;
      ctx.lineWidth = 2;
      ctx.strokeRect(card.x + 8, card.y + 8, card.width - 16, card.height - 16);
    }

    ctx.fillStyle = UITheme.colors.buttonInner;
    ctx.fillRect(card.x + 18, card.y + 18, 58, 58);
    ctx.strokeStyle = UITheme.colors.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(card.x + 18, card.y + 18, 58, 58);

    ctx.textAlign = "center";
    ctx.font = choice.icon ? "28px serif" : UITheme.fonts.heading;
    drawTextShadow(ctx, choice.icon ?? String(index + 1), card.x + 47, card.y + choice.icon ? 20 : 24, {
      fillStyle: UITheme.colors.textPrimary,
      align: "center",
    });

    ctx.textAlign = "left";
    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = isSpecial ? accentColor : UITheme.colors.textMuted;
    ctx.fillText(categoryText, card.x + 96, card.y + 22);

    ctx.fillStyle = UITheme.colors.textPrimary;
    ctx.font = UITheme.fonts.subheading;
    this.drawWrappedText(choice.name, card.x + 96, card.y + 44, card.width - 118, 28, 2);

    ctx.fillStyle = UITheme.colors.textSecondary;
    ctx.font = UITheme.fonts.body;
    this.drawWrappedText(choice.description, card.x + 30, card.y + 126, card.width - 60, 26, 3);

    const familyTags = formatBuildFamilyTags(
      choice.buildFamilies ?? getBuildFamiliesForChoice(choice),
    );
    ctx.fillStyle = UITheme.colors.textMuted;
    ctx.font = UITheme.fonts.bodySmall;
    ctx.fillText(`Tags: ${familyTags}`, card.x + 30, card.y + 200);

    if (choice.requirementsText) {
      ctx.fillStyle = UITheme.colors.accentBright;
      ctx.font = UITheme.fonts.bodySmall;
      ctx.fillText(`Req: ${choice.requirementsText}`, card.x + 30, card.y + 218);
    }

    if (choice.nextRankPreview) {
      ctx.fillStyle = UITheme.colors.accentBright;
      ctx.font = UITheme.fonts.bodySmall;
      this.drawWrappedText(
        choice.nextRankPreview,
        card.x + 30,
        card.y + (choice.requirementsText ? 238 : 224),
        card.width - 60,
        22,
        2,
      );
    }

    ctx.fillStyle = UITheme.colors.accent;
    ctx.font = UITheme.fonts.bodySmall;
    this.drawWrappedText(
      rankText,
      card.x + 30,
      card.y + (choice.requirementsText ? 310 : 296),
      card.width - 60,
      22,
      2,
    );
    ctx.textAlign = "center";
    ctx.restore();
  }

  drawWrappedText(text, x, y, maxWidth, lineHeight, maxLines = 8) {
    wrapThemeText(this.context, text, x, y, maxWidth, lineHeight, maxLines);
  }

  getClickedUpgradeChoice(input) {
    for (let index = 0; index < this.upgradeChoiceCards.length; index += 1) {
      if (input.consumeUiClick(this.upgradeChoiceCards[index])) {
        return index;
      }
    }

    return -1;
  }

  consumeChestContinueClick(input) {
    if (!this.chestContinueButton || !input.consumeClick()) {
      return false;
    }

    return input.isMouseOver(this.chestContinueButton);
  }

  drawMerchantShop(offers = [], game = null, input = null) {
    if (!offers?.length) {
      return;
    }

    const coins = game?.coins ?? 0;
    this.layoutMerchantChoiceCards(offers);
    const ctx = this.context;

    ctx.save();
    ctx.fillStyle = "rgba(5, 6, 9, 0.78)";
    ctx.fillRect(0, 0, this.width, this.height);

    const panelX = this.width / 2 - 650;
    const panelY = this.height / 2 - 300;

    drawPanel(ctx, panelX, panelY, 1300, 600, {
      fillStyle: UITheme.colors.panelBg,
      borderColor: "#ffe09a",
      borderWidth: 3,
      radius: 14,
    });

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = UITheme.fonts.title;
    drawTextOutline(ctx, "Whiskers the Wandering Merchant", this.width / 2, panelY + 36, {
      fillStyle: "#ffe09a",
      align: "center",
    });

    ctx.font = UITheme.fonts.body;
    ctx.fillStyle = UITheme.colors.textSecondary;
    ctx.fillText("Trade memory coins for curios", this.width / 2, panelY + 96);
    ctx.fillStyle = UITheme.colors.accent;
    ctx.fillText(`${GameIdentity.memoryCoinLabel}: ${coins}`, this.width / 2, panelY + 124);

    offers.forEach((offer, index) => {
      const card = this.merchantChoiceCards[index];
      const affordable =
        !offer.purchased && canAffordOffer(game, offer.cost) && canPurchaseOffer(game, offer);
      const hovered = affordable && (input?.isMouseOver(card) ?? false);
      this.drawOfferCard(offer, card, index, hovered, affordable, offer.purchased);
    });

    const skip = this.merchantSkipButton;
    drawThemeButton(ctx, skip, {
      hovered: input?.isMouseOver(skip) ?? false,
      fontStyle: UITheme.fonts.button,
    });

    ctx.restore();
  }

  drawShrineChoice(blessings = [], input = null) {
    if (!blessings?.length) {
      return;
    }

    this.layoutShrineChoiceCards(blessings);
    const ctx = this.context;

    ctx.save();
    ctx.fillStyle = "rgba(5, 6, 9, 0.78)";
    ctx.fillRect(0, 0, this.width, this.height);

    const panelX = this.width / 2 - 650;
    const panelY = this.height / 2 - 300;

    drawPanel(ctx, panelX, panelY, 1300, 600, {
      fillStyle: UITheme.colors.panelBg,
      borderColor: "#b06cff",
      borderWidth: 3,
      radius: 14,
    });

    ctx.textAlign = "center";
    ctx.font = UITheme.fonts.title;
    drawTextOutline(ctx, "Ancient Shrine", this.width / 2, panelY + 36, {
      fillStyle: "#b06cff",
      align: "center",
    });

    ctx.font = UITheme.fonts.body;
    ctx.fillStyle = UITheme.colors.textSecondary;
    ctx.fillText("Choose one blessing — or walk away", this.width / 2, panelY + 100);

    blessings.forEach((blessing, index) => {
      const card = this.shrineChoiceCards[index];
      const hovered = input?.isMouseOver(card) ?? false;
      this.drawBlessingCard(blessing, card, index, hovered);
    });

    const skip = this.shrineSkipButton;
    drawThemeButton(ctx, skip, {
      hovered: input?.isMouseOver(skip) ?? false,
      fontStyle: UITheme.fonts.button,
    });

    ctx.restore();
  }

  drawClanEncounter(encounterView, dialogueTime = 0, input = null) {
    if (!encounterView?.choices?.length) {
      return;
    }

    this.layoutClanEncounterCards(encounterView.choices);
    const ctx = this.context;
    const accent = encounterView.clanColor ?? "#ffe09a";
    const charsPerSecond = GameConfig.clanEncounters?.dialogueCharsPerSecond ?? 42;
    const revealedChars = Math.min(
      encounterView.dialogue.length,
      Math.floor(dialogueTime * charsPerSecond),
    );
    const dialogueText = encounterView.dialogue.slice(0, revealedChars);
    const dialogueDone = revealedChars >= encounterView.dialogue.length;

    ctx.save();
    ctx.fillStyle = "rgba(5, 6, 9, 0.82)";
    ctx.fillRect(0, 0, this.width, this.height);

    const panelX = this.width / 2 - 650;
    const panelY = this.height / 2 - 320;
    const panelWidth = 1300;
    const panelHeight = 660;

    drawPanel(ctx, panelX, panelY, panelWidth, panelHeight, {
      fillStyle: UITheme.colors.panelBg,
      borderColor: accent,
      borderWidth: 4,
      radius: 14,
    });

    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.18;
    ctx.fillRect(panelX + 24, panelY + 24, panelWidth - 48, 56);
    ctx.globalAlpha = 1;

    const portraitX = panelX + 90;
    const portraitY = panelY + 110;
    ctx.beginPath();
    ctx.arc(portraitX, portraitY, 54, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = accent;
    ctx.stroke();
    ctx.font = UITheme.fonts.titleSmall;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    drawTextOutline(ctx, encounterView.clanIcon ?? "✦", portraitX, portraitY, {
      fillStyle: accent,
      align: "center",
      baseline: "middle",
    });

    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.font = UITheme.fonts.heading;
    drawTextShadow(ctx, encounterView.leaderName ?? "Clan Leader", panelX + 170, panelY + 88, {
      fillStyle: UITheme.colors.textPrimary,
    });
    ctx.font = UITheme.fonts.body;
    ctx.fillStyle = accent;
    ctx.fillText(encounterView.clanName ?? "", panelX + 170, panelY + 124);

    ctx.textAlign = "center";
    ctx.font = UITheme.fonts.titleSmall;
    drawTextOutline(ctx, encounterView.title ?? "Clan Encounter", this.width / 2, panelY + 36, {
      fillStyle: accent,
      align: "center",
    });

    ctx.font = UITheme.fonts.body;
    ctx.fillStyle = UITheme.colors.textSecondary;
    ctx.textAlign = "left";
    this.drawWrappedText(
      dialogueText + (dialogueDone ? "" : "▌"),
      panelX + 170,
      panelY + 168,
      panelWidth - 220,
      26,
      4,
    );

    if (dialogueDone) {
      encounterView.choices.forEach((choice, index) => {
        const card = this.clanEncounterChoiceCards[index];
        const hovered = input?.isMouseOver(card) ?? false;
        this.drawClanEncounterChoiceCard(choice, card, index, hovered, accent);
      });
    }

    ctx.textAlign = "center";
    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = UITheme.colors.textMuted;
    ctx.fillText(
      dialogueDone ? "Choose your response" : "Listen to the clan leader...",
      this.width / 2,
      panelY + panelHeight - 24,
    );

    ctx.restore();
  }

  layoutClanEncounterCards(choices) {
    const panelX = this.width / 2 - 650;
    const panelY = this.height / 2 - 320;
    const cardWidth = 390;
    const cardHeight = 250;
    const gap = 34;

    this.clanEncounterChoiceCards = choices.map((_, index) => ({
      x: panelX + 34 + index * (cardWidth + gap),
      y: panelY + 300,
      width: cardWidth,
      height: cardHeight,
    }));
  }

  drawClanEncounterChoiceCard(choice, card, index, hovered, accent) {
    const ctx = this.context;

    drawPanel(ctx, card.x, card.y, card.width, card.height, {
      fillStyle: hovered ? "rgba(20, 24, 32, 0.96)" : UITheme.colors.panelBgLight,
      borderColor: hovered ? accent : UITheme.colors.borderSoft,
      borderWidth: hovered ? 3 : 2,
      radius: 12,
    });

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = accent;
    ctx.fillText(`${index + 1}`, card.x + 18, card.y + 16);
    ctx.font = UITheme.fonts.subheading;
    ctx.fillStyle = UITheme.colors.textPrimary;
    ctx.fillText(choice.label, card.x + 40, card.y + 12);
    ctx.font = UITheme.fonts.bodySmall;
    ctx.fillStyle = UITheme.colors.textSecondary;
    this.drawWrappedText(choice.description, card.x + 20, card.y + 56, card.width - 40, 22, 4);

    const preview = summarizeChoiceEffects(choice);
    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = UITheme.colors.textMuted;
    this.drawWrappedText(preview, card.x + 20, card.y + card.height - 72, card.width - 40, 18, 2);
  }

  getClickedClanEncounterChoice(input) {
    for (let index = 0; index < this.clanEncounterChoiceCards.length; index += 1) {
      if (input.consumeUiClick(this.clanEncounterChoiceCards[index])) {
        return index;
      }
    }

    return -1;
  }

  drawRescueChoice(eventView, dialogueTime = 0, input = null) {
    if (!eventView) {
      return;
    }

    this.layoutRescueChoiceCards();
    const ctx = this.context;
    const accent = eventView.clanColor ?? "#ffe09a";
    const charsPerSecond = GameConfig.clanEncounters?.dialogueCharsPerSecond ?? 42;
    const revealedChars = Math.min(eventView.dialogue.length, Math.floor(dialogueTime * charsPerSecond));
    const dialogueText = eventView.dialogue.slice(0, revealedChars);
    const dialogueDone = revealedChars >= eventView.dialogue.length;

    ctx.save();
    ctx.fillStyle = "rgba(5, 6, 9, 0.82)";
    ctx.fillRect(0, 0, this.width, this.height);

    const panelX = this.width / 2 - 520;
    const panelY = this.height / 2 - 280;
    const panelWidth = 1040;
    const panelHeight = 560;

    drawPanel(ctx, panelX, panelY, panelWidth, panelHeight, {
      fillStyle: UITheme.colors.panelBg,
      borderColor: accent,
      borderWidth: 4,
      radius: 14,
    });

    ctx.textAlign = "center";
    ctx.font = UITheme.fonts.titleSmall;
    drawTextOutline(ctx, eventView.title ?? "Cat Rescue", this.width / 2, panelY + 36, {
      fillStyle: accent,
      align: "center",
    });

    ctx.font = UITheme.fonts.body;
    ctx.fillStyle = UITheme.colors.textSecondary;
    ctx.fillText(eventView.subtitle ?? "", this.width / 2, panelY + 72);

    const portraitX = panelX + 90;
    const portraitY = panelY + 130;
    ctx.beginPath();
    ctx.arc(portraitX, portraitY, 54, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = accent;
    ctx.stroke();
    ctx.font = UITheme.fonts.titleSmall;
    ctx.fillStyle = accent;
    ctx.fillText("🐾", portraitX, portraitY + 4);

    ctx.textAlign = "left";
    ctx.font = UITheme.fonts.subheading;
    ctx.fillStyle = UITheme.colors.textPrimary;
    const catName = eventView.cat?.name ?? "Unknown Cat";
    ctx.fillText(catName, panelX + 170, panelY + 118);
    ctx.font = UITheme.fonts.bodySmall;
    ctx.fillStyle = UITheme.colors.textMuted;
    ctx.fillText(
      `${eventView.clanName ?? ""} · ${eventView.cat?.bonusLabel ?? ""}`,
      panelX + 170,
      panelY + 142,
    );

    ctx.font = UITheme.fonts.body;
    ctx.fillStyle = UITheme.colors.textSecondary;
    this.drawWrappedText(
      dialogueText + (dialogueDone ? "" : "▌"),
      panelX + 48,
      panelY + 200,
      panelWidth - 96,
      26,
      5,
    );

    if (dialogueDone) {
      const choices = [
        { label: eventView.rescueLabel ?? "Rescue", description: `Bring ${catName} safely back to the den.` },
        { label: eventView.leaveLabel ?? "Leave", description: "Continue the patrol without intervening." },
      ];

      choices.forEach((choice, index) => {
        const card = this.rescueChoiceCards[index];
        const hovered = input?.isMouseOver(card) ?? false;
        this.drawRescueChoiceCard(choice, card, index, hovered, accent);
      });
    }

    ctx.textAlign = "center";
    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = UITheme.colors.textMuted;
    ctx.fillText(
      dialogueDone ? "Choose your response (1 / 2)" : "Listen to the plea for help...",
      this.width / 2,
      panelY + panelHeight - 24,
    );

    ctx.restore();
  }

  layoutRescueChoiceCards() {
    const panelX = this.width / 2 - 520;
    const panelY = this.height / 2 - 280;
    const cardWidth = 460;
    const cardHeight = 120;
    const gap = 24;

    this.rescueChoiceCards = [0, 1].map((index) => ({
      x: panelX + 48 + index * (cardWidth + gap),
      y: panelY + 380,
      width: cardWidth,
      height: cardHeight,
    }));
  }

  drawRescueChoiceCard(choice, card, index, hovered, accent) {
    const ctx = this.context;

    drawPanel(ctx, card.x, card.y, card.width, card.height, {
      fillStyle: hovered ? "rgba(20, 24, 32, 0.96)" : UITheme.colors.panelBgLight,
      borderColor: hovered ? accent : UITheme.colors.borderSoft,
      borderWidth: hovered ? 3 : 2,
      radius: 12,
    });

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = accent;
    ctx.fillText(`${index + 1}`, card.x + 18, card.y + 16);
    ctx.font = UITheme.fonts.subheading;
    ctx.fillStyle = UITheme.colors.textPrimary;
    ctx.fillText(choice.label, card.x + 40, card.y + 12);
    ctx.font = UITheme.fonts.bodySmall;
    ctx.fillStyle = UITheme.colors.textSecondary;
    this.drawWrappedText(choice.description, card.x + 20, card.y + 48, card.width - 40, 22, 2);
  }

  getClickedRescueChoice(input) {
    for (let index = 0; index < this.rescueChoiceCards.length; index += 1) {
      if (input.consumeUiClick(this.rescueChoiceCards[index])) {
        return index;
      }
    }

    return -1;
  }

  layoutMerchantChoiceCards(offers) {
    const panelX = this.width / 2 - 650;
    const panelY = this.height / 2 - 300;
    const cardWidth = 390;
    const cardHeight = 340;
    const gap = 34;

    this.merchantChoiceCards = offers.map((_, index) => ({
      x: panelX + 34 + index * (cardWidth + gap),
      y: panelY + 160,
      width: cardWidth,
      height: cardHeight,
    }));

    this.merchantSkipButton = {
      x: this.width / 2 - 180,
      y: panelY + 520,
      width: 360,
      height: 56,
      label: "LEAVE SHOP",
    };
  }

  layoutShrineChoiceCards(blessings) {
    const panelX = this.width / 2 - 650;
    const panelY = this.height / 2 - 300;
    const cardWidth = 390;
    const cardHeight = 360;
    const gap = 34;

    this.shrineChoiceCards = blessings.map((_, index) => ({
      x: panelX + 34 + index * (cardWidth + gap),
      y: panelY + 150,
      width: cardWidth,
      height: cardHeight,
    }));

    this.shrineSkipButton = {
      x: this.width / 2 - 180,
      y: panelY + 530,
      width: 360,
      height: 56,
      label: "WALK AWAY",
    };
  }

  drawOfferCard(offer, card, index, hovered, affordable, purchased) {
    const ctx = this.context;
    const accent = getRarityColor(offer.rarity ?? "common");

    drawPanel(ctx, card.x, card.y, card.width, card.height, {
      fillStyle: hovered ? "rgba(20, 24, 32, 0.96)" : UITheme.colors.panelBgLight,
      borderColor: purchased ? UITheme.colors.textMuted : accent,
      borderWidth: 2,
      radius: 12,
    });

    ctx.textAlign = "left";
    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = accent;
    ctx.fillText(String(offer.rarity ?? "common").toUpperCase(), card.x + 20, card.y + 16);
    ctx.font = UITheme.fonts.heading;
    ctx.fillStyle = UITheme.colors.textPrimary;
    ctx.fillText(`${offer.icon ?? "★"} ${offer.name}`, card.x + 20, card.y + 42);
    ctx.font = UITheme.fonts.bodySmall;
    ctx.fillStyle = UITheme.colors.textSecondary;
    this.drawWrappedText(enrichOfferDescription(offer), card.x + 20, card.y + 88, card.width - 40, 22, 4);
    ctx.font = UITheme.fonts.subheading;
    ctx.fillStyle = affordable ? UITheme.colors.accent : UITheme.colors.textMuted;
    ctx.fillText(`${offer.cost} ${GameIdentity.memoryCoinLabel}`, card.x + 20, card.y + card.height - 52);
    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = purchased
      ? UITheme.colors.success
      : affordable
        ? UITheme.colors.textPrimary
        : UITheme.colors.textMuted;
    ctx.fillText(
      purchased ? "PURCHASED" : affordable ? `CLICK TO BUY (${index + 1})` : "CANNOT AFFORD",
      card.x + 20,
      card.y + card.height - 28,
    );
  }

  drawBlessingCard(blessing, card, index, hovered) {
    const ctx = this.context;
    const accent = getRarityColor(blessing.rarity ?? "rare");

    drawPanel(ctx, card.x, card.y, card.width, card.height, {
      fillStyle: hovered ? "rgba(20, 24, 32, 0.96)" : UITheme.colors.panelBgLight,
      borderColor: accent,
      borderWidth: 2,
      radius: 12,
    });

    ctx.textAlign = "left";
    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = accent;
    ctx.fillText(String(blessing.rarity ?? "rare").toUpperCase(), card.x + 20, card.y + 16);
    ctx.font = UITheme.fonts.heading;
    ctx.fillStyle = UITheme.colors.textPrimary;
    ctx.fillText(`${blessing.icon ?? "✦"} ${blessing.name}`, card.x + 20, card.y + 42);
    ctx.font = UITheme.fonts.bodySmall;
    ctx.fillStyle = UITheme.colors.accentBright;
    ctx.fillText(blessing.description, card.x + 20, card.y + 88);
    ctx.fillStyle = "#ff8a7a";
    this.drawWrappedText(`Risk: ${blessing.risk}`, card.x + 20, card.y + 150, card.width - 40, 22, 3);
    ctx.font = UITheme.fonts.label;
    ctx.fillStyle = UITheme.colors.textPrimary;
    ctx.fillText(`CHOOSE (${index + 1})`, card.x + 20, card.y + card.height - 28);
  }

  getClickedMerchantChoice(input) {
    for (let index = 0; index < this.merchantChoiceCards.length; index += 1) {
      if (input.consumeUiClick(this.merchantChoiceCards[index])) {
        return index;
      }
    }

    return -1;
  }

  getClickedShrineChoice(input) {
    for (let index = 0; index < this.shrineChoiceCards.length; index += 1) {
      if (input.consumeUiClick(this.shrineChoiceCards[index])) {
        return index;
      }
    }

    return -1;
  }

  consumeMerchantSkipClick(input) {
    if (!this.merchantSkipButton || !input.consumeClick()) {
      return false;
    }

    return input.isMouseOver(this.merchantSkipButton);
  }

  consumeShrineSkipClick(input) {
    if (!this.shrineSkipButton || !input.consumeClick()) {
      return false;
    }

    return input.isMouseOver(this.shrineSkipButton);
  }

  drawChestReward(bundle, animation) {
    if (!bundle?.rewards?.length || !animation) {
      return;
    }

    const reward = bundle.rewards[bundle.revealIndex] ?? bundle.rewards[0];
    const tierDef = bundle.tierDef;
    const ctx = this.context;
    const animationConfig = GameConfig.chests.animation;
    const animScale = tierDef?.animationScale ?? 1;
    const time = animation.time;
    const centerX = this.width / 2;
    const centerY = this.height / 2 - 40;
    const inShake = time < animationConfig.shakeDuration;
    const inBurst =
      time >= animationConfig.shakeDuration &&
      time < animationConfig.shakeDuration + animationConfig.burstDuration;
    const inReveal = time >= animationConfig.revealDelay;
    const accent = reward.accent ?? tierDef?.color ?? "#ffd27e";
    const totalRewards = bundle.rewards.length;
    const rewardIndex = bundle.revealIndex + 1;
    const isEpicReward = reward.isEvolution || reward.isLegendary || reward.type === "buildEvolution";

    ctx.save();
    ctx.fillStyle = "rgba(5, 6, 9, 0.72)";
    ctx.fillRect(0, 0, this.width, this.height);

    if (inBurst || inReveal) {
      const burstProgress = inReveal
        ? 1
        : (time - animationConfig.shakeDuration) / animationConfig.burstDuration;
      const radius = (120 + burstProgress * (isEpicReward ? 560 : 420)) * animScale;
      const alpha = inReveal ? (isEpicReward ? 0.34 : 0.22) : 0.55 * (1 - burstProgress * 0.35);
      const burst = ctx.createRadialGradient(centerX, centerY + 40, 20, centerX, centerY + 40, radius);

      if (isEpicReward) {
        burst.addColorStop(0, `rgba(255, 244, 220, ${alpha})`);
        burst.addColorStop(0.25, `rgba(185, 140, 255, ${alpha * 0.85})`);
        burst.addColorStop(0.55, `rgba(255, 207, 115, ${alpha * 0.65})`);
        burst.addColorStop(1, "rgba(255, 140, 72, 0)");
      } else {
        burst.addColorStop(0, `rgba(255, 244, 220, ${alpha})`);
        burst.addColorStop(0.35, `rgba(255, 207, 115, ${alpha * 0.75})`);
        burst.addColorStop(1, "rgba(255, 140, 72, 0)");
      }

      ctx.fillStyle = burst;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    const shakeX = inShake ? Math.sin(time * 48) * (8 + time * 10) : 0;
    const shakeY = inShake ? Math.cos(time * 62) * (4 + time * 6) : 0;
    const chestWidth = 180 * animScale;
    const chestHeight = 150 * animScale;
    const chestX = centerX - chestWidth / 2 + shakeX;
    const chestY = centerY - chestHeight / 2 + 40 + shakeY;

    ctx.fillStyle = "#6b3f22";
    ctx.fillRect(chestX, chestY + 52, chestWidth, 72);
    ctx.fillStyle = "#8f5528";
    ctx.fillRect(chestX, chestY + 52, chestWidth, 18);
    ctx.fillStyle = inReveal ? accent : tierDef?.color ?? "#ffd27e";
    ctx.fillRect(chestX - 8, chestY + 18, chestWidth + 16, 44);
    ctx.strokeStyle = "#fff4dc";
    ctx.lineWidth = 5;
    ctx.strokeRect(chestX - 8, chestY + 18, chestWidth + 16, 44);
    ctx.fillStyle = "#fff4dc";
    ctx.beginPath();
    ctx.arc(centerX + shakeX, chestY + 40 + shakeY, 14 * animScale, 0, Math.PI * 2);
    ctx.fill();

    if (inReveal) {
      const panelX = centerX - 420;
      const panelY = centerY - 260;
      const panelWidth = 840;
      const panelHeight = isEpicReward ? 560 : 520;

      drawPanel(ctx, panelX, panelY, panelWidth, panelHeight, {
        fillStyle: isEpicReward ? "rgba(18, 12, 28, 0.97)" : UITheme.colors.panelBg,
        borderColor: accent,
        borderWidth: isEpicReward ? 4 : 3,
      });

      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.font = UITheme.fonts.label;
      ctx.fillStyle = getRarityColor(reward.rarity ?? tierDef?.rarity ?? "common");
      ctx.fillText(
        totalRewards > 1
          ? `${tierDef?.name ?? "Chest"} · Reward ${rewardIndex}/${totalRewards}`
          : tierDef?.name ?? "Chest",
        centerX,
        panelY + 18,
      );

      const headlineText = reward.isEvolution
        ? "TALE REWRITTEN!"
        : reward.isLegendary
          ? "LEGEND AWAKENS!"
          : reward.type === "buildEvolution"
            ? "RELIC EVOLUTION!"
            : "CATALOG OPENED!";
      ctx.font = isEpicReward ? UITheme.fonts.title : UITheme.fonts.titleSmall;
      drawTextOutline(ctx, headlineText, centerX, panelY + 36, {
        fillStyle: accent,
        align: "center",
      });

      ctx.font = UITheme.fonts.titleSmall;
      drawTextShadow(ctx, reward.title, centerX, panelY + 112, {
        fillStyle: UITheme.colors.textPrimary,
        align: "center",
      });

      const iconPulse = isEpicReward ? 1 + Math.sin(time * 10) * 0.08 : 1;
      ctx.save();
      ctx.translate(centerX, panelY + 224);
      ctx.scale(iconPulse, iconPulse);
      ctx.font = UITheme.fonts.title;
      drawTextOutline(ctx, reward.icon ?? "★", 0, 0, {
        fillStyle: accent,
        align: "center",
        baseline: "middle",
      });
      ctx.restore();

      ctx.font = UITheme.fonts.titleSmall;
      drawTextShadow(ctx, reward.name, centerX, panelY + (isEpicReward ? 268 : 252), {
        fillStyle: UITheme.colors.textPrimary,
        align: "center",
      });

      ctx.font = UITheme.fonts.heading;
      drawTextShadow(ctx, reward.headline, centerX, panelY + (isEpicReward ? 334 : 316), {
        fillStyle: UITheme.colors.accent,
        align: "center",
      });

      ctx.font = UITheme.fonts.body;
      ctx.fillStyle = UITheme.colors.textSecondary;
      this.drawWrappedText(
        reward.description,
        centerX - 320,
        panelY + (isEpicReward ? 392 : 372),
        640,
        26,
        4,
      );

      const buttonWidth = 520;
      const buttonHeight = 64;
      const buttonX = centerX - buttonWidth / 2;
      const buttonY = panelY + panelHeight - 92;
      const continueLabel =
        bundle.revealIndex < totalRewards - 1
          ? `SPACE OR CLICK — NEXT (${rewardIndex}/${totalRewards})`
          : "SPACE OR CLICK TO CONTINUE";

      this.chestContinueButton = {
        x: buttonX,
        y: buttonY,
        width: buttonWidth,
        height: buttonHeight,
        label: continueLabel,
      };

      drawThemeButton(ctx, this.chestContinueButton, {
        hovered: true,
        fontStyle: UITheme.fonts.button,
      });
    } else {
      this.chestContinueButton = null;
      ctx.textAlign = "center";
      ctx.font = UITheme.fonts.heading;
      drawTextShadow(ctx, "Unfolding catalog...", centerX, centerY + 150, {
        fillStyle: UITheme.colors.textPrimary,
        align: "center",
      });
    }

    ctx.restore();
  }

  consumeGameOverShopClick(input) {
    if (!this.gameOverShopButton || !input.consumeClick()) {
      return false;
    }

    return input.isMouseOver(this.gameOverShopButton);
  }

  consumeGameOverRestartClick(input) {
    if (!this.gameOverRestartButton || !input.consumeClick()) {
      return false;
    }

    return input.isMouseOver(this.gameOverRestartButton);
  }

  consumeGameOverSubmitClick(input) {
    if (!this.gameOverSubmitButton || !input.consumeClick()) {
      return false;
    }

    return input.isMouseOver(this.gameOverSubmitButton);
  }

  consumeGameOverMainMenuClick(input) {
    if (!this.gameOverMainMenuButton || !input.consumeClick()) {
      return false;
    }

    return input.isMouseOver(this.gameOverMainMenuButton);
  }

  drawGameOver(summary, leaderboard = {}) {
    if (!summary) {
      return;
    }

    const ctx = this.context;
    const panelX = this.width / 2 - 520;
    const panelY = 72;
    const panelWidth = 1040;
    const panelHeight = 920;
    const centerX = this.width / 2;

    ctx.save();
    ctx.fillStyle = UITheme.colors.overlay;
    ctx.fillRect(0, 0, this.width, this.height);

    drawPanel(ctx, panelX, panelY, panelWidth, panelHeight, {
      fillStyle: UITheme.colors.panelBg,
      borderColor: UITheme.colors.border,
      borderWidth: 3,
    });

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = UITheme.fonts.title;
    drawTextShadow(ctx, "PATROL ENDED", centerX, panelY + 24, {
      fillStyle: UITheme.colors.textPrimary,
      align: "center",
    });

    const leftX = panelX + 56;
    const rightX = panelX + panelWidth / 2 + 20;
    let rowY = panelY + 108;

    ctx.textAlign = "left";
    ctx.font = UITheme.fonts.subheading;
    ctx.fillStyle = UITheme.colors.accentBright;
    ctx.fillText("Run Results", leftX, rowY);
    rowY += 30;

    const resultLines = [
      ["Run Time", formatTime(summary.survivalTime)],
      ["Floor Reached", summary.floorReached ?? "—"],
      ["Enemies Killed", summary.killCount],
      ["Elites Killed", summary.eliteKills ?? 0],
      ["Bosses Defeated", summary.bossDefeatedCount],
      ["Damage Dealt", summary.damageDealt ?? 0],
      ["Damage Taken", summary.damageTaken ?? 0],
      ["Gold Collected", summary.coinsEarned],
      ["Chests Opened", summary.chestsOpened ?? 0],
      ["Quests Completed", summary.questsCompleted ?? 0],
      ["Clan Encounters", summary.clanEncountersCompleted ?? 0],
      ["Spirit Shards Earned", summary.spiritShardsEarned ?? summary.metaRewards?.spiritShards ?? 0],
      ["Ancient Bones Earned", summary.ancientBonesEarned ?? summary.metaRewards?.ancientBones ?? 0],
      ["Reputation Earned", summary.reputationEarnedTotal ?? 0],
    ];

    ctx.font = UITheme.fonts.bodySmall;

    for (const [label, value] of resultLines) {
      ctx.fillStyle = UITheme.colors.textMuted;
      ctx.fillText(label, leftX, rowY);
      ctx.fillStyle = UITheme.colors.textPrimary;
      ctx.fillText(String(value), leftX + 220, rowY);
      rowY += 24;
    }

    rowY += 8;
    ctx.fillStyle = UITheme.colors.accent;
    ctx.fillText(`Total ${GameIdentity.memoryCoinLabel}: ${summary.totalCoins}`, leftX, rowY);
    rowY += 36;

    ctx.fillStyle = UITheme.colors.textPrimary;
    ctx.font = UITheme.fonts.subheading;
    ctx.fillText("Evolutions Unlocked", leftX, rowY);
    rowY += 28;
    ctx.font = UITheme.fonts.bodySmall;
    ctx.fillStyle = UITheme.colors.textSecondary;

    if ((summary.evolutions ?? []).length === 0) {
      ctx.fillText("None this run", leftX, rowY);
    } else {
      for (const evolutionName of summary.evolutions) {
        ctx.fillText(`• ${evolutionName}`, leftX, rowY);
        rowY += 22;
      }
    }

    // --- Right column: leaderboard ---
    this.drawLeaderboardColumn(rightX, panelY + 108, panelX + panelWidth - 40, leaderboard);

    const buttonY = panelY + panelHeight - 100;
    const buttonWidth = 280;
    const buttonGap = 20;
    const buttonRowWidth = buttonWidth * 3 + buttonGap * 2;
    const buttonStartX = centerX - buttonRowWidth / 2;

    const denButton = {
      x: buttonStartX,
      y: buttonY,
      width: buttonWidth,
      height: 68,
      label: "WARRIOR'S DEN",
    };
    const restartButton = {
      x: buttonStartX + buttonWidth + buttonGap,
      y: buttonY,
      width: buttonWidth,
      height: 68,
      label: "START NEW RUN",
    };
    const mainMenuButton = {
      x: buttonStartX + (buttonWidth + buttonGap) * 2,
      y: buttonY,
      width: buttonWidth,
      height: 68,
      label: "MAIN MENU",
    };

    this.gameOverDenButton = denButton;
    this.gameOverRestartButton = restartButton;
    this.gameOverMainMenuButton = mainMenuButton;
    this.gameOverShopButton = null;

    this.drawSummaryActionButton(denButton, true);
    this.drawSummaryActionButton(restartButton, false);
    this.drawSummaryActionButton(mainMenuButton, false);

    ctx.fillStyle = UITheme.colors.accent;
    ctx.font = UITheme.fonts.bodySmall;
    ctx.textAlign = "center";
    ctx.fillText("Submit your score, then continue or return to the title screen", centerX, panelY + panelHeight - 26);
    ctx.restore();
  }

  drawLeaderboardColumn(x, y, rightEdge, leaderboard) {
    const ctx = this.context;
    const width = rightEdge - x;

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = UITheme.colors.textPrimary;
    ctx.font = UITheme.fonts.heading;
    ctx.fillText("GLOBAL LEADERBOARD", x, y);

    let rowY = y + 44;

    if (!leaderboard.configured) {
      this.gameOverSubmitButton = null;
      ctx.fillStyle = UITheme.colors.textMuted;
      ctx.font = UITheme.fonts.body;
      ctx.fillText("Leaderboard not configured yet", x, rowY);
      return;
    }

    ctx.fillStyle = UITheme.colors.textMuted;
    ctx.font = UITheme.fonts.label;
    ctx.fillText("YOUR NAME", x, rowY);
    rowY += 26;

    const boxWidth = width - 160;
    const boxHeight = 44;
    drawPanel(ctx, x, rowY, boxWidth, boxHeight, {
      fillStyle: UITheme.colors.buttonShadow,
      borderColor: leaderboard.submitted ? "rgba(90, 214, 111, 0.6)" : UITheme.colors.borderSoft,
      borderWidth: 2,
      cornerAccent: false,
    });

    ctx.fillStyle = UITheme.colors.textPrimary;
    ctx.font = UITheme.fonts.body;
    const caret = Math.floor(Date.now() / 500) % 2 === 0 ? "_" : " ";
    const nameText = (leaderboard.name ?? "").toUpperCase();
    ctx.textBaseline = "middle";
    ctx.fillText(`${nameText}${leaderboard.submitted ? "" : caret}`, x + 12, rowY + boxHeight / 2);
    ctx.textBaseline = "top";

    const submitButton = {
      x: x + boxWidth + 12,
      y: rowY,
      width: width - boxWidth - 12,
      height: boxHeight,
      label: leaderboard.submitted ? "DONE" : "SUBMIT",
    };
    this.gameOverSubmitButton = leaderboard.submitted ? null : submitButton;

    if (!leaderboard.submitted) {
      drawThemeButton(ctx, submitButton, {
        hovered: true,
        fontStyle: UITheme.fonts.label,
      });
    } else {
      drawPanel(ctx, submitButton.x, submitButton.y, submitButton.width, submitButton.height, {
        fillStyle: "#3a5044",
        borderWidth: 1,
        cornerAccent: false,
      });
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = UITheme.fonts.label;
      ctx.fillStyle = UITheme.colors.accent;
      ctx.fillText(submitButton.label, submitButton.x + submitButton.width / 2, submitButton.y + submitButton.height / 2);
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
    }

    rowY += boxHeight + 8;

    if (leaderboard.status) {
      ctx.fillStyle = leaderboard.statusError ? UITheme.colors.warning : UITheme.colors.success;
      ctx.font = UITheme.fonts.bodySmall;
      ctx.fillText(leaderboard.status, x, rowY);
    }
    rowY += 30;

    ctx.strokeStyle = UITheme.colors.borderSoft;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, rowY);
    ctx.lineTo(rightEdge, rowY);
    ctx.stroke();
    rowY += 12;

    const entries = leaderboard.entries ?? [];

    if (leaderboard.loading) {
      ctx.fillStyle = UITheme.colors.textMuted;
      ctx.font = UITheme.fonts.body;
      ctx.fillText("Loading...", x, rowY);
      return;
    }

    if (leaderboard.loadError) {
      ctx.fillStyle = UITheme.colors.warning;
      ctx.font = UITheme.fonts.body;
      ctx.fillText("Could not load leaderboard", x, rowY);
      return;
    }

    if (entries.length === 0) {
      ctx.fillStyle = UITheme.colors.textMuted;
      ctx.font = UITheme.fonts.body;
      ctx.fillText("No scores yet. Be the first!", x, rowY);
      return;
    }

    ctx.font = UITheme.fonts.bodySmall;

    entries.slice(0, 10).forEach((entry, index) => {
      const rank = `${index + 1}.`.padEnd(3, " ");
      const name = String(entry.player_name ?? "Player").toUpperCase().slice(0, 12).padEnd(12, " ");
      const time = formatTime(entry.survival_time ?? 0);
      const line = `${rank}${name} ${time}  ${entry.kills ?? 0}k  Lv${entry.final_level ?? 1}`;
      ctx.fillStyle = index === 0 ? UITheme.colors.accent : UITheme.colors.textSecondary;
      ctx.fillText(line, x, rowY);
      rowY += 30;
    });
  }

  drawSummaryLine(x, y, text, color = UITheme.colors.textSecondary) {
    const ctx = this.context;
    ctx.textAlign = "left";
    ctx.fillStyle = color;
    ctx.font = UITheme.fonts.body;
    ctx.fillText(text, x, y);
  }

  drawSummaryActionButton(button, danger = false) {
    drawThemeButton(this.context, button, {
      hovered: false,
      danger,
      fontStyle: UITheme.fonts.button,
    });
  }
}

function getUpgradeRankText(choice) {
  if (choice.rankLabel) {
    return choice.rankLabel;
  }

  if (choice.type === "newWeapon" || choice.type === "newPassive") {
    return "Rank 1";
  }

  if (choice.type === "weaponUpgrade" || choice.type === "passiveUpgrade") {
    if (choice.isInfinite || choice.maxRank == null || choice.maxRank === Number.POSITIVE_INFINITY) {
      return `Rank ${choice.rank + 1}`;
    }

    return `${choice.rank + 1}/${choice.maxRank}`;
  }

  if (choice.type === "fallback") {
    return "Bonus reward";
  }

  if (choice.type === "trait") {
    if (choice.maxRank != null && choice.maxRank <= 1) {
      return choice.tradeoff ? `Trait — ${choice.tradeoff}` : "Run Trait";
    }

    return choice.isInfinite ? `Rank ${(choice.rank ?? 0) + 1}` : `${(choice.rank ?? 0) + 1}/${choice.maxRank}`;
  }

  if (choice.type === "synergy") {
    return "Synergy unlocked!";
  }

  if (choice.type === "buildEvolution") {
    return "Build evolution unlocked!";
  }

  if (choice.type === "buildEvolutionUpgrade") {
    return choice.isInfinite ? `Rank ${(choice.rank ?? 0) + 1}` : `${(choice.rank ?? 0) + 1}/${choice.maxRank}`;
  }

  return "";
}

function getUpgradeCategoryText(choice) {
  if (choice.type === "newWeapon" || choice.type === "weaponUpgrade") {
    return "TOOL";
  }

  if (choice.type === "newPassive" || choice.type === "passiveUpgrade") {
    return "RELIC";
  }

  if (choice.type === "trait") {
    return "TRAIT";
  }

  if (choice.type === "synergy") {
    return "SYNERGY";
  }

  if (choice.type === "buildEvolution" || choice.type === "buildEvolutionUpgrade") {
    return "EVOLUTION";
  }

  return "BONUS";
}

function getUpgradeAccentColor(choice) {
  if (choice.rarity) {
    return getRarityColor(choice.rarity);
  }

  if (choice.color) {
    return choice.color;
  }

  return getRarityColor(choice.type);
}
