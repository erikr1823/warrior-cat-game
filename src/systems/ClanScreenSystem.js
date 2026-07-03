import { CLAN_IDS } from "../config/ClanDefinitions.js";
import { drawTextShadow } from "../config/UITheme.js";
import {
  DenTheme,
  drawPanel,
  drawButton,
  drawSectionHeader,
  drawOrnamentDivider,
  drawProgressBar,
  drawBadge,
  wrapText,
  hubFont,
} from "./WarriorsDenUI.js";

export class ClanScreenSystem {
  constructor(context, width, height) {
    this.context = context;
    this.width = width;
    this.height = height;
    this.selectedClanIndex = 0;
    this.clanTabButtons = [];
    this.backButton = null;
    this.panelRect = null;
  }

  computeLayout() {
    const margin = Math.round(Math.max(36, Math.min(56, this.width * 0.03)));
    const panelY = Math.round(Math.max(88, this.height * 0.08));
    const panelH = Math.min(820, this.height - panelY - 100);

    this.panelRect = {
      x: margin,
      y: panelY,
      width: this.width - margin * 2,
      height: panelH,
    };

    const tabGap = 10;
    const tabWidth = Math.floor((this.panelRect.width - 48 - tabGap * (CLAN_IDS.length - 1)) / CLAN_IDS.length);
    const tabY = this.panelRect.y + 88;
    const startX = this.panelRect.x + 24;

    this.clanTabButtons = CLAN_IDS.map((clanId, index) => ({
      clanId,
      x: startX + index * (tabWidth + tabGap),
      y: tabY,
      width: tabWidth,
      height: 42,
    }));

    this.backButton = {
      x: this.width / 2 - 140,
      y: this.panelRect.y + this.panelRect.height - 62,
      width: 280,
      height: 40,
      label: "← BACK",
    };
  }

  update(input, clanReputationSystem) {
    this.computeLayout();
    const backHovered = input.isMouseOver(this.backButton);
    const clicked = input.consumeClick();

    if (
      input.wasPauseJustPressed() ||
      input.wasActionJustPressed() ||
      (backHovered && clicked)
    ) {
      return "back";
    }

    for (let index = 0; index < this.clanTabButtons.length; index += 1) {
      const tab = this.clanTabButtons[index];

      if (clicked && input.isMouseOver(tab)) {
        this.selectedClanIndex = index;
        return null;
      }
    }

    if (input.wasKeyJustPressed("ArrowLeft") || input.wasKeyJustPressed("KeyA")) {
      this.selectedClanIndex = (this.selectedClanIndex + CLAN_IDS.length - 1) % CLAN_IDS.length;
    } else if (input.wasKeyJustPressed("ArrowRight") || input.wasKeyJustPressed("KeyD")) {
      this.selectedClanIndex = (this.selectedClanIndex + 1) % CLAN_IDS.length;
    }

    void clanReputationSystem;
    return null;
  }

  draw(input, clanReputationSystem) {
    const ctx = this.context;
    this.computeLayout();
    const panel = this.panelRect;
    const centerX = this.width / 2;
    const clanId = CLAN_IDS[this.selectedClanIndex];
    const data = clanReputationSystem.getClanPanelData(clanId);

    if (!data) {
      return;
    }

    ctx.save();
    ctx.fillStyle = "rgba(2, 4, 8, 0.82)";
    ctx.fillRect(0, 0, this.width, this.height);

    drawPanel(ctx, panel, {
      fillStyle: DenTheme.colors.panelFill,
      borderColor: data.color,
      borderWidth: 2,
      goldCorners: true,
      doubleBorder: true,
      innerGlow: true,
      shadowBlur: 32,
    });

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = DenTheme.fonts.title;
    drawTextShadow(ctx, "CLAN REPUTATION", centerX, panel.y + 20, {
      fillStyle: DenTheme.colors.titleGold,
      align: "center",
      shadowColor: DenTheme.colors.shadow,
    });

    ctx.font = DenTheme.fonts.subtitle;
    ctx.fillStyle = DenTheme.colors.textSecondary;
    ctx.fillText("Standing with the forest clans", centerX, panel.y + 58);
    drawOrnamentDivider(ctx, centerX - 160, panel.y + 82, 320);

    this.drawClanTabs(ctx, input, clanReputationSystem);
    this.drawClanDetail(ctx, panel, data);
    drawButton(ctx, this.backButton, {
      hovered: input.isMouseOver(this.backButton),
      outline: true,
    });

    ctx.font = DenTheme.fonts.hint;
    ctx.fillStyle = DenTheme.colors.textMuted;
    ctx.fillText("← → switch clans   ·   ESC to return", centerX, panel.y + panel.height - 22);
    ctx.textAlign = "left";
    ctx.restore();
  }

  drawClanTabs(ctx, input, clanReputationSystem) {
    for (let index = 0; index < this.clanTabButtons.length; index += 1) {
      const tab = this.clanTabButtons[index];
      const clanData = clanReputationSystem.getClanPanelData(tab.clanId);
      const selected = index === this.selectedClanIndex;
      const hovered = input.isMouseOver(tab);
      const lift = selected || hovered ? -1 : 0;

      if (selected) {
        ctx.save();
        ctx.shadowColor = DenTheme.colors.orangeGlow;
        ctx.shadowBlur = 16;
      }

      drawPanel(ctx, { ...tab, y: tab.y + lift }, {
        fillStyle: selected ? DenTheme.colors.tabActive : hovered ? DenTheme.colors.tabHover : DenTheme.colors.tabIdle,
        borderColor: selected ? clanData.color : hovered ? DenTheme.colors.gold : DenTheme.colors.divider,
        borderWidth: selected ? 2 : 1,
        radius: 8,
        innerGlow: selected,
        shadowBlur: selected ? 14 : 8,
      });

      if (selected) {
        ctx.restore();
        ctx.fillStyle = DenTheme.colors.orange;
        ctx.fillRect(tab.x + 8, tab.y + lift + tab.height - 3, tab.width - 16, 2);
      }

      ctx.font = hubFont(18, 400, "body");
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = clanData.color;
      ctx.fillText(clanData.icon, tab.x + tab.width / 2, tab.y + lift + 14);

      ctx.font = DenTheme.fonts.tab;
      ctx.fillStyle = selected ? DenTheme.colors.goldBright : DenTheme.colors.textMuted;
      const shortName = clanData.name.replace("Clan", "").trim();
      ctx.fillText(shortName, tab.x + tab.width / 2, tab.y + lift + 30);
    }

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
  }

  drawClanDetail(ctx, panel, data) {
    const contentX = panel.x + 28;
    const contentW = panel.width - 56;
    const detailY = panel.y + 148;
    const emblemSize = 88;
    const emblemX = contentX + emblemSize / 2 + 8;
    const emblemY = detailY + emblemSize / 2 + 12;
    const textX = contentX + emblemSize + 36;

    drawPanel(ctx, {
      x: contentX,
      y: detailY,
      width: contentW,
      height: panel.height - 228,
    }, {
      fillStyle: DenTheme.colors.panelInner,
      borderColor: DenTheme.colors.divider,
      borderWidth: 1,
      radius: 10,
      goldCorners: true,
      shadowBlur: 12,
    });

    drawPanel(ctx, {
      x: emblemX - emblemSize / 2,
      y: emblemY - emblemSize / 2,
      width: emblemSize,
      height: emblemSize,
    }, {
      fillStyle: "rgba(0,0,0,0.4)",
      borderColor: data.color,
      borderWidth: 2,
      radius: 12,
      shadowBlur: 10,
      innerGlow: true,
    });

    ctx.font = hubFont(42, 400, "body");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = data.color;
    ctx.fillText(data.icon, emblemX, emblemY + 2);
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    ctx.font = DenTheme.fonts.section;
    drawTextShadow(ctx, data.name, textX, detailY + 20, {
      fillStyle: data.color,
      shadowColor: DenTheme.colors.shadow,
      shadowX: 1,
      shadowY: 1,
    });

    ctx.font = DenTheme.fonts.cardBodyStrong;
    ctx.fillStyle = DenTheme.colors.goldBright;
    ctx.fillText(data.rank.name, textX, detailY + 48);

    const barX = contentX + 20;
    const barY = detailY + emblemSize + 28;
    const barWidth = contentW - 40;
    const repLabel = data.nextRank
      ? `${data.reputation} / ${data.nextRankReputation}`
      : `${data.reputation} — MAX`;

    drawProgressBar(ctx, barX, barY, barWidth, 22, data.rankProgress, {
      fillColor: data.color,
      label: "Reputation",
      labelRight: repLabel,
    });

    ctx.font = DenTheme.fonts.cardBody;
    ctx.fillStyle = DenTheme.colors.textSecondary;
    wrapText(ctx, data.description, barX, barY + 34, barWidth, 18, 3);

    let rowY = barY + 96;
    rowY = drawSectionHeader(ctx, barX, rowY, "Progress", data.nextRank
      ? `${data.rankRemaining} rep until ${data.nextRank.name}`
      : "Highest honor reached");

    rowY = drawSectionHeader(ctx, barX, rowY + 8, "Next Unlock");

    if (data.nextReward) {
      drawPanel(ctx, { x: barX, y: rowY, width: barWidth, height: 56 }, {
        fillStyle: DenTheme.colors.parchment,
        borderColor: DenTheme.colors.panelBorder,
        radius: 8,
        shadowBlur: 8,
      });
      ctx.font = DenTheme.fonts.cardTitle;
      ctx.fillStyle = DenTheme.colors.textPrimary;
      ctx.fillText(data.nextReward.name, barX + 12, rowY + 10);
      ctx.font = DenTheme.fonts.cardBody;
      ctx.fillStyle = DenTheme.colors.textSecondary;
      wrapText(ctx, data.nextReward.description, barX + 12, rowY + 30, barWidth - 24, 17, 1);
      drawBadge(ctx, barX + barWidth - 92, rowY + 10, data.nextReward.requiredRank, "available");
      rowY += 68;
    } else {
      ctx.font = DenTheme.fonts.cardBody;
      ctx.fillStyle = DenTheme.colors.textMuted;
      ctx.fillText("All reward slots unlocked.", barX, rowY);
      rowY += 28;
    }

    drawSectionHeader(
      ctx,
      barX,
      rowY,
      "Unlocked Rewards",
      `${data.unlockedCount} / ${data.totalRewards} slots open`,
    );
    rowY += 40;

    if (data.unlockedRewards.length === 0) {
      ctx.font = DenTheme.fonts.cardBody;
      ctx.fillStyle = DenTheme.colors.textMuted;
      ctx.fillText("None yet — earn reputation to open reward slots.", barX, rowY);
      return;
    }

    for (const reward of data.unlockedRewards) {
      const owned = reward.implemented;
      drawPanel(ctx, { x: barX, y: rowY, width: barWidth, height: 32 }, {
        fillStyle: owned ? DenTheme.colors.ownedBg : DenTheme.colors.lockedBg,
        borderColor: owned ? DenTheme.colors.owned : DenTheme.colors.divider,
        borderWidth: 1,
        radius: 6,
      });
      ctx.font = DenTheme.fonts.cardBody;
      ctx.fillStyle = owned ? DenTheme.colors.textPrimary : DenTheme.colors.textMuted;
      ctx.fillText(`${owned ? "✓" : "◇"} ${reward.name}`, barX + 12, rowY + 8);
      drawBadge(ctx, barX + barWidth - 78, rowY + 7, owned ? "Ready" : "Soon", owned ? "owned" : "locked");
      rowY += 38;
    }
  }
}
