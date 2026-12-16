import { GameConfig } from "../config/GameConfig.js";
import { GameIdentity } from "../config/GameIdentity.js";
import { formatTime } from "../core/MathUtils.js";
import { UITheme, drawButton as drawThemeButton, drawPanel, drawTextShadow } from "../config/UITheme.js";
import { ClanScreenSystem } from "./ClanScreenSystem.js";

export class MenuSystem {
  constructor(context, width, height) {
    this.context = context;
    this.width = width;
    this.height = height;
    this.background = new Image();
    this.background.src = GameConfig.menu.fallbackImage;

    const cx = width / 2;
    this.startButton = {
      x: cx - 284, y: 734, width: 568, height: 106,
      label: "ENTER WARRIOR\u2019S DEN",
    };
    const link = (x, width, label) => ({ x: cx + x, y: 876, width, height: 84, label });
    this.leaderboardButton = link(-360, 300, "LEADERBOARDS");
    this.clansButton = link(-60, 194, "CLANS");
    this.creditsButton = link(134, 226, "CREDITS");
    this.links = [this.leaderboardButton, this.clansButton, this.creditsButton];
    this.backButton = {
      x: width / 2 - 160,
      y: 780,
      width: 320,
      height: 64,
      label: "BACK",
    };
    this.page = "main";
    this.leaderboard = null;
    this.clanReputationSystem = null;
    this.clanScreen = new ClanScreenSystem(context, width, height);
    this.leaderboardEntries = [];
    this.leaderboardStatus = "";
    this.leaderboardLoading = false;
    this.creditPhotos = null;
  }

  loadCredits() {
    this.creditPhotos ??= {
      erik: this.loadCreditPhoto("./src/assets/credits/erik-rivera.png"),
      bruce: this.loadCreditPhoto("./src/assets/credits/bruce-odin-minnie.png"),
      bailey: this.loadCreditPhoto("./src/assets/credits/bailey.png"),
    };
  }

  loadCreditPhoto(src) {
    const image = new Image();
    image.src = src;
    return image;
  }

  update(input) {
    if (this.page === "clans") {
      const action = this.clanScreen.update(input, this.clanReputationSystem);

      if (action === "back") {
        this.page = "main";
      }

      return false;
    }

    if (this.page === "credits" || this.page === "leaderboard") {
      if (
        input.consumeUiClick(this.backButton)
        || input.wasPauseJustPressed()
        || input.wasActionJustPressed()
      ) {
        this.page = "main";
      }

      return false;
    }

    if (input.consumeUiClick(this.clansButton)) {
      this.page = "clans";
      return false;
    }

    if (input.consumeUiClick(this.leaderboardButton)) {
      this.page = "leaderboard";
      this.loadLeaderboard();
      return false;
    }

    if (input.consumeUiClick(this.creditsButton)) {
      this.loadCredits();
      this.page = "credits";
      return false;
    }

    if (input.consumeUiClick(this.startButton)) {
      return true;
    }

    return input.wasActionJustPressed();
  }

  async loadLeaderboard() {
    if (!this.leaderboard || !this.leaderboard.isConfigured()) {
      this.leaderboardEntries = [];
      this.leaderboardLoading = false;
      this.leaderboardStatus = "Leaderboard not configured yet";
      return;
    }

    // Show cached scores instantly (no loading flash), then refresh in background.
    const cached = this.leaderboard.getCachedScores();

    if (cached) {
      this.leaderboardEntries = cached;
      this.leaderboardStatus = cached.length === 0 ? "No scores yet. Be the first!" : "";
      this.leaderboardLoading = false;
    } else {
      this.leaderboardLoading = true;
      this.leaderboardStatus = "";
      this.leaderboardEntries = [];
    }

    const result = await this.leaderboard.getTopScores(10);

    // Ignore late responses if the player already left the page.
    if (this.page !== "leaderboard") {
      return;
    }

    this.leaderboardLoading = false;

    if (result.ok) {
      this.leaderboardEntries = result.scores;
      this.leaderboardStatus = result.scores.length === 0 ? "No scores yet. Be the first!" : "";
    } else if (this.leaderboardEntries.length === 0) {
      // Only surface the error if we have nothing cached to show.
      this.leaderboardStatus = "Could not load leaderboard";
    }
  }

  draw(input) {
    const ctx = this.context;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    this.drawMenuBackground();

    if (this.page === "clans") {
      this.clanScreen.draw(input, this.clanReputationSystem);
      ctx.restore();
      return;
    }

    if (this.page === "credits") {
      this.drawCreditsOverlay(input);
      ctx.restore();
      return;
    }

    if (this.page === "leaderboard") {
      this.drawLeaderboardOverlay(input);
      ctx.restore();
      return;
    }

    this.drawEntrance(input);
    ctx.restore();
  }

  drawLeaderboardOverlay(input) {
    const ctx = this.context;
    const centerX = this.width / 2;
    const panel = {
      x: centerX - 480,
      y: 160,
      width: 960,
      height: 720,
    };
    const backHovered = input.isMouseOver(this.backButton);

    ctx.fillStyle = UITheme.colors.overlay;
    ctx.fillRect(0, 0, this.width, this.height);

    drawPanel(ctx, panel.x, panel.y, panel.width, panel.height, {
      fillStyle: UITheme.colors.panelBg,
      borderColor: UITheme.colors.border,
      borderWidth: 3,
    });

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = UITheme.fonts.titleSmall;
    drawTextShadow(ctx, "LEADERBOARD", centerX, panel.y + 28, {
      fillStyle: UITheme.colors.textPrimary,
      align: "center",
    });

    ctx.font = UITheme.fonts.body;
    ctx.fillStyle = UITheme.colors.textMuted;
    ctx.fillText("Top 10 — longest survival", centerX, panel.y + 96);

    ctx.strokeStyle = "rgba(255, 210, 126, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(panel.x + 48, panel.y + 136);
    ctx.lineTo(panel.x + panel.width - 48, panel.y + 136);
    ctx.stroke();

    const leftX = panel.x + 64;
    let rowY = panel.y + 158;

    if (this.leaderboardLoading) {
      ctx.textAlign = "center";
      ctx.font = UITheme.fonts.body;
      ctx.fillStyle = UITheme.colors.textMuted;
      ctx.fillText("Loading...", centerX, rowY + 20);
    } else if (this.leaderboardStatus) {
      ctx.textAlign = "center";
      ctx.font = UITheme.fonts.body;
      ctx.fillStyle = this.leaderboardStatus.startsWith("Could not")
        ? UITheme.colors.warning
        : UITheme.colors.textMuted;
      ctx.fillText(this.leaderboardStatus, centerX, rowY + 20);
    } else {
      ctx.textAlign = "left";
      ctx.font = UITheme.fonts.body;

      this.leaderboardEntries.slice(0, 10).forEach((entry, index) => {
        const rank = `${index + 1}.`.padEnd(4, " ");
        const name = String(entry.player_name ?? "Player")
          .toUpperCase()
          .slice(0, 12)
          .padEnd(12, " ");
        const time = formatTime(entry.survival_time ?? 0).padStart(5, " ");
        const line = `${rank}${name}  ${time}   ${entry.kills ?? 0} kills   Lv ${entry.final_level ?? 1}`;
        ctx.fillStyle = index === 0 ? UITheme.colors.accent : UITheme.colors.textSecondary;
        ctx.fillText(line, leftX, rowY);
        rowY += 44;
      });
    }

    this.backButton.y = panel.y + panel.height - 96;
    this.drawSecondaryButton(this.backButton, backHovered);

    ctx.textAlign = "center";
    ctx.font = UITheme.fonts.bodySmall;
    ctx.fillStyle = UITheme.colors.textDim;
    ctx.fillText("ESC / ENTER / CLICK BACK", centerX, panel.y + panel.height - 32);
  }

  drawCreditsOverlay(input) {
    const ctx = this.context;
    const centerX = this.width / 2;
    const panel = {
      x: centerX - 480,
      y: 200,
      width: 960,
      height: 640,
    };
    const backHovered = input.isMouseOver(this.backButton);
    const photoBox = { width: 96, height: 96 };
    const columns = [
      {
        x: centerX - 280,
        role: "CREATED BY",
        name: "Erik Rivera",
        photo: this.creditPhotos.erik,
      },
      {
        x: centerX,
        role: "WITH HELP FROM",
        name: "Bruce Odin Minnie",
        photo: this.creditPhotos.bruce,
      },
      {
        x: centerX + 280,
        role: "",
        name: "Baliey",
        photo: this.creditPhotos.bailey,
      },
    ];

    ctx.fillStyle = UITheme.colors.overlay;
    ctx.fillRect(0, 0, this.width, this.height);

    drawPanel(ctx, panel.x, panel.y, panel.width, panel.height, {
      fillStyle: UITheme.colors.panelBg,
      borderColor: UITheme.colors.border,
      borderWidth: 3,
    });

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = UITheme.fonts.titleSmall;
    drawTextShadow(ctx, "CREDITS", centerX, panel.y + 32, {
      fillStyle: UITheme.colors.textPrimary,
      align: "center",
    });

    ctx.font = UITheme.fonts.body;
    ctx.fillStyle = UITheme.colors.textMuted;
    ctx.fillText(GameIdentity.title, centerX, panel.y + 102);

    ctx.strokeStyle = "rgba(255, 210, 126, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(panel.x + 48, panel.y + 142);
    ctx.lineTo(panel.x + panel.width - 48, panel.y + 142);
    ctx.stroke();

    const photoTop = panel.y + 188;
    const nameTop = panel.y + 308;

    for (const column of columns) {
      if (column.role) {
        ctx.font = UITheme.fonts.label;
        ctx.fillStyle = UITheme.colors.textMuted;
        ctx.fillText(column.role, column.x, panel.y + 156);
      }

      this.drawCreditPhoto(column.photo, column.x, photoTop, photoBox.width, photoBox.height);

      ctx.font = column.role ? UITheme.fonts.subheading : UITheme.fonts.body;
      ctx.fillStyle = column.role ? UITheme.colors.accent : UITheme.colors.textSecondary;
      ctx.fillText(column.name, column.x, nameTop);
    }

    ctx.font = UITheme.fonts.body;
    ctx.fillStyle = UITheme.colors.textMuted;
    ctx.fillText("Thank you for playing.", centerX, panel.y + 392);

    ctx.font = UITheme.fonts.bodySmall;
    ctx.fillStyle = UITheme.colors.textDim;
    ctx.fillText("Music: King's Feast by RandomMind (CC0)", centerX, panel.y + 430);

    this.backButton.y = panel.y + 468;
    this.drawSecondaryButton(this.backButton, backHovered);

    ctx.font = UITheme.fonts.bodySmall;
    ctx.fillStyle = UITheme.colors.textDim;
    ctx.fillText("ESC / ENTER / CLICK BACK", centerX, panel.y + panel.height - 36);
  }

  drawCreditPhoto(photo, centerX, topY, maxWidth, maxHeight) {
    const ctx = this.context;
    const pad = 4;
    const frameX = centerX - maxWidth / 2 - pad;
    const frameY = topY - pad;
    const frameWidth = maxWidth + pad * 2;
    const frameHeight = maxHeight + pad * 2;

    drawPanel(ctx, frameX, frameY, frameWidth, frameHeight, {
      fillStyle: UITheme.colors.buttonShadow,
      borderColor: UITheme.colors.border,
      borderWidth: 2,
      cornerAccent: false,
    });

    if (!photo?.complete || photo.naturalWidth <= 0) {
      return;
    }

    const scale = Math.min(maxWidth / photo.naturalWidth, maxHeight / photo.naturalHeight);
    const drawWidth = photo.naturalWidth * scale;
    const drawHeight = photo.naturalHeight * scale;
    const x = centerX - drawWidth / 2;
    const y = topY + (maxHeight - drawHeight) / 2;

    ctx.drawImage(photo, x, y, drawWidth, drawHeight);
  }

  drawSecondaryButton(button, isHovered) {
    drawThemeButton(this.context, button, {
      hovered: isHovered,
      fontStyle: "bold 24px Georgia",
    });
  }

  drawMenuBackground() {
    const ctx = this.context;
    if (this.background.naturalWidth) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.background, 0, 0, this.width, this.height);
      const t = performance.now() / 1000;
      ctx.fillStyle = "#ffbe64";
      for (let i = 0; i < 60; i++) {
        const y = (i * 167 + t * (16 + i % 23)) % this.height;
        ctx.globalAlpha = 0.34 + 0.32 * Math.sin(i + t * 2);
        ctx.fillRect((i * 431) % this.width + 22 * Math.sin(i + t), this.height - y, 2 + i % 4, 3);
      }
      ctx.restore();
      return;
    }

    const gradient = ctx.createLinearGradient(0, 0, this.width, this.height);
    gradient.addColorStop(0, "#141028");
    gradient.addColorStop(0.45, "#1c1840");
    gradient.addColorStop(1, "#241812");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  drawEntrance(input) {
    const ctx = this.context;
    const button = this.startButton;
    const hover = input.isMouseOver(button);
    const cx = this.width / 2, cy = button.y + button.height / 2;
    const shade = ctx.createLinearGradient(0, 610, 0, this.height);
    shade.addColorStop(0, "#0c041000");
    shade.addColorStop(1, "#0a0512d9");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 610, this.width, this.height - 610);
    ctx.translate(cx, cy);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // A cut-corner enamel plaque picks up the gold and red of the paw crest.
    const plaque = (inset, fill) => {
      const w = button.width / 2 - inset, h = button.height / 2 - inset;
      const bevel = 18 - inset / 2;
      ctx.beginPath();
      ctx.moveTo(-w + bevel, -h);
      ctx.lineTo(w - bevel, -h); ctx.lineTo(w, -h + bevel);
      ctx.lineTo(w, h - bevel); ctx.lineTo(w - bevel, h);
      ctx.lineTo(-w + bevel, h); ctx.lineTo(-w, h - bevel);
      ctx.lineTo(-w, -h + bevel); ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    const gold = ctx.createLinearGradient(0, -51, 0, 51);
    gold.addColorStop(0, "#fff2ad");
    gold.addColorStop(.42, "#d88935");
    gold.addColorStop(.72, "#975020");
    gold.addColorStop(1, "#f7bb5b");
    const enamel = ctx.createLinearGradient(0, -50, 0, 50);
    enamel.addColorStop(0, hover ? "#df4525" : "#9a2530");
    enamel.addColorStop(.55, hover ? "#ac1721" : "#711121");
    enamel.addColorStop(1, "#3a0a1c");
    ctx.shadowBlur = hover ? 28 : 14;
    ctx.shadowColor = hover ? "#ff822c" : "#08030a";
    plaque(-3, "#290e13");
    ctx.shadowBlur = 0;
    plaque(0, gold);
    plaque(4, "#340c13");
    plaque(8, "#e18d45");
    plaque(9.5, enamel);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      const x = button.width / 2;
      ctx.beginPath();
      ctx.moveTo(x - 41, 0); ctx.lineTo(x - 1, -8);
      ctx.lineTo(x + 99, 0); ctx.lineTo(x - 1, 8);
      ctx.closePath();
      ctx.fillStyle = gold;
      ctx.fill();
      ctx.translate(x, 0);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-14, -14, 28, 28);
      ctx.fillStyle = "#631021";
      ctx.fillRect(-10, -10, 20, 20);
      ctx.fillStyle = hover ? "#fff5ac" : "#ffba58";
      ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
    }
    ctx.shadowColor = "#140412";
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = "#fff0c6";
    ctx.font = 'bold 38px Cinzel, Georgia, serif';
    ctx.fillText(button.label, 0, 3, button.width - 105);
    for (const link of this.links) {
      const x = link.x + link.width / 2 - cx;
      const y = link.y + link.height / 2 - cy;
      const active = input.isMouseOver(link);
      ctx.font = 'bold 27px Cinzel, Georgia, serif';
      ctx.fillStyle = active ? "#fff7d2" : "#f0d099";
      ctx.fillText(link.label, x, y, link.width - 32);
      if (active) ctx.fillRect(x - 28, y + 23, 56, 2);
      if (link !== this.creditsButton) {
        ctx.save();
        ctx.translate(link.x + link.width - cx, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "#ce8e46";
        ctx.fillRect(-5, -5, 10, 10);
        ctx.restore();
      }
    }
    ctx.font = '600 21px "Source Sans 3", Arial, sans-serif';
    ctx.fillStyle = "#d2c1b5";
    const hint = input.isTouchEnabled()
      ? "Choose your hero and difficulty in the Den"
      : "ENTER   Start      \u00b7      WASD   Move      \u00b7      SPACE   Dash      \u00b7      E   Hero skill";
    ctx.fillText(hint, 0, 1014 - cy);
  }
}
