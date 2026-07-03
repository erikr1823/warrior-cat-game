import { CLAN_IDS, getClanDefinition } from "../config/ClanDefinitions.js";
import { GameIdentity } from "../config/GameIdentity.js";
import { CAMP_BUILDINGS, getCampBuilding } from "../config/CampBuildingDefinitions.js";
import { MAX_ACTIVE_HELPERS } from "../config/RescuedCatDefinitions.js";
import { META_UPGRADE_DEFINITIONS } from "../config/MetaUpgradeDefinitions.js";
import { CharacterSelectSystem } from "./CharacterSelectSystem.js";
import { clamp, formatTime } from "../core/MathUtils.js";
import {
  DenTheme,
  computeDenLayout,
  computeLeaderLayout,
  computeCardGrid,
  getCardPosition,
  drawDenBackground,
  drawContentScrim,
  drawPanel,
  drawCard,
  drawBadge,
  drawProgressBar,
  drawResourceBar,
  drawResourcePill,
  drawTabs,
  drawButton,
  drawSectionHeader,
  drawBuildingHeader,
  drawRankTimeline,
  drawDenTitle,
  wrapText,
  hubFont,
  computeTabButtons,
} from "./WarriorsDenUI.js";

const MERCHANT_STALL_OFFERS = [
  {
    id: "bone_starter_pack",
    name: "Elder's Bone Bundle",
    description: "Trade spirit shards for ancient bones.",
    cost: 80,
    currency: "spiritShards",
    reward: { type: "ancientBones", amount: 2 },
  },
  {
    id: "shard_cache",
    name: "Shard Cache",
    description: "A hidden stash of spirit shards.",
    cost: 1,
    currency: "ancientBones",
    reward: { type: "spiritShards", amount: 60 },
  },
  {
    id: "coin_pouch",
    name: "Memory Coin Pouch",
    description: "Coins gathered by camp apprentices.",
    cost: 40,
    currency: "spiritShards",
    reward: { type: "coins", amount: 35 },
  },
];

export class WarriorsDenSystem {
  constructor(context, width, height) {
    this.context = context;
    this.width = width;
    this.height = height;
    this.activeTab = "overview";
    this.tabButtons = [];
    this.upgradeButtons = [];
    this.metaUpgradeButtons = [];
    this.questButtons = [];
    this.merchantButtons = [];
    this.clanRewardButtons = [];
    this.clanPickerButtons = [];
    this.helperSlotButtons = [];
    this.catMemberButtons = [];
    this.selectedLeaderClanId = "thunderClan";
    this.characterSelect = new CharacterSelectSystem(context, width);
    this.purchaseFlash = { time: 0, label: "" };
    this.scrollOffset = 0;
    this.startRunButton = null;
    this.backButton = null;
    this.mainMenuButton = null;
    this.tabFade = 1;
    this.previousTab = "overview";
    this.maxScrollOffset = 0;
    this.lastContentHeight = 0;
    this.layout = computeDenLayout(width, height);
  }

  reset() {
    this.activeTab = "overview";
    this.previousTab = "overview";
    this.scrollOffset = 0;
    this.purchaseFlash = { time: 0, label: "" };
    this.tabFade = 1;
  }

  update(deltaTime, input, game) {
    this.purchaseFlash.time = Math.max(0, this.purchaseFlash.time - deltaTime);
    this.layout = computeDenLayout(this.width, this.height);

    if (this.activeTab !== this.previousTab) {
      this.tabFade = Math.max(0, this.tabFade - deltaTime * 4);
      if (this.tabFade <= 0) {
        this.previousTab = this.activeTab;
        this.tabFade = 0;
      }
    } else {
      this.tabFade = Math.min(1, this.tabFade + deltaTime * 5);
    }

    const wheelDelta = input.consumeWheelDelta?.() ?? 0;

    if (wheelDelta !== 0) {
      this.scrollOffset = clamp(
        this.scrollOffset + wheelDelta * 0.45,
        0,
        this.maxScrollOffset,
      );
    }

    const saveData = game.saveData;

    this.backButton = { ...this.layout.backButton, label: "← BACK" };
    this.mainMenuButton = { ...this.layout.mainMenuButton, label: "MAIN MENU" };
    this.tabButtons = computeTabButtons(CAMP_BUILDINGS, this.layout);

    if (input.consumeUiClick(this.backButton)) {
      return "back";
    }

    if (this.activeTab !== "overview" && input.consumeUiClick(this.mainMenuButton)) {
      return "mainMenu";
    }

    for (const tab of this.tabButtons) {
      if (input.consumeUiClick(tab)) {
        if (this.activeTab !== tab.id) {
          this.tabFade = 0.3;
        }
        this.activeTab = tab.id;
        this.scrollOffset = 0;
        return "tab";
      }
    }

    if (this.activeTab === "overview") {
      const area = this.getScrolledContentArea("overview");
      const { charLayout, startRunButton } = this.computeOverviewLayout(
        this.context,
        game,
        area.x,
        area.y,
        area.width,
        area.height,
      );
      this.startRunButton = startRunButton;
      const action = this.characterSelect.update(input, saveData, charLayout, game.playableCatSystem);

      if (action === "select") {
        game.saveSystem.save(saveData);
      }

      if (input.consumeUiClick(startRunButton)) {
        return "startRun";
      }

      if (input.wasActionJustPressed()) {
        return "startRun";
      }

      return null;
    }

    if (this.activeTab === "clanMembers") {
      const clanAction = this.handleClanMemberInput(input, game, saveData);

      if (clanAction) {
        return clanAction;
      }
    }

    for (const button of this.upgradeButtons) {
      if (input.consumeUiClick(button) && game.permanentUpgradeSystem.canPurchase(saveData, button.upgradeId)) {
        if (game.permanentUpgradeSystem.purchase(saveData, button.upgradeId, game.saveSystem)) {
          this.purchaseFlash = { time: 1.4, label: `${button.label} upgraded!` };
          game.feedback?.spawnBurst?.(game.width / 2, game.height / 2, "#ffe09a", 12);
        }

        return "purchase";
      }
    }

    for (const button of this.metaUpgradeButtons) {
      if (input.consumeUiClick(button) && game.metaUpgradeSystem.canPurchase(saveData, button.upgradeId)) {
        if (game.metaUpgradeSystem.purchase(saveData, button.upgradeId)) {
          game.saveSystem.save(saveData);
          this.purchaseFlash = { time: 1.4, label: `${button.label} upgraded!` };
        }

        return "purchase";
      }
    }

    for (const button of this.clanRewardButtons) {
      if (input.consumeUiClick(button) && button.canBuy) {
        const getReputation = (clanId) => game.clanReputationSystem.getReputation(clanId);

        if (game.clanRewardSystem.purchase(saveData, button.rewardId, game.saveSystem, getReputation)) {
          this.purchaseFlash = { time: 1.4, label: `${button.label} claimed!` };
          game.feedback?.spawnBurst?.(game.width / 2, game.height / 2, "#ffe09a", 14);
        }

        return "clanReward";
      }
    }

    for (const button of this.clanPickerButtons) {
      if (input.consumeUiClick(button)) {
        this.selectedLeaderClanId = button.clanId;
        return "clanTab";
      }
    }

    for (const button of this.questButtons) {
      if (input.consumeUiClick(button) && button.canClaim) {
        if (game.metaQuestBoard.claimQuest(saveData, button.questId, game.saveSystem)) {
          this.purchaseFlash = { time: 1.4, label: "Quest reward claimed!" };
        }

        return "claimQuest";
      }
    }

    for (const button of this.merchantButtons) {
      if (input.consumeUiClick(button) && button.canBuy) {
        const offer = button.offer;

        if (game.metaCurrencySystem.spend(offer.currency, offer.cost, game.saveSystem)) {
          game.metaCurrencySystem.grantReward(offer.reward, game.saveSystem);
          this.purchaseFlash = { time: 1.4, label: `${offer.name} purchased!` };
        }

        return "merchant";
      }
    }

    return null;
  }

  draw(input, game) {
    const ctx = this.context;
    const saveData = game.saveData;
    const currencies = game.metaCurrencySystem.getAll();
    const building = CAMP_BUILDINGS.find((entry) => entry.id === this.activeTab) ?? CAMP_BUILDINGS[0];
    const layout = this.layout;

    ctx.save();
    drawDenBackground(ctx, this.width, this.height);
    this.drawHeader(ctx, currencies, layout);
    this.tabButtons = drawTabs(ctx, CAMP_BUILDINGS, this.activeTab, input, layout);
    this.drawNavButtons(ctx, input, layout);

    drawContentScrim(ctx, this.width, this.height, layout.contentRect);

    drawPanel(ctx, layout.contentRect, {
      fillStyle: DenTheme.colors.panelFill,
      borderColor: DenTheme.colors.panelBorderBright,
      borderWidth: 2,
      innerGlow: true,
      goldCorners: true,
      doubleBorder: true,
      shadowBlur: 32,
    });

    const pad = layout.contentPad;
    const inner = {
      x: layout.contentRect.x + pad,
      y: layout.contentRect.y + pad,
      width: layout.contentRect.width - pad * 2,
      height: layout.contentRect.height - pad * 2,
    };

    ctx.save();
    ctx.globalAlpha = 0.35 + this.tabFade * 0.65;
    const contentStartY = drawBuildingHeader(ctx, inner.x, inner.y, building);
    const scrollViewport = {
      x: inner.x,
      y: contentStartY,
      width: inner.width,
      height: inner.y + inner.height - contentStartY,
    };

    ctx.save();
    ctx.beginPath();
    ctx.rect(scrollViewport.x, scrollViewport.y, scrollViewport.width, scrollViewport.height);
    ctx.clip();

    const drawY = contentStartY - this.scrollOffset;
    const contentHeight = inner.height - (contentStartY - inner.y);
    this.lastContentHeight = contentHeight;

    switch (this.activeTab) {
      case "overview":
        this.lastContentHeight = this.drawOverview(ctx, input, game, inner.x, drawY, inner.width, contentHeight);
        break;
      case "leadersDen":
        this.lastContentHeight = this.drawLeadersDen(ctx, input, game, inner.x, drawY, inner.width, contentHeight, currencies);
        break;
      case "medicineCatDen":
        this.lastContentHeight = this.drawUpgradeBuilding(ctx, input, game, "medicineCatDen", inner.x, drawY, inner.width, contentHeight);
        break;
      case "trainingHollow":
        this.lastContentHeight = this.drawUpgradeBuilding(ctx, input, game, "trainingHollow", inner.x, drawY, inner.width, contentHeight);
        break;
      case "eldersTree":
        this.lastContentHeight = this.drawEldersTree(ctx, input, game, inner.x, drawY, inner.width, contentHeight);
        break;
      case "discoveryJournal":
        this.lastContentHeight = this.drawDiscoveryJournal(ctx, game, inner.x, drawY, inner.width, contentHeight);
        break;
      case "relicShrine":
        this.lastContentHeight = this.drawRelicShrine(ctx, game, inner.x, drawY, inner.width, contentHeight);
        break;
      case "trophyHall":
        this.lastContentHeight = this.drawTrophyHall(ctx, game, inner.x, drawY, inner.width, contentHeight);
        break;
      case "merchantStall":
        this.lastContentHeight = this.drawMerchantStall(ctx, input, game, inner.x, drawY, inner.width, contentHeight);
        break;
      case "clanMembers":
        this.lastContentHeight = this.drawClanMembers(ctx, input, game, inner.x, drawY, inner.width, contentHeight);
        break;
      default:
        this.lastContentHeight = this.drawOverview(ctx, input, game, inner.x, drawY, inner.width, contentHeight);
        break;
    }

    ctx.restore();
    this.maxScrollOffset = Math.max(0, this.lastContentHeight - scrollViewport.height);
    this.scrollOffset = clamp(this.scrollOffset, 0, this.maxScrollOffset);

    if (this.maxScrollOffset > 8) {
      const trackX = inner.x + inner.width - 8;
      const trackY = scrollViewport.y + 4;
      const trackH = scrollViewport.height - 8;
      const thumbH = Math.max(28, trackH * (scrollViewport.height / this.lastContentHeight));
      const thumbY = trackY + (trackH - thumbH) * (this.scrollOffset / this.maxScrollOffset);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(trackX, trackY, 4, trackH);
      ctx.fillStyle = "rgba(201, 160, 77, 0.55)";
      ctx.fillRect(trackX, thumbY, 4, thumbH);
    }

    ctx.restore();
    this.drawPurchaseFlash(ctx);
    ctx.restore();
  }

  drawHeader(ctx, currencies, layout) {
    drawDenTitle(
      ctx,
      layout.headerCenterX,
      layout.titleY,
      layout.subtitleY,
      GameIdentity.warriorsDenTitle,
      GameIdentity.warriorsDenSubtitle,
    );
    drawResourceBar(ctx, layout.headerCenterX, layout.resourceY, currencies);
  }

  drawNavButtons(ctx, input, layout) {
    this.backButton = { ...layout.backButton, label: "← BACK" };
    this.mainMenuButton = { ...layout.mainMenuButton, label: "MAIN MENU" };

    drawButton(ctx, this.backButton, { hovered: input.isMouseOver(this.backButton), outline: true });

    if (this.activeTab !== "overview") {
      drawButton(ctx, this.mainMenuButton, { hovered: input.isMouseOver(this.mainMenuButton), outline: true });
    }
  }

  getCharacterSelectLayout() {
    const layout = this.layout;
    const pad = layout.contentPad;
    const innerX = layout.contentRect.x + pad;
    const innerY = layout.contentRect.y + pad + 58;
    const innerWidth = layout.contentRect.width - pad * 2;
    return {
      titleY: innerY,
      cardY: innerY + 26,
      showTitle: true,
      sectionTitle: "Choose Your Warrior",
      useDenTheme: true,
      columns: innerWidth >= 720 ? 3 : 2,
      cardHeight: 96,
      cardGap: 8,
      contentWidth: innerWidth,
      contentX: innerX,
    };
  }

  getScrolledContentArea(tabId = this.activeTab) {
    const area = this.getTabContentArea(tabId);

    return {
      ...area,
      y: area.y - this.scrollOffset,
    };
  }

  computeOverviewLayout(ctx, game, x, y, width, height) {
    const footerHeight = 68;
    let rowY = y;

    ctx.font = DenTheme.fonts.cardBody;
    rowY = wrapText(
      ctx,
      "The clan grows stronger with every patrol. Train, trade, and prepare before the next hunt.",
      x,
      rowY,
      width,
      16,
      2,
    ) + 8;

    const baseLayout = this.getCharacterSelectLayout();
    const charLayout = {
      ...baseLayout,
      contentX: x,
      contentWidth: width,
      cardY: rowY,
      titleY: rowY - 22,
    };

    const entries = game.playableCatSystem.getDisplayEntries(game.saveData);
    this.characterSelect.buildCharacterButtons(entries, charLayout);

    const statsY = charLayout.cardY + this.characterSelect.lastGridHeight + 10;
    const buttonY = y + height - footerHeight;
    const startRunButton = {
      x: x + width / 2 - 170,
      y: buttonY,
      width: 340,
      height: 42,
      label: "Begin Patrol",
    };

    return {
      charLayout,
      startRunButton,
      contentHeight: Math.max(statsY + 24, buttonY + 64) - y,
    };
  }

  drawOverview(ctx, input, game, x, y, width, height) {
    const { charLayout, startRunButton, contentHeight } = this.computeOverviewLayout(ctx, game, x, y, width, height);

    let rowY = y;
    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = DenTheme.colors.textSecondary;
    rowY = wrapText(
      ctx,
      "The clan grows stronger with every patrol. Train, trade, and prepare before the next hunt.",
      x,
      rowY,
      width,
      16,
      2,
    ) + 8;

    this.characterSelect.draw(input, game.saveData, { ...charLayout, cardY: rowY, titleY: rowY - 22 }, game.playableCatSystem);

    const statsY = rowY + this.characterSelect.lastGridHeight + 10;
    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = DenTheme.colors.textMuted;
    ctx.fillText(
      `Patrols: ${game.saveData.campStats?.totalRuns ?? 0}   ·   Bosses: ${game.saveData.campStats?.totalBossesDefeated ?? 0}   ·   Kills: ${game.saveData.campStats?.totalKills ?? 0}`,
      x,
      statsY,
    );

    this.startRunButton = startRunButton;

    drawButton(ctx, startRunButton, {
      hovered: input.isMouseOver(startRunButton),
      accent: true,
    });

    ctx.textAlign = "center";
    ctx.font = DenTheme.fonts.hint;
    ctx.fillStyle = DenTheme.colors.textMuted;
    ctx.fillText("Press Enter or click to begin patrol", x + width / 2, startRunButton.y + 54);
    ctx.textAlign = "left";

    return contentHeight;
  }

  drawLeadersDen(ctx, input, game, x, y, width, height, currencies) {
    const leaderLayout = computeLeaderLayout(x, y, width, height);
    const getReputation = (clanId) => game.clanReputationSystem.getReputation(clanId);

    this.clanPickerButtons = [];
    this.clanRewardButtons = [];
    this.upgradeButtons = [];

    drawPanel(ctx, leaderLayout.leftCol, {
      fillStyle: DenTheme.colors.panelInner,
      borderColor: DenTheme.colors.divider,
      radius: 8,
      goldCorners: true,
      shadowBlur: 14,
    });

    drawSectionHeader(ctx, leaderLayout.leftCol.x + 10, leaderLayout.leftCol.y + 10, "Clans");

    let clanY = leaderLayout.leftCol.y + 44;
    const clanItemH = 64;

    for (const clanId of CLAN_IDS) {
      const clan = getClanDefinition(clanId);
      const active = clanId === this.selectedLeaderClanId;
      const rep = getReputation(clanId);
      const rankProgress = game.clanReputationSystem.getRankProgress(clanId);
      const itemRect = {
        x: leaderLayout.leftCol.x + 6,
        y: clanY,
        width: leaderLayout.leftCol.width - 12,
        height: clanItemH,
      };

      const hovered = input.isMouseOver(itemRect);

      if (active) {
        ctx.save();
        ctx.shadowColor = DenTheme.colors.orangeGlow;
        ctx.shadowBlur = 14;
      }

      drawPanel(ctx, itemRect, {
        fillStyle: active ? DenTheme.colors.orangeActive : hovered ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.03)",
        borderColor: active ? DenTheme.colors.orange : hovered ? DenTheme.colors.gold : DenTheme.colors.divider,
        borderWidth: active ? 2 : 1,
        radius: 8,
        lift: hovered ? -1 : 0,
        shadowBlur: active ? 16 : 8,
        goldCorners: active,
      });

      if (active) {
        ctx.restore();
      }

      const iconBox = {
        x: itemRect.x + 8,
        y: itemRect.y + 11,
        width: 40,
        height: 40,
      };
      drawPanel(ctx, iconBox, {
        fillStyle: active ? "rgba(0,0,0,0.35)" : "rgba(0,0,0,0.22)",
        borderColor: clan.color,
        borderWidth: 1.5,
        radius: 8,
        shadowBlur: 4,
      });
      ctx.font = hubFont(DenTheme.sizes.clanIconSize, 400, "body");
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = clan.color;
      ctx.fillText(clan.icon, iconBox.x + iconBox.width / 2, iconBox.y + iconBox.height / 2 + 1);
      ctx.textAlign = "left";
      ctx.textBaseline = "top";

      ctx.font = DenTheme.fonts.cardTitle;
      ctx.fillStyle = active ? clan.color : DenTheme.colors.textPrimary;
      ctx.fillText(clan.name, itemRect.x + 56, itemRect.y + 11);
      ctx.font = DenTheme.fonts.cardBody;
      ctx.fillStyle = active ? DenTheme.colors.goldBright : DenTheme.colors.textSecondary;
      const nextRep = rankProgress.next?.minReputation;
      const repLabel = nextRep ? `${rep} / ${nextRep}` : `${rep} rep`;
      ctx.fillText(`${rankProgress.current.name} · ${repLabel}`, itemRect.x + 56, itemRect.y + 31);
      drawProgressBar(ctx, itemRect.x + 56, itemRect.y + 50, itemRect.width - 64, 8, rankProgress.progress, {
        fillColor: clan.color,
        borderColor: "transparent",
      });

      this.clanPickerButtons.push({ ...itemRect, clanId });
      clanY += clanItemH + 8;
    }

    const tree = game.clanRewardSystem.getClanTree(game.saveData, this.selectedLeaderClanId, getReputation);
    const clanDef = getClanDefinition(this.selectedLeaderClanId);
    const detail = leaderLayout.detailRect;

    drawPanel(ctx, detail, {
      fillStyle: DenTheme.colors.panelInner,
      borderColor: clanDef.color,
      borderWidth: 2,
      radius: 9,
      goldCorners: true,
      innerGlow: true,
      shadowBlur: 16,
    });

    const emblem = {
      x: detail.x + 14,
      y: detail.y + 12,
      width: DenTheme.sizes.emblemW,
      height: DenTheme.sizes.emblemH,
    };
    drawPanel(ctx, emblem, {
      fillStyle: "rgba(0,0,0,0.45)",
      borderColor: clanDef.color,
      borderWidth: 2,
      radius: 10,
      shadowBlur: 12,
      innerGlow: true,
    });
    ctx.font = hubFont(40, 400, "body");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = clanDef.color;
    ctx.fillText(clanDef.icon, emblem.x + emblem.width / 2, emblem.y + emblem.height / 2 + 2);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    ctx.font = DenTheme.fonts.section;
    ctx.fillStyle = DenTheme.colors.textPrimary;
    ctx.fillText(clanDef.name, detail.x + 72, detail.y + 16);
    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = clanDef.color;
    ctx.fillText(tree.rank.name, detail.x + 72, detail.y + 42);
    ctx.fillStyle = DenTheme.colors.textSecondary;
    wrapText(ctx, clanDef.description ?? clanDef.tagline ?? "", detail.x + 72, detail.y + 62, detail.width - 86, 17, 2);

    const rankProgress = game.clanReputationSystem.getRankProgress(this.selectedLeaderClanId);
    const barY = detail.y + detail.height - 54;
    const nextRep = rankProgress.next?.minReputation;
    drawProgressBar(ctx, detail.x + 14, barY, detail.width - 28, 22, rankProgress.progress, {
      fillColor: DenTheme.colors.orange,
      label: `Reputation ${tree.reputation}`,
      labelRight: nextRep ? `${tree.reputation} / ${nextRep}` : "Max rank",
    });

    if (tree.nextLocked) {
      ctx.font = DenTheme.fonts.cardBody;
      ctx.fillStyle = DenTheme.colors.textMuted;
      const remaining = rankProgress.remaining ?? 0;
      ctx.fillText(
        remaining > 0 ? `${remaining} reputation until ${rankProgress.next?.name ?? tree.nextLocked.requiredRankName}` : `Next unlock: ${tree.nextLocked.name}`,
        detail.x + 14,
        barY - 18,
      );
    }

    drawRankTimeline(ctx, leaderLayout.rightCol, tree.rank.id, clanDef.color);

    const rewardsHeaderY = drawSectionHeader(
      ctx,
      leaderLayout.rewardsRect.x,
      leaderLayout.rewardsRect.y - 28,
      "Clan Rewards",
      `${tree.purchasedCount}/${tree.totalCount} claimed`,
    );
    void rewardsHeaderY;

    const rewardArea = { ...leaderLayout.rewardsRect, y: leaderLayout.rewardsRect.y };
    const rewardGrid = computeCardGrid(rewardArea, 2, this.layout.cardHeight, this.layout.cardGap, tree.rewards.length);

    for (let index = 0; index < tree.rewards.length; index += 1) {
      const reward = tree.rewards[index];
      const cardRect = getCardPosition(rewardGrid, rewardArea, index);
      const button = this.drawClanRewardCard(ctx, input, reward, cardRect, clanDef.color);
      this.clanRewardButtons.push(button);
    }

    const res = leaderLayout.resourcesRect;
    drawPanel(ctx, res, {
      fillStyle: DenTheme.colors.parchment,
      borderColor: DenTheme.colors.gold,
      borderWidth: 1.5,
      radius: 8,
      goldCorners: true,
      shadowBlur: 12,
    });
    drawSectionHeader(ctx, res.x + 10, res.y + 6, "Camp Stores");
    drawResourcePill(ctx, res.x + 10, res.y + 36, "✦", "Shards", currencies.spiritShards, { accent: DenTheme.colors.shardAccent });
    drawResourcePill(ctx, res.x + 10, res.y + 58, "🦴", "Bones", currencies.ancientBones, { accent: DenTheme.colors.boneAccent });

    const blessingsY = rewardArea.y + rewardGrid.totalHeight + 20;
    let contentBottom = Math.max(
      rewardArea.y + rewardGrid.totalHeight,
      leaderLayout.resourcesRect.y + leaderLayout.resourcesRect.height,
    );

    if (blessingsY < y + height - 130) {
      drawSectionHeader(ctx, x, blessingsY, "Leader's Blessings", "Permanent upgrades from the Leader's Den");
      contentBottom = Math.max(
        contentBottom,
        this.drawUpgradeCardGrid(ctx, input, game, "leadersDen", x, blessingsY + 28, width, this.layout),
      );
    }

    return contentBottom - y;
  }

  drawClanRewardCard(ctx, input, reward, rect, accentColor) {
    const state = reward.purchased ? "purchased" : reward.unlocked ? "available" : "locked";
    const hovered = input.isMouseOver(rect);
    const cardAreas = drawCard(ctx, rect, {
      title: reward.name,
      body: `${reward.effectLabel} · Requires ${reward.requiredRankName}`,
      icon: "✦",
      accentColor,
      state,
      bodyMaxLines: 2,
      hovered,
    });

    const badgeVariant = reward.purchased ? "owned" : reward.unlocked ? "available" : "locked";
    const badgeLabel = reward.purchased ? "✓ Owned" : reward.unlocked ? "Available" : "Locked";
    drawBadge(ctx, cardAreas.badgeArea.x, cardAreas.badgeArea.y, badgeLabel, badgeVariant);

    const costLabel = reward.purchased ? "Owned" : reward.unlocked ? reward.costLabel : "Locked";
    const btn = { ...cardAreas.actionArea, label: costLabel };
    drawButton(ctx, btn, {
      hovered: reward.canBuy && input.isMouseOver(btn),
      disabled: !reward.canBuy,
      accent: reward.canBuy,
    });

    return {
      ...btn,
      rewardId: reward.id,
      label: reward.name,
      canBuy: reward.canBuy,
    };
  }

  drawUpgradeBuilding(ctx, input, game, buildingId, x, y, width, height) {
    const flavor =
      buildingId === "medicineCatDen"
        ? "The medicine cat prepares herbs for your next patrol."
        : "Train with the senior warriors to sharpen your claws.";

    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = DenTheme.colors.textSecondary;
    ctx.fillText(flavor, x, y);
    let rowY = y + 24;

    if (buildingId === "trainingHollow") {
      rowY = drawSectionHeader(ctx, x, rowY, "Ledger Upgrades", "Memory Coins");
      rowY = this.drawMetaUpgradeCardGrid(ctx, input, game, x, rowY + 4, width, this.layout) + 16;
    }

    if (buildingId === "medicineCatDen") {
      const healthUpgrade = META_UPGRADE_DEFINITIONS.find((entry) => entry.id === "maxHealth");
      const pickupUpgrade = META_UPGRADE_DEFINITIONS.find((entry) => entry.id === "pickupRange");

      if (healthUpgrade || pickupUpgrade) {
        rowY = drawSectionHeader(ctx, x, rowY, "Ledger Upgrades", "Memory Coins");
        rowY = this.drawMetaUpgradeCardGrid(ctx, input, game, x, rowY + 4, width, this.layout, ["maxHealth", "pickupRange"]) + 16;
      }
    }

    drawSectionHeader(ctx, x, rowY, "Permanent Training", "Spirit Shards & Ancient Bones");
    return this.drawUpgradeCardGrid(ctx, input, game, buildingId, x, rowY + 28, width, this.layout) - y;
  }

  drawUpgradeCardGrid(ctx, input, game, buildingId, x, y, width, layout) {
    const entries = game.permanentUpgradeSystem.getEntriesForBuilding(game.saveData, buildingId);
    const area = { x, y, width, height: entries.length * (layout.cardHeight + layout.cardGap) };
    const grid = computeCardGrid(area, layout.gridColumns, layout.cardHeight, layout.cardGap, entries.length);
    this.upgradeButtons = [];

    for (let index = 0; index < entries.length; index += 1) {
      const entry = entries[index];
      const cardRect = getCardPosition(grid, area, index);
      const button = this.drawUpgradeCard(ctx, input, entry, cardRect);
      this.upgradeButtons.push(button);
    }

    return y + grid.totalHeight;
  }

  drawMetaUpgradeCardGrid(ctx, input, game, x, y, width, layout, filterIds = null) {
    let entries = game.metaUpgradeSystem.getShopEntries(game.saveData);

    if (filterIds) {
      entries = entries.filter((entry) => filterIds.includes(entry.id));
    } else {
      entries = entries.filter((entry) => ["damage", "moveSpeed", "xpGain", "startingCoins"].includes(entry.id));
    }

    const area = { x, y, width, height: entries.length * (layout.cardHeight + layout.cardGap) };
    const grid = computeCardGrid(area, layout.gridColumns, layout.cardHeight, layout.cardGap, entries.length);
    this.metaUpgradeButtons = [];

    for (let index = 0; index < entries.length; index += 1) {
      const entry = entries[index];
      const cardRect = getCardPosition(grid, area, index);
      const button = this.drawMetaUpgradeCard(ctx, input, entry, cardRect);
      this.metaUpgradeButtons.push(button);
    }

    return y + grid.totalHeight;
  }

  drawUpgradeCard(ctx, input, entry, rect) {
    const state = entry.isMaxed ? "purchased" : entry.canBuy ? "available" : entry.level > 0 ? "neutral" : "locked";
    const hovered = input.isMouseOver(rect);
    const cardAreas = drawCard(ctx, rect, {
      title: entry.name,
      body: `${entry.description} · ${entry.effectLabel}`,
      state: entry.isMaxed ? "purchased" : state,
      bodyMaxLines: 2,
      hovered,
    });

    if (entry.isMaxed) {
      drawBadge(ctx, cardAreas.badgeArea.x, cardAreas.badgeArea.y, "Maxed", "owned");
    } else {
      drawBadge(ctx, cardAreas.badgeArea.x, cardAreas.badgeArea.y, `Rank ${entry.level}${entry.maxLevel ? `/${entry.maxLevel}` : ""}`, "neutral");
    }

    const costLabel = entry.isMaxed
      ? "Maxed"
      : `${entry.cost} ${entry.currency === "spiritShards" ? "shards" : entry.currency === "ancientBones" ? "bones" : "coins"}`;
    const btn = { ...cardAreas.actionArea, label: costLabel };
    drawButton(ctx, btn, {
      hovered: entry.canBuy && input.isMouseOver(btn),
      disabled: !entry.canBuy,
      accent: entry.canBuy,
    });

    return { ...btn, upgradeId: entry.id, label: entry.name, canBuy: entry.canBuy };
  }

  drawMetaUpgradeCard(ctx, input, entry, rect) {
    const hovered = input.isMouseOver(rect);
    const cardAreas = drawCard(ctx, rect, {
      title: entry.name,
      body: entry.description,
      state: entry.isMaxed ? "purchased" : entry.canBuy ? "available" : "neutral",
      bodyMaxLines: 2,
      hovered,
    });

    drawBadge(ctx, cardAreas.badgeArea.x, cardAreas.badgeArea.y, `Rank ${entry.level}/${entry.maxLevel}`, entry.isMaxed ? "owned" : "neutral");

    const costLabel = entry.isMaxed ? "Maxed" : `${entry.cost} coins`;
    const btn = { ...cardAreas.actionArea, label: costLabel };
    drawButton(ctx, btn, {
      hovered: entry.canBuy && input.isMouseOver(btn),
      disabled: !entry.canBuy,
      accent: entry.canBuy,
    });

    return { ...btn, upgradeId: entry.id, label: entry.name, canBuy: entry.canBuy };
  }

  drawEldersTree(ctx, input, game, x, y, width, height) {
    const board = game.metaQuestBoard.getBoardData(game.saveData);
    let rowY = y;
    this.questButtons = [];

    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = DenTheme.colors.textSecondary;
    ctx.fillText("Quest board beneath the elder's tree.", x, rowY);
    rowY += 24;
    rowY = drawSectionHeader(ctx, x, rowY, "Active Camp Quests");

    for (const quest of board.active) {
      drawPanel(ctx, { x, y: rowY, width, height: 52 }, {
        fillStyle: DenTheme.colors.parchment,
        borderColor: DenTheme.colors.divider,
        radius: 6,
      });
      ctx.fillStyle = DenTheme.colors.textPrimary;
      ctx.font = DenTheme.fonts.cardTitle;
      ctx.fillText(quest.name, x + 12, rowY + 8);
      ctx.fillStyle = DenTheme.colors.textMuted;
      ctx.font = DenTheme.fonts.cardBody;
      ctx.fillText(`${quest.description}  ·  Reward: ${quest.rewardPreview}`, x + 12, rowY + 28);
      rowY += 60;
    }

    if (board.completed.length > 0) {
      rowY += 8;
      rowY = drawSectionHeader(ctx, x, rowY, "Completed");

      for (const quest of board.completed) {
        drawPanel(ctx, { x, y: rowY, width, height: 52 }, {
          fillStyle: DenTheme.colors.parchment,
          borderColor: DenTheme.colors.divider,
          radius: 6,
        });
        ctx.fillStyle = DenTheme.colors.owned;
        ctx.font = DenTheme.fonts.cardTitle;
        ctx.fillText(`✓ ${quest.name}`, x + 12, rowY + 8);
        ctx.fillStyle = DenTheme.colors.textMuted;
        ctx.font = DenTheme.fonts.cardBody;
        ctx.fillText(quest.description, x + 12, rowY + 28);

        if (quest.canClaim) {
          const claimBtn = { x: x + width - 88, y: rowY + 14, width: 76, height: 26, label: "Claim" };
          drawButton(ctx, claimBtn, { hovered: input.isMouseOver(claimBtn), accent: true });
          this.questButtons.push({ ...claimBtn, questId: quest.id, canClaim: true });
        } else if (quest.claimed) {
          drawBadge(ctx, x + width - 68, rowY + 16, "Claimed", "owned");
        }

        rowY += 60;
      }
    }

    for (const section of board.placeholders) {
      rowY += 8;
      ctx.fillStyle = DenTheme.colors.textMuted;
      ctx.font = DenTheme.fonts.cardTitle;
      ctx.fillText(section.title, x, rowY);
      rowY += 18;
      ctx.font = DenTheme.fonts.cardBody;
      ctx.fillText(section.subtitle, x, rowY);
      rowY += 24;
    }

    return rowY - y + 12;
  }

  drawDiscoveryJournal(ctx, game, x, y, width, height) {
    const entries = game.discoveryJournalSystem.getDisplayEntries(game.saveData);
    const stats = game.discoveryJournalSystem.getStats(game.saveData);
    let rowY = y;

    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = DenTheme.colors.textSecondary;
    ctx.fillText("Landmarks discovered on patrol are recorded here forever.", x, rowY);
    rowY += 24;

    drawPanel(ctx, { x, y: rowY, width, height: 44 }, {
      fillStyle: DenTheme.colors.parchment,
      borderColor: DenTheme.colors.gold,
      radius: 6,
    });
    ctx.font = DenTheme.fonts.cardTitle;
    ctx.fillStyle = DenTheme.colors.textPrimary;
    ctx.fillText("Exploration Record", x + 12, rowY + 8);
    ctx.textAlign = "right";
    ctx.fillStyle = DenTheme.colors.gold;
    ctx.fillText(`${stats.discovered} / ${stats.total} discovered`, x + width - 12, rowY + 8);
    ctx.textAlign = "left";
    if (stats.undiscovered > 0) {
      ctx.font = DenTheme.fonts.cardBody;
      ctx.fillStyle = DenTheme.colors.textMuted;
      ctx.fillText(`${stats.undiscovered} silhouettes remain hidden in the wild.`, x + 12, rowY + 26);
    }
    rowY += 56;

    const cardWidth = Math.floor((width - 10) / 2);
    let col = 0;

    for (const entry of entries) {
      const cardX = x + col * (cardWidth + 10);
      const cardHeight = entry.discovered ? 108 : 84;

      drawPanel(ctx, { x: cardX, y: rowY, width: cardWidth, height: cardHeight }, {
        fillStyle: entry.discovered ? DenTheme.colors.parchment : "rgba(18, 24, 36, 0.72)",
        borderColor: entry.discovered ? (entry.color ?? DenTheme.colors.divider) : DenTheme.colors.divider,
        radius: 6,
      });

      if (entry.discovered) {
        ctx.font = DenTheme.fonts.cardTitle;
        ctx.fillStyle = entry.color ?? DenTheme.colors.textPrimary;
        ctx.fillText(`${entry.icon} ${entry.name}`, cardX + 12, rowY + 10);

        ctx.font = DenTheme.fonts.cardBody;
        ctx.fillStyle = DenTheme.colors.textMuted;
        wrapText(ctx, entry.journalFlavor ?? entry.description, cardX + 12, rowY + 30, cardWidth - 24, 16, 2);

        const discoveredDate = entry.firstDiscoveredAt
          ? new Date(entry.firstDiscoveredAt).toLocaleDateString()
          : "—";
        ctx.fillText(`First found: ${discoveredDate}  ·  Cleared ×${entry.timesCompleted}`, cardX + 12, rowY + 58);

        const latestReward = entry.rewardSummaries[0] ?? entry.rewardSummary ?? "—";
        ctx.fillStyle = DenTheme.colors.gold;
        ctx.fillText(`Rewards: ${latestReward}`, cardX + 12, rowY + 78);
      } else {
        ctx.font = DenTheme.fonts.cardTitle;
        ctx.fillStyle = DenTheme.colors.textMuted;
        ctx.fillText("???", cardX + 12, rowY + 14);

        ctx.font = DenTheme.fonts.cardBody;
        ctx.fillText("Undiscovered landmark", cardX + 12, rowY + 38);

        ctx.globalAlpha = 0.35;
        ctx.font = DenTheme.fonts.cardTitle;
        ctx.fillText("?", cardX + cardWidth - 28, rowY + 28);
        ctx.globalAlpha = 1;
      }

      col += 1;
      if (col >= 2) {
        col = 0;
        rowY += cardHeight + 10;
      }
    }

    if (col > 0) {
      rowY += cardHeight + 10;
    }

    return rowY - y + 12;
  }

  drawRelicShrine(ctx, game, x, y, width, height) {
    const data = game.relicCollectionSystem.getRelicShrineData(game.saveData);
    let rowY = drawSectionHeader(ctx, x, y, "Build Relics");
    const cardWidth = 96;
    let col = 0;

    for (const relic of data.buildRelics) {
      const cardX = x + col * (cardWidth + 10);
      this.drawCollectionCard(ctx, relic, cardX, rowY, cardWidth, 68);
      col += 1;
      if (col >= Math.floor(width / (cardWidth + 10))) {
        col = 0;
        rowY += 78;
      }
    }

    rowY += col > 0 ? 86 : 0;
    rowY = drawSectionHeader(ctx, x, rowY, "Evolutions");

    for (const evolution of data.evolutions.slice(0, 6)) {
      drawPanel(ctx, { x, y: rowY, width, height: 32 }, {
        fillStyle: DenTheme.colors.parchment,
        borderColor: DenTheme.colors.divider,
        radius: 6,
      });
      ctx.fillStyle = evolution.discovered ? evolution.color : DenTheme.colors.textMuted;
      ctx.font = DenTheme.fonts.cardBody;
      ctx.fillText(
        evolution.discovered ? `${evolution.icon} ${evolution.name}` : "? Undiscovered evolution",
        x + 12,
        rowY + 9,
      );
      rowY += 38;
    }

    rowY += 8;
    rowY = drawSectionHeader(ctx, x, rowY, "Legendary Relics");
    col = 0;

    for (const relic of data.legendaryRelics) {
      const cardX = x + col * (cardWidth + 10);
      this.drawCollectionCard(ctx, relic, cardX, rowY, cardWidth, 68, true);
      col += 1;
      if (col >= Math.floor(width / (cardWidth + 10))) {
        col = 0;
        rowY += 78;
      }
    }

    return rowY + (col > 0 ? 78 : 0) - y + 12;
  }

  drawCollectionCard(ctx, entry, x, y, width, height, legendary = false) {
    drawPanel(ctx, { x, y, width, height }, {
      fillStyle: entry.discovered ? DenTheme.colors.parchment : DenTheme.colors.lockedBg,
      borderColor: entry.discovered ? DenTheme.colors.divider : "rgba(60,68,72,0.4)",
      radius: 8,
    });

    ctx.textAlign = "center";
    ctx.font = hubFont(20, 400, "body");
    ctx.fillStyle = entry.discovered ? entry.color : DenTheme.colors.locked;
    ctx.fillText(entry.discovered ? (legendary ? entry.icon : "✦") : "?", x + width / 2, y + 16);
    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = entry.discovered ? DenTheme.colors.textPrimary : DenTheme.colors.textMuted;
    const label = entry.discovered ? entry.name : "???";
    ctx.fillText(label.length > 11 ? `${label.slice(0, 10)}…` : label, x + width / 2, y + 42);

    if (entry.discovered && entry.rank > 0) {
      ctx.fillStyle = DenTheme.colors.gold;
      ctx.fillText(`R${entry.rank}`, x + width / 2, y + 56);
    }

    ctx.textAlign = "left";
  }

  drawTrophyHall(ctx, game, x, y, width, height) {
    const entries = game.trophyHallSystem.getDisplayEntries(game.saveData);
    let rowY = y;

    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = DenTheme.colors.textSecondary;
    ctx.fillText("Deeds worth remembering.", x, rowY);
    rowY += 28;

    for (const entry of entries) {
      drawPanel(ctx, { x, y: rowY, width, height: 40 }, {
        fillStyle: DenTheme.colors.parchment,
        borderColor: DenTheme.colors.divider,
        radius: 6,
      });
      ctx.font = DenTheme.fonts.cardTitle;
      ctx.fillStyle = DenTheme.colors.textPrimary;
      ctx.fillText(`${entry.icon} ${entry.label}`, x + 12, rowY + 10);

      let displayValue = entry.value;
      if (entry.format === "time") {
        displayValue = formatTime(entry.value);
      }

      ctx.textAlign = "right";
      ctx.fillStyle = DenTheme.colors.gold;
      ctx.fillText(String(displayValue), x + width - 12, rowY + 10);
      ctx.textAlign = "left";
      rowY += 48;
    }

    return rowY - y + 12;
  }

  drawMerchantStall(ctx, input, game, x, y, width, height) {
    let rowY = y;
    this.merchantButtons = [];

    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = DenTheme.colors.textSecondary;
    ctx.fillText("Wandering traders leave rare goods at the camp stall.", x, rowY);
    rowY += 28;

    for (const offer of MERCHANT_STALL_OFFERS) {
      const canBuy = game.metaCurrencySystem.canAfford(offer.currency, offer.cost);
      const cardRect = { x, y: rowY, width, height: 64 };
      const cardAreas = drawCard(ctx, cardRect, {
        title: offer.name,
        body: offer.description,
        state: canBuy ? "available" : "neutral",
        bodyMaxLines: 2,
      });

      const currencyLabel = offer.currency === "spiritShards" ? "shards" : offer.currency === "ancientBones" ? "bones" : "coins";
      const btn = { ...cardAreas.actionArea, label: `${offer.cost} ${currencyLabel}` };
      drawButton(ctx, btn, { hovered: canBuy && input.isMouseOver(btn), disabled: !canBuy, accent: canBuy });
      this.merchantButtons.push({ ...btn, offer, canBuy });
      rowY += 72;
    }

    return rowY - y + 12;
  }

  getTabContentArea(buildingId = this.activeTab) {
    const layout = this.layout;
    const pad = layout.contentPad;
    const inner = {
      x: layout.contentRect.x + pad,
      y: layout.contentRect.y + pad,
      width: layout.contentRect.width - pad * 2,
      height: layout.contentRect.height - pad * 2,
    };
    const building = getCampBuilding(buildingId);
    const headerHeight = building.tagline ? 64 : 48;

    return {
      x: inner.x,
      y: inner.y + headerHeight,
      width: inner.width,
      height: inner.height - headerHeight,
    };
  }

  layoutClanMemberButtons(game, area) {
    const entries = game.rescuedCatSystem.getDisplayEntries(game.saveData);
    const assigned = entries.filter((entry) => entry.assigned);
    const helperSlotButtons = [];
    const catMemberButtons = [];

    let rowY = area.y + 44 + 36;
    const slotGap = 12;
    const slotWidth = Math.floor((area.width - slotGap * (MAX_ACTIVE_HELPERS - 1)) / MAX_ACTIVE_HELPERS);
    const slotHeight = 88;

    for (let slot = 0; slot < MAX_ACTIVE_HELPERS; slot += 1) {
      const slotRect = {
        x: area.x + slot * (slotWidth + slotGap),
        y: rowY,
        width: slotWidth,
        height: slotHeight,
      };
      const helper = assigned[slot];

      if (helper) {
        helperSlotButtons.push({
          ...slotRect,
          catId: helper.id,
          label: helper.name,
        });
      }
    }

    rowY += slotHeight + 16;
    const summary = game.rescuedCatSystem.getActiveHelperBonusSummary(game.saveData);
    const summaryHeight = summary.hasBonuses ? 18 + summary.perCat.length * 18 + 22 : 40;
    rowY += summaryHeight + 12 + 36;

    const gridArea = { x: area.x, y: rowY, width: area.width, height: area.y + area.height - rowY };
    const grid = computeCardGrid(gridArea, 3, 156, 12, entries.length);

    for (let index = 0; index < entries.length; index += 1) {
      const entry = entries[index];

      if (!entry.unlocked) {
        continue;
      }

      const cardRect = getCardPosition(grid, gridArea, index);
      catMemberButtons.push({
        ...cardRect,
        catId: entry.id,
        label: entry.name,
        clanColor: entry.clanColor,
        canAssign: entry.canAssign,
        canUnassign: entry.canUnassign,
      });
    }

    return { helperSlotButtons, catMemberButtons, gridArea, grid, entries };
  }

  handleClanMemberInput(input, game, saveData) {
    const area = this.getScrolledContentArea("clanMembers");
    const layout = this.layoutClanMemberButtons(game, area);
    this.helperSlotButtons = layout.helperSlotButtons;
    this.catMemberButtons = layout.catMemberButtons;

    for (const button of this.catMemberButtons) {
      if (button.canAssign && input.consumeUiClick(button)) {
        if (game.rescuedCatSystem.assign(saveData, button.catId, game.saveSystem)) {
          this.purchaseFlash = { time: 1.4, label: `${button.label} assigned as helper!` };
          game.feedback?.spawnBurst?.(game.width / 2, game.height / 2, button.clanColor ?? "#ffe09a", 10);
        }

        return "assignHelper";
      }

      if (button.canUnassign && input.consumeUiClick(button)) {
        if (game.rescuedCatSystem.unassign(saveData, button.catId, game.saveSystem)) {
          this.purchaseFlash = { time: 1.2, label: `${button.label} unassigned` };
        }

        return "unassignHelper";
      }
    }

    for (const button of this.helperSlotButtons) {
      if (button.catId && input.consumeUiClick(button)) {
        if (game.rescuedCatSystem.unassign(saveData, button.catId, game.saveSystem)) {
          this.purchaseFlash = { time: 1.2, label: `${button.label} removed from patrol` };
        }

        return "helperSlot";
      }
    }

    return null;
  }

  drawClanMembers(ctx, input, game, x, y, width, height) {
    const entries = game.rescuedCatSystem.getDisplayEntries(game.saveData);
    const assigned = entries.filter((entry) => entry.assigned);
    let rowY = y;

    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = DenTheme.colors.textSecondary;
    wrapText(
      ctx,
      "Assign up to three rescued cats as camp helpers. Their passive bonuses apply at the start of every patrol.",
      x,
      rowY,
      width,
      18,
      2,
    );
    rowY += 44;
    rowY = drawSectionHeader(ctx, x, rowY, "Active Helpers");

    const slotGap = 12;
    const slotWidth = Math.floor((width - slotGap * (MAX_ACTIVE_HELPERS - 1)) / MAX_ACTIVE_HELPERS);
    const slotHeight = 88;

    for (let slot = 0; slot < MAX_ACTIVE_HELPERS; slot += 1) {
      const slotX = x + slot * (slotWidth + slotGap);
      const slotRect = { x: slotX, y: rowY, width: slotWidth, height: slotHeight };
      const helper = assigned[slot];
      const hovered = input.isMouseOver(slotRect);

      drawPanel(ctx, slotRect, {
        fillStyle: helper ? "rgba(255, 196, 84, 0.08)" : "rgba(255,255,255,0.03)",
        borderColor: helper ? DenTheme.colors.gold : hovered ? DenTheme.colors.divider : "rgba(255,255,255,0.08)",
        borderWidth: helper ? 2 : 1,
        radius: 8,
        goldCorners: Boolean(helper),
        lift: hovered ? -1 : 0,
      });

      ctx.textAlign = "center";
      if (helper) {
        ctx.font = DenTheme.fonts.cardTitle;
        ctx.fillStyle = helper.clanColor;
        ctx.fillText(helper.name, slotRect.x + slotRect.width / 2, slotRect.y + 18);
        ctx.font = DenTheme.fonts.cardBody;
        ctx.fillStyle = DenTheme.colors.textSecondary;
        ctx.fillText(helper.roleLabel, slotRect.x + slotRect.width / 2, slotRect.y + 38);
        ctx.fillStyle = DenTheme.colors.goldBright;
        ctx.fillText(helper.bonusLabel, slotRect.x + slotRect.width / 2, slotRect.y + 58);
        drawBadge(ctx, slotRect.x + 8, slotRect.y + 8, "Active", "owned");
      } else {
        ctx.font = DenTheme.fonts.cardBody;
        ctx.fillStyle = DenTheme.colors.textMuted;
        ctx.fillText(`Helper ${slot + 1}`, slotRect.x + slotRect.width / 2, slotRect.y + 30);
        ctx.fillText("Empty slot", slotRect.x + slotRect.width / 2, slotRect.y + 52);
      }

      ctx.textAlign = "left";
    }

    rowY += slotHeight + 16;
    rowY = this.drawActiveHelperBonusSummary(ctx, game, x, rowY, width);
    rowY += 12;
    rowY = drawSectionHeader(ctx, x, rowY, "Clan Members");

    const layout = this.layoutClanMemberButtons(game, { x, y, width, height });
    this.helperSlotButtons = layout.helperSlotButtons;
    this.catMemberButtons = layout.catMemberButtons;

    for (let index = 0; index < layout.entries.length; index += 1) {
      const entry = layout.entries[index];
      const cardRect = getCardPosition(layout.grid, layout.gridArea, index);
      const button = this.catMemberButtons.find((target) => target.catId === entry.id);
      const hovered = Boolean(
        button
        && (
          input.isMouseOver(button)
          || ((button.canAssign || button.canUnassign) && input.isMouseOver(cardRect))
        ),
      );
      this.drawCatMemberCard(ctx, input, entry, cardRect, hovered);
    }

    return layout.gridArea.y + layout.grid.totalHeight - y + 12;
  }

  drawActiveHelperBonusSummary(ctx, game, x, y, width) {
    const summary = game.rescuedCatSystem.getActiveHelperBonusSummary(game.saveData);
    const panelHeight = summary.hasBonuses ? 18 + summary.perCat.length * 18 + 22 : 40;

    drawPanel(ctx, { x, y, width, height: panelHeight }, {
      fillStyle: DenTheme.colors.parchment,
      borderColor: DenTheme.colors.divider,
      radius: 8,
    });

    ctx.font = DenTheme.fonts.cardTitle;
    ctx.fillStyle = DenTheme.colors.textPrimary;
    ctx.fillText("Active Helper Bonuses", x + 12, y + 10);

    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = DenTheme.colors.textSecondary;

    if (!summary.hasBonuses) {
      ctx.fillStyle = DenTheme.colors.textMuted;
      ctx.fillText("No helpers assigned — assign cats above to gain patrol bonuses.", x + 12, y + 28);
      return y + panelHeight;
    }

    let lineY = y + 30;
    for (const entry of summary.perCat) {
      ctx.fillStyle = DenTheme.colors.goldBright;
      ctx.fillText(`${entry.name}: ${entry.label}`, x + 12, lineY);
      lineY += 18;
    }

    ctx.fillStyle = DenTheme.colors.textPrimary;
    ctx.font = DenTheme.fonts.badge;
    const totalText = summary.totalLabels.length > 0 ? summary.totalLabels.join(", ") : "None";
    ctx.fillText(`Total: ${totalText}`, x + 12, lineY + 4);

    return y + panelHeight;
  }

  drawCatMemberCard(ctx, input, entry, rect, hovered) {
    if (!entry.unlocked) {
      drawPanel(ctx, rect, {
        fillStyle: "rgba(0, 0, 0, 0.55)",
        borderColor: hovered ? DenTheme.colors.divider : "rgba(255,255,255,0.06)",
        borderWidth: 1,
        radius: 8,
        lift: hovered ? -1 : 0,
      });

      ctx.textAlign = "center";
      ctx.font = hubFont(42, 400, "body");
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillText("🐱", rect.x + rect.width / 2, rect.y + rect.height / 2 - 8);
      ctx.font = DenTheme.fonts.cardBody;
      ctx.fillStyle = DenTheme.colors.textMuted;
      ctx.fillText("???", rect.x + rect.width / 2, rect.y + rect.height - 20);
      ctx.textAlign = "left";

      return { ...rect, catId: entry.id, label: entry.name, canAssign: false, canUnassign: false };
    }

    const state = entry.assigned ? "purchased" : entry.canAssign ? "available" : "neutral";
    const cardAreas = drawCard(ctx, rect, {
      title: entry.name,
      body: `${entry.clanName} · ${entry.roleLabel} · ${entry.bonusLabel}`,
      state,
      bodyMaxLines: 2,
      hovered,
    });

    drawBadge(ctx, cardAreas.badgeArea.x, cardAreas.badgeArea.y, entry.rarity, entry.assigned ? "owned" : "neutral");

    if (entry.assigned) {
      drawBadge(ctx, rect.x + rect.width - 58, rect.y + 8, "Active", "owned");
    }

    ctx.font = DenTheme.fonts.hint;
    ctx.fillStyle = DenTheme.colors.textMuted;
    wrapText(ctx, entry.personality, rect.x + 12, rect.y + 78, rect.width - 24, 14, 2);

    let actionLabel = "Slots full";
    let canClick = false;

    if (entry.canAssign) {
      actionLabel = "Click to assign";
      canClick = true;
    } else if (entry.canUnassign) {
      actionLabel = "Click to unassign";
      canClick = true;
    }

    const btn = { ...cardAreas.actionArea, label: actionLabel };
    drawButton(ctx, btn, {
      hovered: canClick && (input.isMouseOver(btn) || input.isMouseOver(rect)),
      disabled: !canClick,
      accent: entry.canAssign,
      outline: entry.canUnassign,
    });
  }

  drawPurchaseFlash(ctx) {
    if (this.purchaseFlash.time <= 0) {
      return;
    }

    const alpha = Math.min(1, this.purchaseFlash.time);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = "center";
    ctx.font = DenTheme.fonts.section;
    ctx.fillStyle = DenTheme.colors.goldBright;
    ctx.fillText(this.purchaseFlash.label, this.width / 2, this.layout.contentRect.y + 8);
    ctx.restore();
  }
}
