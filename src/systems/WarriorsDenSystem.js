import { masteryRank } from "./HeroMastery.js";
import { drawHall, hallLayout, heroButtons, drawTrainingCard, ledgerHeading, drawRecords, drawJournal } from "./DenHall.js";
import { CLAN_IDS, getClanDefinition } from "../config/ClanDefinitions.js";
import { CAMP_BUILDINGS, getCampBuilding } from "../config/CampBuildingDefinitions.js";
import { MAX_ACTIVE_HELPERS } from "../config/RescuedCatDefinitions.js";
import { CharacterSelectSystem } from "./CharacterSelectSystem.js";
import { clamp } from "../core/MathUtils.js";
import {
  DenTheme,
  computeLeaderLayout,
  computeCardGrid,
  getCardPosition,
  drawPanel,
  drawCard,
  drawBadge,
  drawProgressBar,
  drawButton,
  drawSectionHeader,
  drawBuildingHeader,


  drawRankTimeline,
  wrapText,
  hubFont,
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
    this.nightmare = false;
    this.width = width;
    this.height = height;
    this.activeTab = "overview";
    this.showPath = false;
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
    this.layout = hallLayout(width, height);
  }

  reset() {
    this.activeTab = "overview";
    this.layout = hallLayout(this.width, this.height);
    this.showPath = false;
    this.previousTab = "overview";
    this.scrollOffset = 0;
    this.purchaseFlash = { time: 0, label: "" };
    this.tabFade = 1;
  }

  update(deltaTime, input, game) {
    this.purchaseFlash.time = Math.max(0, this.purchaseFlash.time - deltaTime);
    this.layout = hallLayout(this.width, this.height, this.activeTab);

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
    this.tabButtons = this.layout.tabs;

    if (input.consumeUiClick(this.backButton) || input.wasPauseJustPressed()) {
      if (this.activeTab !== "overview") {
        this.reset();
        return "tab";
      }
      return "back";
    }

    if (this.activeTab !== "overview" && this.activeTab !== "loadout" && this.activeTab !== "mastery" && input.consumeUiClick(this.mainMenuButton)) {
      return "mainMenu";
    }

    for (const tab of this.tabButtons) {
      if (input.consumeUiClick(tab)) {
        if (this.activeTab !== tab.id) {
          this.tabFade = 0.3;
        }
        // Drop button bounds from the previous panel before accepting purchases.
        this.upgradeButtons = [];
        this.metaUpgradeButtons = [];
        this.questButtons = [];
        this.merchantButtons = [];
        this.clanPickerButtons = [];
        this.clanRewardButtons = [];
        this.helperSlotButtons = [];
        this.catMemberButtons = [];
        this.purchaseFlash.time = 0;
        this.showPath = false;
        this.activeTab = tab.id;
        this.layout = hallLayout(this.width, this.height, this.activeTab);
        this.scrollOffset = 0;
        return "tab";
      }
    }

    if (this.activeTab === "overview") {
      for (const mode of this.layout.modes) {
        if (input.consumeUiClick(mode)) {
          this.nightmare = mode.nightmare;
          game.feedback.audio.play(this.nightmare ? "oath" : "xpPickup");
          return null;
        }
      }
      return input.consumeUiClick(this.layout.start) || input.wasActionJustPressed() ? "startRun" : null;
    }

    if (this.activeTab === "mastery") {
      for(const b of this.layout.heroes) {
        if(input.consumeUiClick(b)) {
          game.playableCatSystem.select(saveData,b.id,game.saveSystem);
          return null;
        }
      }
      const entry=saveData.heroMastery[saveData.selectedCharacter];
      if(entry && masteryRank(entry.xp)>=2) {
        for(const [i,box] of this.layout.paths.entries()){
          if(input.consumeUiClick(box)){
            entry.path=i;
            game.saveSystem.save(saveData);
            game.feedback.audio.play("xpPickup");
            return null;
          }
        }
      }
      return input.wasActionJustPressed()?"startRun":null;
    }
    if (this.activeTab === "loadout") {
      const { start: startRunButton, cards } = this.layout;
      this.startRunButton = startRunButton;
      if (input.consumeUiClick(this.layout.info)) {
        this.showPath = !this.showPath;
        return null;
      }
      for (const card of this.showPath ? [] : cards) {
        if (input.consumeUiClick(card)) {
          saveData.startingWeapon = card.id;
          game.saveSystem.save(saveData);
          return null;
        }
      }
      for (const button of heroButtons(game)) {
        if (button.entry.canSelect && input.consumeUiClick(button)) {
          game.playableCatSystem.select(saveData, button.entry.id, game.saveSystem);
          return null;
        }
      }

      if (input.consumeUiClick(startRunButton)) {
        return "startRun";
      }

      if (input.wasActionJustPressed()) {
        return "startRun";
      }

      return null;
    }

    // Ignore rows above or below the visible scrolling area.
    if (wheelDelta || !input.isMouseOver(this.getTabContentArea())) return null;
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
    const currencies = game.metaCurrencySystem.getAll();
    const building = CAMP_BUILDINGS.find((entry) => entry.id === this.activeTab) ?? CAMP_BUILDINGS[0];
    const layout = this.layout;

    ctx.save();
    drawHall(ctx,input,game,this,currencies);
    if (this.activeTab === "overview" || this.activeTab === "loadout" || this.activeTab === "mastery") {
      this.maxScrollOffset = 0;
      ctx.restore();
      return;
    }

    drawPanel(ctx, layout.contentRect, {
      fillStyle: "#130f18f5",
      borderColor: "#654d40",
      borderWidth: 1,
      cornerAccent: false,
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
        this.lastContentHeight = drawJournal(ctx,game,inner.x,drawY,inner.width);
        break;
      case "relicShrine":
        this.lastContentHeight = this.drawRelicShrine(ctx, game, inner.x, drawY, inner.width, contentHeight);
        break;
      case "trophyHall":
        this.lastContentHeight = drawRecords(ctx,inner.x,drawY+8,inner.width,game.trophyHallSystem.getDisplayEntries(game.saveData))+8;
        break;
      case "merchantStall":
        this.lastContentHeight = this.drawMerchantStall(ctx, input, game, inner.x, drawY, inner.width, contentHeight);
        break;
      case "clanMembers":
        this.lastContentHeight = this.drawClanMembers(ctx, input, game, inner.x, drawY, inner.width, contentHeight);
        break;
      default: break;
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

  getScrolledContentArea(tabId = this.activeTab) {
    const area = this.getTabContentArea(tabId);

    return {
      ...area,
      y: area.y - this.scrollOffset,
    };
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
    const clanItemH = 88;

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

      ctx.font = "bold 22px Georgia";
      ctx.fillStyle = active ? clan.color : DenTheme.colors.textPrimary;
      ctx.fillText(clan.name, itemRect.x + 56, itemRect.y + 11, itemRect.width - 66);
      ctx.font = "17px Arial";
      ctx.fillStyle = active ? DenTheme.colors.goldBright : DenTheme.colors.textSecondary;
      const nextRep = rankProgress.next?.minReputation;
      const repLabel = nextRep ? `${rep} / ${nextRep}` : `${rep} rep`;
      ctx.fillText(`${rankProgress.current.name} · ${repLabel}`, itemRect.x + 56, itemRect.y + 42,itemRect.width-66);
      drawProgressBar(ctx, itemRect.x + 56, itemRect.y + 69, itemRect.width - 64, 8, rankProgress.progress, {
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

    ctx.font = "bold 28px Georgia";
    ctx.fillStyle = DenTheme.colors.textPrimary;
    ctx.fillText(clanDef.name, detail.x + 72, detail.y + 16);
    ctx.font = "20px Arial";
    ctx.fillStyle = clanDef.color;
    ctx.fillText(tree.rank.name, detail.x + 72, detail.y + 50);
    ctx.fillStyle = DenTheme.colors.textSecondary;
    wrapText(ctx, clanDef.description ?? clanDef.tagline ?? "", detail.x + 72, detail.y + 78, detail.width - 86, 23, 2);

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

    ledgerHeading(ctx,leaderLayout.rewardsRect.x,leaderLayout.rewardsRect.y-52,
      leaderLayout.rewardsRect.width,"Clan rewards",tree.purchasedCount+" / "+tree.totalCount+" claimed");
    const rewardArea = { ...leaderLayout.rewardsRect, y: leaderLayout.rewardsRect.y };
    const rewardGrid = computeCardGrid(rewardArea, 2, this.layout.cardHeight, this.layout.cardGap, tree.rewards.length);

    for (let index = 0; index < tree.rewards.length; index += 1) {
      const reward = tree.rewards[index];
      const cardRect = getCardPosition(rewardGrid, rewardArea, index);
      const button = this.drawClanRewardCard(ctx, input, reward, cardRect, clanDef.color);
      this.clanRewardButtons.push(button);
    }

    const blessingsY=Math.max(rewardArea.y+rewardGrid.totalHeight,
      leaderLayout.leftCol.y+leaderLayout.leftCol.height)+12;
    const start=ledgerHeading(ctx,x,blessingsY,width,"Leader’s Blessings","Permanent upgrades");
    return this.drawUpgradeCardGrid(ctx,input,game,"leadersDen",x,start,width,this.layout)-y;
  }

  drawClanRewardCard(ctx, input, reward, rect, accentColor) {
    const available=reward.unlocked&&!reward.purchased;
    const button={x:rect.x+rect.width-163,y:rect.y+75,width:147,height:37,
      label:reward.purchased?"Owned":available?reward.costLabel:"Locked"};
    drawPanel(ctx,rect,{fillStyle:"#211622",borderColor:available?accentColor:"#754e49",radius:9});
    ctx.textAlign="left";ctx.textBaseline="top";ctx.font="bold 23px Georgia";
    ctx.fillStyle=DenTheme.colors.goldBright;
    ctx.fillText(reward.name,rect.x+15,rect.y+11,rect.width-30);
    ctx.font="19px Arial";ctx.fillStyle=DenTheme.colors.textSecondary;
    ctx.fillText(reward.effectLabel,rect.x+15,rect.y+44,rect.width-30);
    ctx.fillStyle=DenTheme.colors.textMuted;
    ctx.fillText("Requires "+reward.requiredRankName,rect.x+15,rect.y+84,rect.width-194);
    drawButton(ctx,button,{hovered:reward.canBuy&&input.isMouseOver(button),disabled:!reward.canBuy,accent:reward.canBuy});
    return {...button,rewardId:reward.id,label:reward.name,canBuy:reward.canBuy};
  }

  drawUpgradeBuilding(ctx, input, game, buildingId, x, y, width, height) {
    const filter=buildingId==="medicineCatDen"?["maxHealth","pickupRange"]:null;
    const layout={...this.layout,cardHeight:124,cardGap:16};
    let row=ledgerHeading(ctx,x,y,width,"Camp upgrades","Memory Coins");
    row=this.drawMetaUpgradeCardGrid(ctx,input,game,x,row,width,layout,filter)+12;
    row=ledgerHeading(ctx,x,row,width,"Permanent training","Spirit Shards  ·  Ancient Bones");
    return this.drawUpgradeCardGrid(ctx,input,game,buildingId,x,row,width,layout)-y;
  }

  drawUpgradeCardGrid(ctx, input, game, buildingId, x, y, width, layout) {
    const entries = game.permanentUpgradeSystem.getEntriesForBuilding(game.saveData, buildingId);
    const area = { x, y, width, height: entries.length * (layout.cardHeight + layout.cardGap) };
    const grid = computeCardGrid(area, layout.gridColumns, layout.cardHeight, layout.cardGap, entries.length);
    this.upgradeButtons = [];

    for (let index = 0; index < entries.length; index += 1) {
      const entry = entries[index];
      const cardRect = getCardPosition(grid, area, index);
      const button = drawTrainingCard(ctx, input, entry, cardRect);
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
      const button = drawTrainingCard(ctx, input, entry, cardRect);
      this.metaUpgradeButtons.push(button);
    }

    return y + grid.totalHeight;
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
