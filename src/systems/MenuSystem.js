import { CampaignHall } from "./CampaignHall.js";
import { SiegeBoard } from "./SiegeBoard.js";
import { DefenseHall } from "./DefenseHall.js";
import { BeaconHall } from "./BeaconHall.js";
import { KingdomPage } from "./KingdomView.js";
import { GameConfig } from "../config/GameConfig.js";
import { TownSquare } from "./TownSquare.js";
import { rect } from "./DenHall.js";
import { RecordsPage, CreditsPage, button as drawButton, back } from "./MenuPanels.js";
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
    this.townButton=rect(cx-195,626,390,73);
    this.page="main";
    this.campaign=new CampaignHall();
    this.storyButton=rect(677,492,566,105);
    this.town=new TownSquare();
    this.kingdom=new KingdomPage();
    this.defense=new DefenseHall();
    this.siegeBoard=new SiegeBoard();
    this.beacon=new BeaconHall();
    this.clans=new ClanScreenSystem();
    this.leaderboard=new RecordsPage();
    this.credits=new CreditsPage();
  }

  navigate(page,game) {
    const previous=this.page;
    if(previous==="town")this.town.close();
    this.page=page;
    if(page==="main")return;
    if(page==="town")this.town.enter(game,previous==="main");
    else {
      this.returnPage=previous;
      this[page].open?.(game);
    }
  }

  update(input,game,dt) {
    if (this.siegeBoard.visible) return this.siegeBoard.update(input);
    if(this.page==="town"){
      const action=this.town.update(input,game,dt);
      if(!action)return null;
      if(["main","clans","leaderboard","kingdom","beacon","defense","campaign"].includes(action)) {
        this.navigate(action,game);
        return null;
      }
      this.town.close();
      return action;
    }
    if(this.page!=="main") {
      if(input.consumeUiClick(this[this.page].backBox ?? back)||input.wasPauseJustPressed()){
        this.navigate(this.returnPage,game);
        return null;
      }
      return this[this.page].update(input,game);
    }
    if(input.consumeUiClick(this.storyButton)||input.wasKeyJustPressed("KeyC"))this.navigate("campaign",game);
    else if(input.wasKeyJustPressed("KeyD"))this.navigate("defense",game);
    else if(input.wasKeyJustPressed("KeyB"))this.navigate("beacon",game);
    else if(input.consumeUiClick(this.townButton)||input.wasKeyJustPressed("KeyT"))this.navigate("town",game);
    else if(input.consumeUiClick(this.clansButton))this.navigate("clans",game);
    else if(input.consumeUiClick(this.leaderboardButton))this.navigate("leaderboard",game);
    else if(input.consumeUiClick(this.creditsButton))this.navigate("credits",game);
    else if(input.consumeUiClick(this.startButton)||input.wasActionJustPressed())return "den";
    return null;
  }

  draw(input,game) {
    const ctx=this.context;
    ctx.save();
    ctx.imageSmoothingEnabled=true;
    if(this.page!=="town")this.drawMenuBackground();
    if(this.siegeBoard.visible) {
      this.siegeBoard.draw(ctx,input,game);
      ctx.restore();return;
    }
    if(this.page==="main")this.drawEntrance(input,game.saveData.kingdom.unseen.length>0);
    else this[this.page].draw(ctx,input,game);
    ctx.restore();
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

  drawEntrance(input,newTown) {
    const ctx = this.context;
    const button = this.startButton;
    const hover = input.isMouseOver(button);
    const cx = this.width / 2, cy = button.y + button.height / 2;
    const shade = ctx.createLinearGradient(0, 610, 0, this.height);
    shade.addColorStop(0, "#0c041000");
    shade.addColorStop(1, "#0a0512d9");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 610, this.width, this.height - 610);
    if(input.fullscreenButton)drawButton(ctx,input,input.fullscreenButton,
      document.fullscreenElement?"Exit full screen":"Full screen");
    drawButton(ctx,input,this.storyButton,"The Shattered Kingdom   ›",true,39);
    drawButton(ctx,input,this.townButton,newTown?"Town Square   ·   New  ›":"Visit Town Square  ›",newTown);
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
      ctx.font = input.isTouchEnabled() ? "bold 32px Georgia" : 'bold 27px Cinzel, Georgia, serif';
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
    ctx.font = input.isTouchEnabled() ? "600 25px Arial" : '600 21px "Source Sans 3", Arial, sans-serif';
    ctx.fillStyle = "#d2c1b5";
    const hint = input.isTouchEnabled()
      ? "Pinch to zoom in menus    ·    Drag to pan"
      : "ENTER   Den       T   Town      \u00b7      WASD   Move      \u00b7      SPACE   Dash      \u00b7      E   Hero skill";
    ctx.fillText(hint, 0, 1014 - cy);
  }
}
