import { drawEncounter, drawTreasure, drawMarketNotice, drawArsenal, drawDraft, drawPatrolHeader, drawVitals, draftLayout } from "./PatrolUI.js";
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
    this.skillButton = { x: width/2+177, y: height-104, width:224, height:80 };
    this.questExpanded = false;
    this.questToggleButton = null;
    this.hudLayout = computeInRunHudLayout(width, height);
    this.playerStatusCard = {
      x: this.hudLayout.margin,
      y: this.hudLayout.margin,
      width: this.hudLayout.leftWidth,
      height: HUD_LAYOUT.statusHeight,
    };
    this.showPerfStats = false;
    this.showBalanceDebug = false;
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
    hero, heroId, boss,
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
    worldBossNotification = null,
    worldSimulationHud = null,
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
    balanceDebug = null,
    buildFamilyRows = [],
    evolutionProgress = [],
    questTracker = null,
  }) {
    const ctx = this.context;
    this.hudLayout = computeInRunHudLayout(this.width, this.height);
    this.playerStatusCard.width = this.hudLayout.leftWidth;

    ctx.save();
    ctx.textBaseline = "top";

    drawPatrolHeader(ctx, this.width, wave, survivalTime, boss, worldSimulationHud);
    this.hudLayout.eventY = boss ? 156 : 78;
    this.drawCompactStatsPanel({ killCount, coins });
    this.drawQuestTracker(questTracker);
    drawArsenal(ctx, this.width, weapons, passives);
    drawVitals(ctx, this, {
      hero, heroId,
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
    if (worldBossNotification) {
      this.drawWorldBossNotification(worldBossNotification);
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
    if (balanceDebug) {
      this.drawBalanceDebug(balanceDebug);
    }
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
    const collapsedHeight = 50;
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
        ctx.fillText(truncateText(ctx, quest.name, panelWidth - 24), panelX + 12, panelY + 27);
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
        ctx.fillText(
          truncateText(ctx, `Reward: ${rewardPreview}`, panelWidth - 86),
          panelX + 12,
          rowY + 34,
        );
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

  drawBalanceDebug(snapshot) {
    const ctx = this.context;
    const panelX = this.width - this.hudLayout.margin - Math.round(210 * this.hudLayout.scale);
    const panelY = this.hudLayout.margin + Math.round(170 * this.hudLayout.scale);
    const panelWidth = Math.round(200 * this.hudLayout.scale);
    const line = HUD_LAYOUT.lineLabel;
    const panelHeight = 14 + line * 6;

    drawPanel(ctx, panelX, panelY, panelWidth, panelHeight, {
      fillStyle: "rgba(8, 10, 14, 0.72)",
      borderWidth: 1,
      cornerAccent: false,
    });

    ctx.font = UITheme.fonts.debug;
    ctx.fillStyle = UITheme.colors.debug;
    ctx.fillText("BALANCE", panelX + 10, panelY + 8);
    ctx.fillStyle = UITheme.colors.textMuted;
    let rowY = panelY + 8 + line;
    ctx.fillText(`Time ${snapshot.survivalLabel}`, panelX + 10, rowY);
    rowY += line;
    ctx.fillText(`Enemy HP x${snapshot.enemyHpMultiplier.toFixed(2)}`, panelX + 10, rowY);
    rowY += line;
    ctx.fillText(`XP x${snapshot.xpMultiplier.toFixed(2)}`, panelX + 10, rowY);
    rowY += line;
    ctx.fillText(`Reward x${snapshot.rewardQualityMultiplier.toFixed(2)}`, panelX + 10, rowY);
    rowY += line;
    ctx.fillText(`Dmg x${snapshot.estimatedDamageMultiplier.toFixed(2)}`, panelX + 10, rowY);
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
    if (/merchant|whiskers/i.test([notification?.title,notification?.subtitle,notification?.text].join(" "))) {
      return drawMarketNotice(this, notification, y ?? this.hudLayout.eventY);
    }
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

  drawWorldBossNotification(notification) {
    drawDiscoveryBanner(this.context, this.width, this.height, {
      ...notification,
      yFactor: notification.detail?.includes("coming soon") ? 0.24 : 0.34,
    });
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

  drawLevelUp(choices, input = null, redraw = false) {
    this.layoutUpgradeChoiceCards(choices);
    drawDraft(this.context, this, choices, input, getUpgradeCategoryText, getUpgradeRankText, getUpgradeAccentColor, redraw);
  }

  layoutUpgradeChoiceCards(choices) {
    this.upgradeChoiceCards = draftLayout(this.width, this.height, choices.length);
    this.redrawButtons = this.upgradeChoiceCards.map(c => ({ x:c.x+48, y:c.y+c.height+14, width:c.width-96, height:48 }));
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

  drawMerchantShop(offers = [], game, input = null) {
    if (!offers?.length) return;
    const items = offers.map(offer => {
      const affordable = canAffordOffer(game, offer.cost);
      const disabled = offer.purchased || !canPurchaseOffer(game, offer);
      return {
        ...offer, disabled, description: enrichOfferDescription(offer),
        tag: offer.rarity.toUpperCase(), tint: getRarityColor(offer.rarity),
        note: !affordable ? "Need " + (offer.cost - game.coins) + " more" :
          disabled ? "No eligible upgrade" : "Select to buy",
      };
    });
    const result = drawEncounter(this, items, input, {
      kicker: "W H I S K E R S", title: "Wandering Merchant", merchant: true,
      subtitle: game.coins + " memory coins available", leave: "Leave shop",
    });
    this.merchantChoiceCards = result.cards;
    this.merchantSkipButton = result.skip;
  }

  drawShrineChoice(blessings = [], input = null) {
    if (!blessings?.length) return;
    const items = blessings.map(b => ({
      ...b, tag: "BLESSING", tint: getRarityColor(b.rarity ?? "rare"),
    }));
    const result = drawEncounter(this, items, input, {
      kicker: "A N C I E N T   S H R I N E", title: "Choose a blessing",
      subtitle: "Each blessing comes at a price.", leave: "Walk away",
    });
    this.shrineChoiceCards = result.cards;
    this.shrineSkipButton = result.skip;
  }

  drawDialogue(view, time, input, choices, speaker, title) {
    const length = Math.floor(time * (GameConfig.clanEncounters?.dialogueCharsPerSecond ?? 42));
    const dialogue = view.dialogue ?? "";
    const done = length >= dialogue.length;
    const items = done ? choices.map(c => ({
      ...c, tag: "RESPONSE", tint: view.clanColor, name: c.label,
      note: c.note ?? summarizeChoiceEffects(c),
    })) : [];
    return drawEncounter(this, items, input, {
      title, kicker: speaker, subtitle: dialogue.slice(0, length) + (done ? "" : "▌"),
    }).cards;
  }

  drawClanEncounter(view, time = 0, input = null) {
    if (!view) return;
    this.clanEncounterChoiceCards = this.drawDialogue(view, time, input, view.choices,
      [view.leaderName,view.clanName].filter(Boolean).join("   ·   "), view.title ?? "Clan Encounter");
  }

  getClickedClanEncounterChoice(input) {
    for (let index = 0; index < this.clanEncounterChoiceCards.length; index += 1) {
      if (input.consumeUiClick(this.clanEncounterChoiceCards[index])) {
        return index;
      }
    }

    return -1;
  }

  drawRescueChoice(view, time = 0, input = null) {
    if (!view) return;
    const cat = view.cat?.name ?? "Unknown Cat";
    this.rescueChoiceCards = this.drawDialogue(view, time, input, [
      {artIndex: 3, label: view.rescueLabel ?? "Rescue", description: "Bring " + cat + " safely back to the den.",
        note: view.cat?.bonusLabel ?? "A new friend joins the den"},
      {artIndex: 6, label: view.leaveLabel ?? "Leave", description: "Continue the patrol without intervening.", note: "No change"},
    ], [cat,view.clanName,view.subtitle].filter(Boolean).join("   ·   "), view.title ?? "Cat Rescue");
  }

  getClickedRescueChoice(input) {
    for (let index = 0; index < this.rescueChoiceCards.length; index += 1) {
      if (input.consumeUiClick(this.rescueChoiceCards[index])) {
        return index;
      }
    }

    return -1;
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

  drawChestReward(bundle, animation, input = null) {
    drawTreasure(this, bundle, animation, GameConfig.chests.animation, input);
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
