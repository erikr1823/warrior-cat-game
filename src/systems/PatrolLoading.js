import { huntArt } from "./WildHunt.js";
import { kingdomArt } from "../assets/patrol/KingdomArt.js";
import { squadArt } from "./ExpeditionRoster.js";
import { ready, warmPatrolImages } from "../assets/patrol/PatrolImages.js";
import { baseSheet } from "../assets/patrol/PetSkins.js";
import { slate } from "../assets/CourtyardTerrain.js";
import { getPlayableCatDefinition } from "../config/PlayableCatDefinitions.js";
import { frame, text, rect } from "./DenHall.js";
import { button } from "./MenuPanels.js";

const back = rect(812, 866, 296, 95);
const retry = rect(994, 866, 296, 95);
const cancel = rect(630, 866, 296, 95);

// Keep the source screen intact until the player can see every solid prop.
// No input reaches the Den or simulation while this screen owns the frame.
export class PatrolLoading {
  constructor(game, nightmare, race, defenseAssets = null, expedition = false, chapter = null) {
    this.chapter=chapter;
    this.expedition=expedition;
    this.defenseAssets = defenseAssets;
    this.endless = !!defenseAssets && game.menu.defense.endless;
    this.race = race;
    this.nightmare = nightmare;
    const hero = getPlayableCatDefinition(game.saveData.selectedCharacter);
    this.required = defenseAssets ? [...defenseAssets, baseSheet(hero.spriteSetId)] : [...warmPatrolImages(), slate, baseSheet(hero.spriteSetId)];
    if (expedition) this.required=[...new Set([...this.required,...squadArt(game.saveData)])];
    // Request the regional roster and bells before the first encounter.
    // Ordinary patrols can use the loaded starter sprites while these stream.
    huntArt();
    const foes=kingdomArt("foes");
    if(chapter!==null)this.required.push(kingdomArt("sites"),foes);
    this.lastProgress = performance.now();
    this.count = 0;
    this.failed = false;
  }

  update(game) {
    const input = game.input;
    if (input.wasPauseJustPressed() || input.consumeUiClick(this.failed ? cancel : back)) {
      game.pendingPatrol = null;
      if (!this.rematch && game.state === "menu" && game.menu.page === "town") game.menu.town.enter(game);
      return;
    }
    const missing = this.required.filter(img => !ready(img));
    if (!missing.length) {
      game.pendingPatrol = null;
      if(this.rematch)this.rematch.begin(game);
      else if (this.defenseAssets) game.startDefense(this.nightmare,this.endless);
      else game.startRun(this.nightmare, this.race, this.expedition,this.chapter);
      return;
    }
    const done = this.required.length - missing.length;
    const now = performance.now();
    if (done !== this.count) this.lastProgress = now;
    this.count = done;
    this.failed = missing.some(img => img.complete) || now - this.lastProgress > 18000;
    if (this.failed && (input.consumeUiClick(retry) || input.wasActionJustPressed())) {
      const stalled = now - this.lastProgress > 18000;
      for (const img of missing) {
        if (!img.complete && !stalled) continue;
        // A missing compact asset can recover using the original atlas.
        const url = img.src.replace(/\.phone\.webp$/, ".webp");
        img.removeAttribute("src");
        img.src = url;
      }
      this.lastProgress = now;
      this.failed = false;
    }
  }

  draw(game) {
    const ctx = game.context;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    game.menu.drawMenuBackground();
    const shade = ctx.createLinearGradient(0, 315, 0, 970);
    shade.addColorStop(0, "#12091400");
    shade.addColorStop(.58, "#0e0716e6");
    shade.addColorStop(1, "#090610fc");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 1920, 1080);
    const pct = this.count / this.required.length;
    const gold = "#ffce83";
    text(ctx, this.rematch?"G U A R D I A N    R E M A T C H":this.chapter!==null?"THE SHATTERED KINGDOM":this.expedition ? "S Q U A D    E X P E D I T I O N" : this.endless ? "E N D L E S S   S I E G E" : this.defenseAssets ? "K I N G D O M   D E F E N S E" : this.nightmare ? "N I G H T M A R E" : "C A S T L E   C O U R T Y A R D", 960, 578, 29, gold);
    text(ctx, this.failed ? "The path is blocked" : this.rematch?this.rematch.boss.name:this.chapter!==null?"Entering chapter "+(this.chapter+1):this.defenseAssets ? "Preparing the defense" : "Preparing your patrol", 960, 659, 58, "#fff0d2", "center", true);
    frame(ctx, rect(565, 727, 790, 22), "#211623", "#b68a55");
    if (pct) frame(ctx, rect(570, 732, 780*pct, 12), gold, gold);
    text(ctx, this.failed ? "Check your connection and try again." :
      "Loading artwork   ·   " + Math.round(pct*100) + "%", 960, 800, 34, "#e8d5c3");
    button(ctx, game.input, this.failed ? cancel : back, "Back");
    if (this.failed) button(ctx, game.input, retry, "Retry", true);
    ctx.restore();
  }
}
